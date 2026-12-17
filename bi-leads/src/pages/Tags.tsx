import { useState } from "react";
import { api, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import type { Tag } from "../types";
import { Empty, ErrorBanner, PageHeader } from "../components/ui";

function TagRow({ tag, onChanged, onError }: { tag: Tag; onChanged: () => void; onError: (m: string) => void }) {
  const [name, setName] = useState(tag.name);
  const [colour, setColour] = useState(tag.colour);
  const dirty = name !== tag.name || colour !== tag.colour;

  const save = () => api(`/tags/${tag.id}`, { method: "PATCH", body: { name, colour } }).then(onChanged).catch((e) => onError(errorText(e)));
  const remove = () => {
    if (!confirm(`Delete the tag "${tag.name}"? It will be removed from ${tag.lead_count ?? 0} lead(s).`)) return;
    api(`/tags/${tag.id}`, { method: "DELETE" }).then(onChanged).catch((e) => onError(errorText(e)));
  };

  return (
    <li className="flex flex-wrap items-center gap-2 py-3">
      <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} className="h-9 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5" aria-label="Colour" />
      <input className="input max-w-xs flex-1" value={name} onChange={(e) => setName(e.target.value)} />
      <span className="text-xs text-slate-400">{tag.lead_count ?? 0} lead(s)</span>
      <div className="ml-auto flex gap-2">
        {dirty && <button className="btn btn-primary btn-sm" onClick={save}>Save</button>}
        <button className="btn btn-danger btn-sm" onClick={remove}>Delete</button>
      </div>
    </li>
  );
}

export default function Tags() {
  const { tags, refresh } = useMeta();
  const [name, setName] = useState("");
  const [colour, setColour] = useState("#2563eb");
  const [error, setError] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/tags", { method: "POST", body: { name, colour } });
      setName("");
      await refresh();
    } catch (err) { setError(errorText(err)); }
  }

  return (
    <>
      <PageHeader title="Tags" subtitle="Labels you can put on leads. A lead can have as many as you like." />
      <ErrorBanner message={error} onClose={() => setError("")} />
      <form onSubmit={add} className="card mb-5 flex flex-wrap items-center gap-2">
        <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} className="h-9 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5" aria-label="Colour" />
        <input className="input max-w-xs flex-1" placeholder="New tag name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary" disabled={!name.trim()}>Add tag</button>
      </form>
      {tags.length === 0 ? <Empty>No tags yet. Add one above.</Empty> : (
        <ul className="card divide-y divide-slate-100 py-0">
          {tags.map((t) => <TagRow key={t.id + t.name + t.colour} tag={t} onChanged={refresh} onError={setError} />)}
        </ul>
      )}
    </>
  );
}
