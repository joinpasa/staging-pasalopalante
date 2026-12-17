import { useState } from "react";
import { api, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import type { Source } from "../types";
import { ErrorBanner, PageHeader } from "../components/ui";

function SourceRow({ source, onChanged, onError }: { source: Source; onChanged: () => void; onError: (m: string) => void }) {
  const [name, setName] = useState(source.name);
  const save = () => api(`/sources/${source.id}`, { method: "PATCH", body: { name } }).then(onChanged).catch((e) => onError(errorText(e)));
  const remove = () => {
    if (!confirm(`Delete the source "${source.name}"?`)) return;
    api(`/sources/${source.id}`, { method: "DELETE" }).then(onChanged).catch((e) => onError(errorText(e)));
  };
  return (
    <li className="flex flex-wrap items-center gap-2 py-3">
      <input className="input max-w-md flex-1" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="ml-auto flex gap-2">
        {name !== source.name && <button className="btn btn-primary btn-sm" onClick={save}>Save</button>}
        <button className="btn btn-danger btn-sm" onClick={remove}>Delete</button>
      </div>
    </li>
  );
}

export default function Sources() {
  const { sources, refresh } = useMeta();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/sources", { method: "POST", body: { name } });
      setName("");
      await refresh();
    } catch (err) { setError(errorText(err)); }
  }

  return (
    <>
      <PageHeader title="Sources" subtitle="Where leads come from. Every lead has exactly one source." />
      <ErrorBanner message={error} onClose={() => setError("")} />
      <form onSubmit={add} className="card mb-5 flex flex-wrap items-center gap-2">
        <input className="input max-w-md flex-1" placeholder="New source name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary" disabled={!name.trim()}>Add source</button>
      </form>
      <ul className="card divide-y divide-slate-100 py-0">
        {sources.map((s) => <SourceRow key={s.id + s.name} source={s} onChanged={refresh} onError={setError} />)}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Tip: website forms can send a "source" field using these exact names to file leads automatically.</p>
    </>
  );
}
