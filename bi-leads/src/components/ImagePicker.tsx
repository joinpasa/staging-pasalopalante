// Upload an image (or pick one from the library). Shows the public URL, a copy button and a thumbnail.
import { useEffect, useRef, useState } from "react";
import { api, errorText, uploadImage } from "../lib/api";
import type { ImageRow } from "../types";
import { ErrorBanner, Modal } from "./ui";

export type Picked = { image: ImageRow; alt: string; link: string };
type Props = {
  title?: string;
  /** "insert" asks for alt text + optional link; "pick" just returns the image (alt/link are blank). */
  purpose: "insert" | "pick";
  onPick: (p: Picked) => void;
  onClose: () => void;
};

const kb = (n: number) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

export function CopyButton({ text, label = "Copy URL" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-sm" onClick={async () => {
      try { await navigator.clipboard.writeText(text); } catch { window.prompt("Copy this address:", text); }
      setDone(true); setTimeout(() => setDone(false), 1500);
    }}>{done ? "Copied ✓" : label}</button>
  );
}

export default function ImagePicker({ title = "Image", purpose, onPick, onClose }: Props) {
  const [tab, setTab] = useState<"upload" | "library">("upload");
  const [library, setLibrary] = useState<ImageRow[] | null>(null);
  const [chosen, setChosen] = useState<ImageRow | null>(null);
  const [warning, setWarning] = useState("");
  const [alt, setAlt] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab === "library" && !library) api<ImageRow[]>("/images").then(setLibrary).catch((e) => setError(errorText(e)));
  }, [tab, library]);

  async function onFile(f?: File | null) {
    if (!f) return;
    setError(""); setWarning("");
    if (!/^image\/(jpeg|png|gif|webp)$/.test(f.type)) { setError("Only JPG, PNG, GIF and WebP images are allowed."); return; }
    if (f.size > 2 * 1024 * 1024) { setError("That image is over 2 MB. Please shrink it first (1200px wide is plenty)."); return; }
    if (f.size > 1024 * 1024) setWarning("This image is over 1 MB. It may load slowly on phones.");
    setBusy(true);
    try {
      const img = await uploadImage(f);
      if (img.warning) setWarning(img.warning);
      setChosen(img);
      setLibrary(null); // refresh next time the library is opened
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  const confirm = () => {
    if (!chosen) return;
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) { setError("The link must start with https://"); return; }
    onPick({ image: chosen, alt: alt.trim(), link: link.trim() });
  };

  return (
    <Modal title={title} onClose={onClose}>
      <ErrorBanner message={error} onClose={() => setError("")} />
      <div className="mb-3 flex gap-1 border-b border-slate-200">
        {(["upload", "library"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className={"-mb-px border-b-2 px-3 py-1.5 text-sm font-medium " + (tab === t ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500")}>
            {t === "upload" ? "Upload new" : "Image library"}
          </button>
        ))}
      </div>

      {tab === "upload" && (
        <div className="space-y-2">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="input" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
          <p className="text-xs text-slate-500">JPG, PNG, GIF or WebP, up to 2 MB. Tip: make it 1200px wide; the email shows it at 600px so it stays sharp on phones.</p>
          {busy && <p className="text-sm text-slate-500">Uploading…</p>}
        </div>
      )}

      {tab === "library" && (
        !library ? <p className="text-sm text-slate-500">Loading…</p>
        : library.length === 0 ? <p className="text-sm text-slate-400">Nothing uploaded yet.</p>
        : (
          <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">
            {library.map((im) => (
              <button key={im.id} type="button" onClick={() => { setChosen(im); setWarning(""); }}
                className={"overflow-hidden rounded-lg border-2 " + (chosen?.id === im.id ? "border-brand-600" : "border-slate-200")} title={im.filename}>
                <img src={im.url} alt={im.filename} className="h-20 w-full object-cover" loading="lazy" />
                <div className="truncate px-1 py-0.5 text-[10px] text-slate-500">{kb(im.size_bytes)}</div>
              </button>
            ))}
          </div>
        )
      )}

      {warning && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-800">{warning}</p>}

      {chosen && (
        <div className="mt-4 space-y-3 border-t border-slate-200 pt-3">
          <div className="flex gap-3">
            <img src={chosen.url} alt="" className="h-20 w-20 rounded border border-slate-200 object-cover" />
            <div className="min-w-0 flex-1 space-y-1">
              <input className="input text-xs" readOnly value={chosen.url} onFocus={(e) => e.target.select()} />
              <div className="flex items-center gap-2"><CopyButton text={chosen.url} /><span className="text-xs text-slate-500">{kb(chosen.size_bytes)}</span></div>
            </div>
          </div>
          {purpose === "insert" && (
            <>
              <div><label className="label">Alt text (describe the image)</label><input className="input" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="e.g. Our new cocktail menu" /></div>
              <div><label className="label">Click-through link (optional)</label><input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.brandinginnovations.co.uk/…" /></div>
            </>
          )}
          <button type="button" className="btn btn-primary w-full" onClick={confirm}>{purpose === "insert" ? "Insert image" : "Use this image"}</button>
        </div>
      )}
    </Modal>
  );
}
