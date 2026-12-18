import { useEffect, useState } from "react";
import { api, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import type { SettingsData } from "../types";
import { fmtDateTime } from "../lib/format";
import { ErrorBanner, PageHeader, TagChip } from "../components/ui";

type Gmail = { configured: boolean; connected: boolean; error?: string };

export default function Settings() {
  const { tags } = useMeta();
  const [s, setS] = useState<SettingsData | null>(null);
  const [gmail, setGmail] = useState<Gmail | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  type SheetStatus = { configured: boolean; has_service_account: boolean; has_sheet_id: boolean; service_account_email: string; last_at: string; last_result: string; running: boolean };
  const [sheet, setSheet] = useState<SheetStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const loadSheet = () => api<SheetStatus>("/sheet/status").then(setSheet).catch((e) => setError(errorText(e)));
  async function syncNow() {
    setSyncing(true); setError("");
    try {
      await api("/sheet/sync", { method: "POST" });
      // The sync runs in the background: check back until it reports a new result.
      const before = sheet?.last_at ?? "";
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const st = await api<SheetStatus>("/sheet/status");
        setSheet(st);
        if (!st.running && st.last_at && st.last_at !== before) break;
      }
    } catch (e) { setError(errorText(e)); } finally { setSyncing(false); }
  }

  const checkGmail = () => { setGmail(null); api<Gmail>("/gmail/status").then(setGmail).catch((e) => setError(errorText(e))); };
  useEffect(() => {
    api<SettingsData>("/settings").then(setS).catch((e) => setError(errorText(e)));
    checkGmail();
    loadSheet();
  }, []);

  if (!s) return <><PageHeader title="Settings" /><ErrorBanner message={error} /></>;
  const set = <K extends keyof SettingsData>(k: K, v: SettingsData[K]) => { setS({ ...s, [k]: v }); setSaved(false); };

  async function save() {
    setSaving(true); setError("");
    try {
      const { access_code_configured: _a, app_url: _b, sync_last_at: _c, sync_last_result: _d, sync_state: _e, ...body } = s!;
      setS({ ...s!, ...(await api<SettingsData>("/settings", { method: "PUT", body })) });
      setSaved(true);
    } catch (e) { setError(errorText(e)); } finally { setSaving(false); }
  }

  const toggleDefault = (id: string) => set("default_tags", s.default_tags.includes(id) ? s.default_tags.filter((t) => t !== id) : [...s.default_tags, id]);

  return (
    <>
      <PageHeader title="Settings" />
      <ErrorBanner message={error} onClose={() => setError("")} />
      <div className="max-w-2xl space-y-5">
        <section className="card flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Gmail connection</h2>
            {!gmail ? <p className="text-sm text-slate-500">Checking…</p>
              : gmail.connected ? <p className="text-sm text-green-700">● Connected — ready to send as {s.sender_email}</p>
              : !gmail.configured ? <p className="text-sm text-red-700">● Not set up. Add the Google variables in Netlify (see the README).</p>
              : <p className="text-sm text-red-700">● Not connected: {gmail.error}</p>}
          </div>
          <button className="btn btn-sm" onClick={checkGmail}>Re-check</button>
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">Sending</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Sender name</label><input className="input" value={s.sender_name} onChange={(e) => set("sender_name", e.target.value)} /></div>
            <div><label className="label">Sender email</label><input className="input" type="email" value={s.sender_email} onChange={(e) => set("sender_email", e.target.value)} /></div>
          </div>
          <div>
            <label className="label">Email footer text</label>
            <textarea className="input" rows={2} value={s.footer_text} onChange={(e) => set("footer_text", e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">Shown at the bottom of every email, above the unsubscribe link. Tip: include your company name and postal address.</p>
          </div>
          <div className="max-w-[12rem]">
            <label className="label">Daily send cap</label>
            <input className="input" type="number" min={1} max={2000} value={s.daily_cap} onChange={(e) => set("daily_cap", Number(e.target.value))} />
            <p className="mt-1 text-xs text-slate-500">Max emails per rolling 24 hours. Bigger lists continue automatically.</p>
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">Google Sheet sync (for Looker Studio)</h2>
          {!sheet ? <p className="text-sm text-slate-500">Checking…</p> : !sheet.configured ? (
            <p className="text-sm text-red-700">● Not set up. Add GOOGLE_SERVICE_ACCOUNT_JSON and SHEET_ID in Netlify (see the README).</p>
          ) : (
            <p className="text-sm text-green-700">● Set up. Share the Sheet with <b>{sheet.service_account_email}</b> (Editor). Runs every night.</p>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.include_contact_details} onChange={(e) => set("include_contact_details", e.target.checked)} />
            Include contact details in the sync
          </label>
          <p className="text-xs text-slate-500">Off (recommended): the Sheet only has lead ID, source, tags, stage and dates. No names, emails or WhatsApp numbers. Save settings after changing this, then sync.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn" disabled={!sheet?.configured || syncing || !!sheet?.running} onClick={syncNow}>{syncing || sheet?.running ? "Syncing…" : "Sync now"}</button>
            <span className="text-sm text-slate-600">
              {sheet?.last_at ? <>Last sync: {fmtDateTime(sheet.last_at)} — <span className={sheet.last_result.startsWith("OK") ? "text-green-700" : "text-red-700"}>{sheet.last_result}</span></> : "Never synced yet."}
            </span>
          </div>
        </section>

        <section className="card space-y-2">
          <h2 className="font-semibold">Default tags</h2>
          <p className="text-sm text-slate-500">Added to every new lead automatically.</p>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => <TagChip key={t.id} tag={t} active={s.default_tags.includes(t.id)} onClick={() => toggleDefault(t.id)} />)}
            {!tags.length && <span className="text-sm text-slate-400">No tags yet.</span>}
          </div>
        </section>

        <section className="card space-y-2">
          <h2 className="font-semibold">Access code</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.access_code_enabled} onChange={(e) => set("access_code_enabled", e.target.checked)} />
            Ask for the access code when opening the app
          </label>
          <p className="text-xs text-slate-500">
            {s.access_code_configured
              ? "The code itself is the APP_ACCESS_CODE variable in Netlify. To change it, edit it there. Untick the box above (or empty the variable) to switch the code screen off."
              : "No APP_ACCESS_CODE is set in Netlify, so the app is currently open to anyone with the link. Add the variable to turn the code screen on."}
          </p>
        </section>

        <div className="flex items-center gap-3">
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save settings"}</button>
          {saved && <span className="text-sm text-green-700">Saved ✓</span>}
        </div>
      </div>
    </>
  );
}
