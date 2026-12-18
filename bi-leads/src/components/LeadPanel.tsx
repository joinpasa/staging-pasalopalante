// The side panel for one lead (or a new one): all fields, tags, follow-up, notes, subscribe toggle.
import { useEffect, useState } from "react";
import { api, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import { fmtDateTime } from "../lib/format";
import { STAGES, type LeadDetail, type Note, type Stage } from "../types";
import { ErrorBanner } from "./ui";

type Form = {
  name: string; email: string; whatsapp: string; stage: Stage; source_id: string;
  tag_ids: string[]; next_follow_up: string; subscribed: boolean; marketing_consent: boolean;
};

export default function LeadPanel({ leadId, onClose, onChanged }: { leadId: string; onClose: () => void; onChanged: () => void }) {
  const isNew = leadId === "new";
  const { tags, sources } = useMeta();
  const [form, setForm] = useState<Form | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [details, setDetails] = useState<Record<string, unknown>>({});
  const [created, setCreated] = useState("");
  const [noteText, setNoteText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [picking, setPicking] = useState(false);
  const [tagSearch, setTagSearch] = useState("");

  useEffect(() => {
    setError("");
    setSaved(false);
    if (isNew) {
      const manual = sources.find((s) => s.name === "Manual entry") ?? sources[0];
      setForm({ name: "", email: "", whatsapp: "", stage: "New", source_id: manual?.id ?? "", tag_ids: [], next_follow_up: "", subscribed: true, marketing_consent: false });
      setNotes([]);
      return;
    }
    setForm(null);
    api<LeadDetail>(`/leads/${leadId}`)
      .then((l) => {
        setForm({
          name: l.name, email: l.email, whatsapp: l.whatsapp, stage: l.stage, source_id: l.source?.id ?? "",
          tag_ids: l.tag_ids, next_follow_up: l.next_follow_up ?? "", subscribed: l.subscribed, marketing_consent: l.marketing_consent,
        });
        setNotes(l.notes);
        setDetails(l.details ?? {});
        setCreated(l.created_at);
      })
      .catch((e) => setError(errorText(e)));
  }, [leadId, isNew, sources]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => (f ? { ...f, [k]: v } : f)); setSaved(false); };
  const toggleTag = (id: string) => form && set("tag_ids", form.tag_ids.includes(id) ? form.tag_ids.filter((t) => t !== id) : [...form.tag_ids, id]);

  async function save() {
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const body = { ...form, next_follow_up: form.next_follow_up || null };
      if (isNew) await api("/leads", { method: "POST", body });
      else await api(`/leads/${leadId}`, { method: "PATCH", body });
      onChanged();
      if (isNew) onClose();
      else {
        setSaved(true);
        const fresh = await api<LeadDetail>(`/leads/${leadId}`); // pick up any automatic note
        setNotes(fresh.notes);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function addNote() {
    if (!noteText.trim()) return;
    try {
      const n = await api<Note>(`/leads/${leadId}/notes`, { method: "POST", body: { text: noteText } });
      setNotes([n, ...notes]);
      setNoteText("");
    } catch (e) { setError(errorText(e)); }
  }

  async function removeNote(id: string) {
    if (!confirm("Delete this note?")) return;
    try {
      await api(`/notes/${id}`, { method: "DELETE" });
      setNotes(notes.filter((n) => n.id !== id));
    } catch (e) { setError(errorText(e)); }
  }

  async function remove() {
    if (!confirm("Delete this lead and all its notes? This can't be undone.")) return;
    try {
      await api(`/leads/${leadId}`, { method: "DELETE" });
      onChanged();
      onClose();
    } catch (e) { setError(errorText(e)); }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={onClose}>
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{isNew ? "Add lead" : form?.name || form?.email || "Lead"}</h2>
          <button onClick={onClose} className="text-2xl leading-none text-slate-400 hover:text-slate-700" aria-label="Close">×</button>
        </div>
        <ErrorBanner message={error} onClose={() => setError("")} />
        {!form ? (
          <p className="text-sm text-slate-500">{error ? "" : "Loading…"}</p>
        ) : (
          <div className="space-y-4">
            <div><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div><label className="label">WhatsApp</label><input className="input" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+44…" /></div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Stage</label>
                <select className="input" value={form.stage} onChange={(e) => set("stage", e.target.value as Stage)}>
                  {STAGES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Source</label>
                <select className="input" value={form.source_id} onChange={(e) => set("source_id", e.target.value)}>
                  {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Tags</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.filter((t) => form.tag_ids.includes(t.id)).map((t) => (
                  <span key={t.id} style={{ backgroundColor: t.colour + "22", color: t.colour, borderColor: t.colour + "55" }}
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium">
                    {t.name}
                    <button type="button" onClick={() => toggleTag(t.id)} className="font-bold leading-none opacity-60 hover:opacity-100" aria-label={`Remove ${t.name}`}>×</button>
                  </span>
                ))}
                {!form.tag_ids.length && <span className="text-sm text-slate-400">No tags</span>}
                <button type="button" onClick={() => { setPicking((v) => !v); setTagSearch(""); }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 text-sm font-bold text-slate-600 hover:bg-slate-100" title="Add a tag" aria-label="Add a tag">+</button>
              </div>
              {picking && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
                  <input autoFocus className="input" placeholder="Search tags…" value={tagSearch} onChange={(e) => setTagSearch(e.target.value)} />
                  <div className="mt-2 max-h-48 overflow-y-auto">
                    {(() => {
                      const q = tagSearch.trim().toLowerCase();
                      const options = tags.filter((t) => !form.tag_ids.includes(t.id) && (!q || t.name.toLowerCase().includes(q)));
                      return options.length === 0 ? <p className="p-2 text-sm text-slate-400">{tags.length ? "No matching tags." : "No tags yet. Create some on the Tags page."}</p> : (
                        <ul>
                          {options.slice(0, 50).map((t) => (
                            <li key={t.id}>
                              <button type="button" onClick={() => { toggleTag(t.id); setPicking(false); setTagSearch(""); }}
                                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.colour }} />{t.name}
                              </button>
                            </li>
                          ))}
                          {options.length > 50 && <li className="px-2 py-1 text-xs text-slate-400">Keep typing to narrow down ({options.length - 50} more)…</li>}
                        </ul>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="label">Next follow-up</label>
              <div className="flex gap-2">
                <input className="input" type="date" value={form.next_follow_up} onChange={(e) => set("next_follow_up", e.target.value)} />
                {form.next_follow_up && <button className="btn" onClick={() => set("next_follow_up", "")}>Clear</button>}
              </div>
            </div>

            <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.subscribed} onChange={(e) => set("subscribed", e.target.checked)} />
                <span><b>{form.subscribed ? "Subscribed" : "Unsubscribed"}</b> to broadcasts</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.marketing_consent} onChange={(e) => set("marketing_consent", e.target.checked)} />
                <span>Consent to marketing emails</span>
              </label>
              <p className="text-xs text-slate-500">Broadcasts only go to people who are subscribed <i>and</i> have given consent.</p>
            </div>

            <div className="flex items-center gap-2">
              <button className="btn btn-primary" disabled={saving || !form.email} onClick={save}>{saving ? "Saving…" : isNew ? "Add lead" : "Save changes"}</button>
              {saved && <span className="text-sm text-green-700">Saved ✓</span>}
              {!isNew && <button className="btn btn-danger ml-auto" onClick={remove}>Delete</button>}
            </div>

            {!isNew && (
              <>
                <hr />
                <div>
                  <label className="label">Notes</label>
                  <div className="flex gap-2">
                    <textarea className="input" rows={2} placeholder="Add a note…" value={noteText} onChange={(e) => setNoteText(e.target.value)} />
                    <button className="btn btn-primary self-start" onClick={addNote} disabled={!noteText.trim()}>Add</button>
                  </div>
                  <ul className="mt-3 space-y-3 border-l-2 border-slate-200 pl-3">
                    {notes.map((n) => (
                      <li key={n.id} className="text-sm">
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>{fmtDateTime(n.created_at)}</span>
                          <button className="hover:text-red-600" onClick={() => removeNote(n.id)}>delete</button>
                        </div>
                        <p className="whitespace-pre-wrap">{n.text}</p>
                      </li>
                    ))}
                    {!notes.length && <li className="text-sm text-slate-400">No notes yet.</li>}
                  </ul>
                </div>
                {Object.keys(details).length > 0 && (
                  <div>
                    <label className="label">Extra details from forms</label>
                    <dl className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
                      {Object.entries(details).map(([k, v]) => (
                        <div key={k} className="flex gap-2"><dt className="font-medium text-slate-500">{k}:</dt><dd className="break-words">{String(v)}</dd></div>
                      ))}
                    </dl>
                  </div>
                )}
                <p className="text-xs text-slate-400">Added {fmtDateTime(created)}</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
