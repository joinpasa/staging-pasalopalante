// Named short links: /go/book -> https://... . Clicks are counted (bots excluded), including anonymous ones.
import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import type { ShortLink } from "../types";
import { Empty, ErrorBanner, Modal, PageHeader } from "../components/ui";
import { CopyButton } from "../components/ImagePicker";

export default function Links() {
  const [links, setLinks] = useState<ShortLink[] | null>(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<Partial<ShortLink> | null>(null);
  const [saving, setSaving] = useState(false);
  const origin = window.location.origin;

  const load = useCallback(() => api<ShortLink[]>("/links").then(setLinks).catch((e) => setError(errorText(e))), []);
  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!edit) return;
    setSaving(true); setError("");
    try {
      const body = { slug: edit.slug, destination: edit.destination };
      if (edit.id) await api(`/links/${edit.id}`, { method: "PATCH", body });
      else await api("/links", { method: "POST", body });
      setEdit(null); await load();
    } catch (e) { setError(errorText(e)); } finally { setSaving(false); }
  }

  async function remove(l: ShortLink) {
    if (!confirm(`Delete /go/${l.slug}? Anywhere you've used it will stop working, and its click history is removed.`)) return;
    try { await api(`/links/${l.id}`, { method: "DELETE" }); await load(); } catch (e) { setError(errorText(e)); }
  }

  return (
    <>
      <PageHeader title="Links" subtitle="Short links for your websites, social posts and email signature. Every click is counted.">
        <button className="btn btn-primary" onClick={() => { setError(""); setEdit({ slug: "", destination: "" }); }}>+ New link</button>
      </PageHeader>
      <ErrorBanner message={error} onClose={() => setError("")} />
      {!links ? <p className="text-sm text-slate-500">Loading…</p> : links.length === 0 ? (
        <Empty>No links yet. Make one like <code>/go/book</code> → your Amazon page.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full">
            <thead><tr><th className="th">Short link</th><th className="th">Goes to</th><th className="th text-right">Total clicks</th><th className="th text-right">Unique</th><th className="th">Last click</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {links.map((l) => (
                <tr key={l.id}>
                  <td className="td whitespace-nowrap font-medium">/go/{l.slug}<div className="mt-1"><CopyButton text={`${origin}/go/${l.slug}`} label="Copy link" /></div></td>
                  <td className="td max-w-xs break-all text-xs text-slate-600"><a href={l.destination} target="_blank" rel="noreferrer" className="hover:underline">{l.destination}</a></td>
                  <td className="td text-right font-semibold">{l.total_clicks}</td>
                  <td className="td text-right">{l.unique_clicks}</td>
                  <td className="td whitespace-nowrap text-xs text-slate-500">{fmtDateTime(l.last_click)}</td>
                  <td className="td whitespace-nowrap text-right">
                    <button className="btn btn-sm" onClick={() => { setError(""); setEdit(l); }}>Edit</button>{" "}
                    <button className="btn btn-sm btn-danger" onClick={() => remove(l)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Clicks from scanners and bots are left out. "Unique" counts one per person (or per device, for visitors we can't identify).</p>

      {edit && (
        <Modal title={edit.id ? "Edit link" : "New link"} onClose={() => setEdit(null)}>
          <div className="space-y-3">
            <div>
              <label className="label">Short name</label>
              <div className="flex items-center gap-1"><span className="text-sm text-slate-500">{origin}/go/</span>
                <input className="input" value={edit.slug ?? ""} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} placeholder="book" autoFocus /></div>
              <p className="mt-1 text-xs text-slate-500">Letters, numbers and dashes.</p>
            </div>
            <div>
              <label className="label">Destination</label>
              <input className="input" value={edit.destination ?? ""} onChange={(e) => setEdit({ ...edit, destination: e.target.value })} placeholder="https://www.amazon.co.uk/dp/B0HV83CB8V" />
            </div>
            <div className="flex justify-end gap-2">
              <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
