// CSV import: pick a file, preview, choose whether these people agreed to marketing emails, go.
import { useState } from "react";
import { api, errorText } from "../lib/api";
import { parseCsv } from "../lib/csv";
import { Modal, ErrorBanner } from "./ui";

export default function ImportDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    const parsed = parseCsv(await file.text());
    if (parsed.length && !("email" in parsed[0])) setError('The file needs an "email" column. Columns: name, email, whatsapp, source, tags.');
    else setError("");
    setRows(parsed);
  }

  async function run() {
    setBusy(true);
    setError("");
    const total = { created: 0, updated: 0, errors: [] as string[] };
    try {
      // Send in small batches so each request finishes quickly.
      for (let i = 0; i < rows.length; i += 50) {
        const r = await api<{ created: number; updated: number; errors: string[] }>("/leads/import", {
          method: "POST",
          body: { rows: rows.slice(i, i + 50), consent },
        });
        total.created += r.created;
        total.updated += r.updated;
        total.errors.push(...r.errors.map((m) => m.replace(/^Row (\d+)/, (_x, n) => `Row ${Number(n) + i}`)));
      }
      setResult(total);
      onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Import leads from CSV" onClose={onClose}>
      <ErrorBanner message={error} />
      {result ? (
        <div className="space-y-3 text-sm">
          <p className="font-semibold text-green-700">Done: {result.created} added, {result.updated} updated.</p>
          {result.errors.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-lg bg-amber-50 p-2 text-amber-900">
              <p className="mb-1 font-semibold">{result.errors.length} row(s) skipped:</p>
              {result.errors.map((m, i) => <p key={i}>{m}</p>)}
            </div>
          )}
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      ) : (
        <div className="space-y-4 text-sm">
          <p className="text-slate-600">
            Columns: <code>name, email, whatsapp, source, tags</code> (tags separated by commas or semicolons).
            Existing emails are updated, not duplicated. Missing sources are set to "CSV import".
          </p>
          <input type="file" accept=".csv,text/csv" onChange={(e) => pick(e.target.files?.[0])} className="block w-full text-sm" />
          {rows.length > 0 && (
            <>
              <p className="text-slate-600">{fileName}: <b>{rows.length}</b> row(s). First rows: {rows.slice(0, 3).map((r) => r.email).join(", ")}…</p>
              <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3">
                <input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>These people have agreed to receive marketing emails from us. <span className="text-slate-500">(Leave unticked if you're not sure — they can still be kept as leads but won't get broadcasts.)</span></span>
              </label>
            </>
          )}
          <button className="btn btn-primary" disabled={busy || !rows.length || !("email" in (rows[0] ?? {}))} onClick={run}>
            {busy ? "Importing…" : `Import ${rows.length || ""} leads`}
          </button>
        </div>
      )}
    </Modal>
  );
}
