import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, ArrowRight, Check, FileText, Film, ImagePlus, Loader2, Plus, X } from "lucide-react";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { isRateLimitedError } from "@shared/lib/rateLimitCheer";
import SEO from "@/components/SEO";
import "@/components/redesign/involve/involve.css";

/*
 * /requests (Edith, 11 Dec 2026): the team's private form for website and social media requests. Each one is emailed
 * to Simone by the team-request edge function. It opens with a private link, /requests#k=<key>: the script at the top
 * of index.html moves the key from the address into this browser, and from there it only goes to that function.
 * English only, and linked from nowhere.
 */

const KEY_STORE = "team-requests-key";
const NAME_STORE = "team-requests-name";
const AREAS = [
  ["website", "Website"],
  ["social", "Social media"],
  ["other", "Something else"],
] as const;
type Area = (typeof AREAS)[number][0];
type Field = "area" | "message" | "links" | "name";
type Status = "idle" | "sending" | "sent" | "error" | "limited" | "closed";

const MAX = 4000;
const LINKS_MAX = 5;

// the same limits as the team-request edge function and its bucket
const FILES_MAX = 6;
const FILE_MB = 50;
const FILE_EXT = /\.(jpe?g|png|gif|webp|heic|heif|svg|mp4|mov|m4v|webm|mp3|m4a|wav|pdf|docx?|pptx?|xlsx?|csv|txt)$/i;
const ACCEPT = "image/*,video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt";
type Upload = { path: string; url: string };

/** Posts to the team-request function; throws what went wrong as a Status. */
async function post<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabasePublic.functions.invoke("team-request", { body });
  if (!error) return data as T;
  const code = (error as { context?: { status?: number } }).context?.status;
  throw code === 401 ? "closed" : isRateLimitedError(error) ? "limited" : "error";
}

/** Sends a file to its one-time address. XMLHttpRequest, because fetch can't say how far an upload has got. */
function putFile(url: string, file: File, onProgress: (bytes: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.upload.onprogress = (e) => onProgress(Math.min(e.loaded, file.size));
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject("error"));
    x.onerror = () => reject("error");
    const body = new FormData();
    body.append("cacheControl", "3600");
    body.append("", file);
    x.send(body);
  });
}

const size = (bytes: number) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);

function stored(name: string): string {
  try {
    return localStorage.getItem(name) ?? "";
  } catch {
    return "";
  }
}

function readKey(): string {
  return stored(KEY_STORE) || (/[#&]k=([\w-]{20,200})/.exec(window.location.hash)?.[1] ?? "");
}

/** A link as typed, with https:// added to "www.example.org"; null when it isn't a web address. */
function webLink(raw: string): string | null {
  const s = raw.trim();
  if (!s) return "";
  const full = /^https?:\/\//i.test(s) ? s : /^[^\s/]+\.[^\s]+$/.test(s) ? `https://${s}` : s;
  try {
    const u = new URL(full);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? full : null;
  } catch {
    return null;
  }
}

const today = () => new Date().toLocaleDateString("en-CA");

const input =
  "block w-full min-w-0 rounded-[4px] border-2 bg-white px-4 text-[1.05rem] font-semibold text-pkf-navy outline-none transition-colors placeholder:font-medium placeholder:text-pkf-navy/60 focus:border-pkf-sky focus:ring-4 focus:ring-pkf-sky/25";
const border = (bad: boolean) => (bad ? "border-pkf-magenta" : "border-pkf-navy/25 hover:border-pkf-navy/55");
const label = "mb-2 block text-[0.98rem] font-850 text-pkf-navy";
const optional = <span className="font-semibold text-pkf-navy/75"> (if you like)</span>;

export default function RequestsPage() {
  const [key, setKey] = useState(readKey);
  // opening the private link while this page is already open
  useEffect(() => {
    const again = () => setKey(readKey());
    window.addEventListener("hashchange", again);
    return () => window.removeEventListener("hashchange", again);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-pkf-sky text-pkf-navy">
      <SEO title="Website and social media requests | Kindness Forward" description="A private page for the Kindness Forward team." path="/requests" siteUrl="https://passkindnessforward.com" noindex />
      <header className="bg-white">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center px-5 md:px-10">
          <a href="/" className="inline-flex min-h-[44px] items-center">
            <img src="/logo-PKF-horizontal-color@2x.png" alt="Kindness Forward" width={1098} height={320} className="h-11 w-auto" />
          </a>
        </div>
      </header>
      <main className="inv-page mx-auto grid w-full max-w-[1200px] grow grid-cols-1 content-start gap-8 px-5 pb-28 pt-10 md:px-10 md:py-16 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h1 className="display-lg hl-heavy">What would you like made or changed?</h1>
          <p className="mt-5 max-w-[36ch] text-pretty text-lg font-semibold leading-relaxed">
            Send us your requests for the website or social media, one at a time. They go straight to Simone.
          </p>
        </div>
        <div className="self-start rounded-[6px] bg-white p-5 shadow-[0_30px_60px_-40px_rgba(14,35,75,0.7)] sm:p-8 md:p-10 lg:col-span-7">
          {key ? (
            <RequestForm linkKey={key} />
          ) : (
            <>
              <h2 className="text-2xl font-850 leading-tight">This page opens with a private link</h2>
              <p className="mt-3 text-lg font-semibold leading-relaxed">Please open it from the link Simone sent you. If you can't find it, ask Simone to send it again.</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function RequestForm({ linkKey }: { linkKey: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [area, setArea] = useState<Area | "">("");
  const [message, setMessage] = useState("");
  const [links, setLinks] = useState([""]);
  const [files, setFiles] = useState<File[]>([]);
  const [fileProblem, setFileProblem] = useState("");
  const [percent, setPercent] = useState(0);
  // files already sent, so trying again after a problem doesn't send them twice
  const uploaded = useRef(new Map<File, string>());
  const [date, setDate] = useState("");
  const [name, setName] = useState(() => stored(NAME_STORE));
  const [honey, setHoney] = useState("");
  const [tried, setTried] = useState(false);
  const thanks = useRef<HTMLHeadingElement>(null);

  const errors: Partial<Record<Field, string>> = {};
  if (!area) errors.area = "Please choose one.";
  if (!message.trim()) errors.message = "Please tell us what you'd like.";
  else if ([...message.trim()].length > MAX) errors.message = `That's a little long for one request. Please keep it under ${MAX.toLocaleString("en-US")} characters.`;
  const badLink = links.findIndex((l) => webLink(l) === null);
  if (badLink >= 0) errors.links = "That doesn't look like a web address.";
  if (!name.trim()) errors.name = "Please add your name.";
  // nothing is marked wrong until someone has tried to send
  const shown = tried ? errors : {};

  useEffect(() => {
    if (status === "sent") thanks.current?.focus();
  }, [status]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files];
    let problem = "";
    for (const f of list) {
      if (next.some((n) => n.name === f.name && n.size === f.size && n.lastModified === f.lastModified)) continue;
      if (!FILE_EXT.test(f.name)) problem = `"${f.name}" isn't a kind of file we can take here. Please share it as a link instead.`;
      else if (f.size > FILE_MB * 1048576) problem = `"${f.name}" is over ${FILE_MB} MB. Please share it as a link instead.`;
      else if (!f.size) problem = `"${f.name}" is empty.`;
      else if (next.length === FILES_MAX) problem = `Up to ${FILES_MAX} files, please. You can send the rest in another request.`;
      else next.push(f);
    }
    setFiles(next);
    setFileProblem(problem);
  }

  async function sendFiles() {
    const todo = files.filter((f) => !uploaded.current.has(f));
    if (!todo.length) return;
    const total = todo.reduce((n, f) => n + f.size, 0);
    let done = 0;
    setPercent(0);
    const { uploads } = await post<{ uploads: Upload[] }>({ key: linkKey, action: "upload", files: todo.map((f) => ({ name: f.name })) });
    for (const [i, f] of todo.entries()) {
      await putFile(uploads[i].url, f, (bytes) => setPercent(Math.floor(((done + bytes) / total) * 100)));
      uploaded.current.set(f, uploads[i].path);
      done += f.size;
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    setTried(true);
    const first = (["area", "message", "links", "name"] as Field[]).find((f) => errors[f]);
    if (first) {
      document.getElementById(first === "area" ? "rq-area-website" : first === "links" ? `rq-link-${badLink}` : `rq-${first}`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      await sendFiles();
      await post({
        key: linkKey,
        area,
        message: message.trim(),
        links: links.map(webLink).filter(Boolean),
        files: files.map((f) => ({ path: uploaded.current.get(f), name: f.name })),
        needed_by: date,
        name: name.trim(),
        website: honey,
      });
    } catch (problem) {
      setStatus(problem === "closed" || problem === "limited" ? problem : "error");
      return;
    }
    try {
      localStorage.setItem(NAME_STORE, name.trim());
    } catch {
      /* storage blocked: the name is typed again next time */
    }
    setArea("");
    setMessage("");
    setLinks([""]);
    setFiles([]);
    setFileProblem("");
    uploaded.current.clear();
    setDate("");
    setTried(false);
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div role="status">
        <span className="flex h-14 w-14 items-center justify-center rounded-[6px] bg-pkf-gold" aria-hidden="true">
          <Check size={30} strokeWidth={3.2} />
        </span>
        <h2 ref={thanks} tabIndex={-1} className="mt-6 text-[2rem] font-850 leading-[1.1] tracking-[-0.03em] outline-none focus-visible:outline-none">
          Thank you, {name.trim().split(/\s+/)[0]}
        </h2>
        <p className="mt-3 text-lg font-semibold leading-relaxed">Your request is on its way to Simone.</p>
        <button type="button" className="inv-btn-navy mt-8 min-h-[52px]" onClick={() => setStatus("idle")}>
          Send another
          <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="relative">
      {/* a field people never see: only a script fills it in */}
      <div aria-hidden="true" className="absolute -start-[9999px] top-0 h-px w-px overflow-hidden">
        <label htmlFor="rq-website">Website</label>
        <input id="rq-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} />
      </div>

      <fieldset aria-describedby={shown.area ? "rq-area-error" : undefined}>
        <legend className={label}>What is it for?</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {AREAS.map(([id, text]) => (
            <label
              key={id}
              htmlFor={`rq-area-${id}`}
              className={`relative flex min-h-[54px] cursor-pointer items-center justify-between gap-2 rounded-[4px] border-2 px-4 text-[1.05rem] font-850 leading-tight transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pkf-sky/40 ${
                area === id ? "border-pkf-navy bg-pkf-gold" : shown.area ? "border-pkf-magenta" : "border-pkf-navy/25 hover:border-pkf-navy/55"
              }`}
            >
              <input id={`rq-area-${id}`} type="radio" name="area" value={id} checked={area === id} onChange={() => setArea(id)} className="sr-only" />
              {text}
              {area === id && <Check size={20} strokeWidth={3.2} aria-hidden="true" />}
            </label>
          ))}
        </div>
        <Problem id="rq-area-error" text={shown.area} />
      </fieldset>

      <div className="mt-6">
        <label htmlFor="rq-message" className={label}>
          What would you like?
        </label>
        <textarea
          id="rq-message"
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={!!shown.message}
          aria-describedby={shown.message ? "rq-message-error" : undefined}
          className={`${input} min-h-[150px] resize-y py-3.5 leading-relaxed ${border(!!shown.message)}`}
        />
        <Problem id="rq-message-error" text={shown.message} />
      </div>

      <div className="mt-6" role="group" aria-labelledby="rq-files-label">
        <p id="rq-files-label" className={label}>
          Photos and files{optional}
        </p>
        <label
          htmlFor="rq-files"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (status !== "sending") addFiles(e.dataTransfer.files);
          }}
          className="relative flex min-h-[76px] cursor-pointer items-center gap-4 rounded-[4px] border-2 border-dashed border-pkf-navy/40 bg-pkf-sky-wash px-4 py-3.5 transition-colors hover:border-pkf-navy has-[:disabled]:cursor-wait has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-pkf-sky/40"
        >
          <ImagePlus size={28} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[1.05rem] font-850 leading-tight">Add photos or files</span>
            <span className="mt-1 block text-sm font-semibold leading-snug text-pkf-navy/80">
              Up to {FILES_MAX}, and {FILE_MB} MB each
            </span>
          </span>
          <input
            id="rq-files"
            type="file"
            multiple
            accept={ACCEPT}
            disabled={status === "sending"}
            aria-describedby={fileProblem ? "rq-files-error" : undefined}
            onChange={(e) => {
              addFiles(e.target.files);
              // so the same file can be chosen again after it's removed
              e.target.value = "";
            }}
            className="sr-only"
          />
        </label>
        <div aria-live="polite">
          <Problem id="rq-files-error" text={fileProblem} />
        </div>
        {files.length > 0 && (
          <ul className="mt-3 grid grid-cols-1 gap-2.5">
            {files.map((f) => (
              <FileRow
                key={`${f.name}-${f.size}-${f.lastModified}`}
                file={f}
                locked={status === "sending"}
                onRemove={() => {
                  setFiles(files.filter((x) => x !== f));
                  setFileProblem("");
                }}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6" role="group" aria-labelledby="rq-links-label">
        <p id="rq-links-label" className={label}>
          Links{optional}
        </p>
        <div className="grid grid-cols-1 gap-2.5">
          {links.map((l, i) => (
            <div key={i} className="flex gap-2">
              <input
                id={`rq-link-${i}`}
                type="url"
                inputMode="url"
                autoComplete="off"
                maxLength={600}
                placeholder="https://"
                aria-label={links.length > 1 ? `Link ${i + 1}` : "Link"}
                value={l}
                onChange={(e) => setLinks(links.map((x, j) => (j === i ? e.target.value : x)))}
                aria-invalid={!!shown.links && webLink(l) === null}
                aria-describedby={shown.links ? "rq-links-error" : undefined}
                className={`${input} h-14 ${border(!!shown.links && webLink(l) === null)}`}
              />
              {links.length > 1 && <RemoveButton name={`link ${i + 1}`} onClick={() => setLinks(links.filter((_, j) => j !== i))} />}
            </div>
          ))}
        </div>
        <Problem id="rq-links-error" text={shown.links} />
        {links.length < LINKS_MAX && (
          <button
            type="button"
            onClick={() => {
              setLinks([...links, ""]);
              requestAnimationFrame(() => document.getElementById(`rq-link-${links.length}`)?.focus());
            }}
            className="mt-1.5 inline-flex min-h-[44px] items-center gap-1.5 text-[0.98rem] font-850 underline decoration-pkf-sky decoration-[3px] underline-offset-4 hover:decoration-pkf-navy"
          >
            <Plus size={18} strokeWidth={3} aria-hidden="true" />
            Add another link
          </button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="rq-date" className={label}>
            Needed by{optional}
          </label>
          <input id="rq-date" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} className={`${input} h-14 appearance-none ${border(false)}`} />
        </div>
        <div className="min-w-0">
          <label htmlFor="rq-name" className={label}>
            Your name
          </label>
          <input
            id="rq-name"
            type="text"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!shown.name}
            aria-describedby={shown.name ? "rq-name-error" : undefined}
            className={`${input} h-14 ${border(!!shown.name)}`}
          />
          <Problem id="rq-name-error" text={shown.name} />
        </div>
      </div>

      <div aria-live="polite">
        {status === "error" && <Notice>Your request didn't go through, and everything you wrote is still here. Please try again in a moment, or message Simone directly.</Notice>}
        {status === "limited" && <Notice>That's a lot of requests in a short time. Everything you wrote is still here, so please try again in ten minutes.</Notice>}
        {status === "closed" && <Notice>This private link has been closed. Please ask Simone for a new one.</Notice>}
      </div>

      <button type="submit" disabled={status === "sending"} className="inv-btn-navy mt-8 min-h-[56px] w-full text-[1.05rem] disabled:cursor-wait disabled:opacity-80 sm:w-auto">
        {status === "sending" ? (
          <>
            <Loader2 size={20} className="animate-spin" aria-hidden="true" />
            {files.length > 0 && percent < 100 ? `Sending ${percent}%` : "Sending"}
          </>
        ) : (
          <>
            Send request
            <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}

function RemoveButton({ name, onClick, disabled }: { name: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={`Remove ${name}`}
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-[48px] w-12 shrink-0 items-center justify-center rounded-[4px] transition-colors hover:bg-pkf-sky-wash disabled:opacity-40"
    >
      <X size={22} strokeWidth={2.8} aria-hidden="true" />
    </button>
  );
}

function FileRow({ file, locked, onRemove }: { file: File; locked: boolean; onRemove: () => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const Icon = file.type.startsWith("video/") ? Film : FileText;

  return (
    <li className="flex items-center gap-3 rounded-[4px] border-2 border-pkf-navy/25 p-1.5">
      {src ? (
        // some phone photos can't be shown by every browser: fall back to the icon
        <img src={src} alt="" onError={() => setSrc("")} className="h-14 w-14 shrink-0 rounded-[3px] object-cover" />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[3px] bg-pkf-sky-wash">
          <Icon size={26} aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 grow">
        <span className="block truncate font-bold">{file.name}</span>
        <span className="block text-sm font-semibold text-pkf-navy/80">{size(file.size)}</span>
      </span>
      <RemoveButton name={file.name} onClick={onRemove} disabled={locked} />
    </li>
  );
}

function Problem({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-bold text-pkf-magenta">
      <AlertCircle size={16} className="mt-px shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-7 flex items-start gap-3 rounded-[4px] border-s-[6px] border-pkf-magenta px-4 py-3.5 text-[0.98rem] font-semibold leading-snug shadow-[0_0_0_1px_#dcecf5]">
      <AlertCircle size={20} className="mt-px shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
