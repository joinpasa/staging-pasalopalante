// One page for a broadcast: draft editor while it's a draft, progress + per-recipient status afterwards.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import { fmtDateTime } from "../lib/format";
import { STAGES, type AudienceFilter, type Progress, type Recipient } from "../types";
import { ErrorBanner, PageHeader } from "../components/ui";
import RichEditor from "../components/RichEditor";

type Broadcast = {
  id: string; subject: string; body_html: string; audience_filter: AudienceFilter; status: Progress["status"];
  audience: string; progress: Progress; recipients: Recipient[]; created_at: string; sent_at: string | null;
};

const TEST_KEY = "bi_leads_test_email";

export default function BroadcastEdit() {
  const { id = "new" } = useParams();
  const nav = useNavigate();
  const { tags, sources } = useMeta();

  const [b, setB] = useState<Broadcast | null>(null);
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [filter, setFilter] = useState<AudienceFilter>({});
  const [count, setCount] = useState<number | null>(null);
  const [testTo, setTestTo] = useState(localStorage.getItem(TEST_KEY) || "");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [ready, setReady] = useState(id === "new");
  const alive = useRef(true);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async () => {
    if (id === "new") return;
    try {
      const data = await api<Broadcast>(`/broadcasts/${id}${statusFilter ? `?status=${statusFilter}` : ""}`);
      setB(data);
      setSubject(data.subject);
      setHtml(data.body_html);
      setFilter(data.audience_filter ?? {});
      setProgress(data.progress);
      setReady(true);
    } catch (e) { setError(errorText(e)); }
  }, [id, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const isDraft = id === "new" || b?.status === "draft";

  // Live "how many people will get this" counter for drafts.
  useEffect(() => {
    if (!isDraft) return;
    const t = setTimeout(() => {
      api<{ count: number }>("/broadcasts/audience", { method: "POST", body: { audience_filter: filter } })
        .then((r) => setCount(r.count)).catch(() => setCount(null));
    }, 250);
    return () => clearTimeout(t);
  }, [filter, isDraft]);

  // While a broadcast is sending, keep nudging the server to send the next batch.
  useEffect(() => {
    if (!b || b.status !== "sending") return;
    let stop = false;
    (async () => {
      while (!stop && alive.current) {
        try {
          const p = await api<Progress>(`/broadcasts/${b.id}/step`, { method: "POST" });
          if (stop || !alive.current) return;
          setProgress(p);
          if (p.status !== "sending") { load(); return; }
          if (p.waiting_for_cap || p.error) return; // the scheduled job continues later by itself
        } catch (e) {
          setError(errorText(e));
          return;
        }
        await new Promise((r) => setTimeout(r, 400));
      }
    })();
    return () => { stop = true; };
  }, [b?.id, b?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const setF = (k: keyof AudienceFilter, v: string) => setFilter((f) => ({ ...f, [k]: v || undefined }));

  /** Saves the draft (creating it the first time). Returns its id. */
  async function saveDraft(goToIt = true): Promise<string> {
    const body = { subject, body_html: html, audience_filter: filter };
    if (id === "new") {
      const r = await api<{ id: string }>("/broadcasts", { method: "POST", body });
      if (goToIt) nav(`/broadcasts/${r.id}`, { replace: true });
      return r.id;
    }
    await api(`/broadcasts/${id}`, { method: "PATCH", body });
    return id;
  }

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label); setError(""); setInfo("");
    try { await fn(); } catch (e) { setError(errorText(e)); } finally { setBusy(""); }
  }

  const save = () => run("save", async () => { await saveDraft(); setInfo("Draft saved."); });

  const sendTest = () => run("test", async () => {
    localStorage.setItem(TEST_KEY, testTo);
    await api("/broadcasts/test", { method: "POST", body: { to: testTo, subject, body_html: html } });
    setInfo(`Test sent to ${testTo}. Check your inbox (and spam).`);
  });

  const sendNow = () => run("send", async () => {
    if (!subject.trim()) throw new Error("Add a subject first.");
    if (!confirm(`Send "${subject}" to ${count ?? "?"} people now? This can't be undone.`)) return;
    const bid = await saveDraft(false);
    setProgress(await api<Progress>(`/broadcasts/${bid}/send`, { method: "POST" }));
    if (id === "new") nav(`/broadcasts/${bid}`, { replace: true }); // the page then loads the live progress
    else await load();
  });

  const cancel = () => run("cancel", async () => {
    if (!confirm("Stop sending? People who haven't received it yet won't get it.")) return;
    setProgress(await api<Progress>(`/broadcasts/${id}/cancel`, { method: "POST" }));
    await load();
  });

  const retry = () => run("retry", async () => {
    await api(`/broadcasts/${id}/retry-failed`, { method: "POST" });
    await load();
  });

  const discard = () => run("delete", async () => {
    if (!confirm("Delete this draft?")) return;
    await api(`/broadcasts/${id}`, { method: "DELETE" });
    nav("/broadcasts");
  });

  if (!ready || (id !== "new" && !b)) return <><ErrorBanner message={error} /><p className="text-sm text-slate-500">{error ? "" : "Loading…"}</p></>;

  // ---------- Draft editor ----------
  if (isDraft) {
    return (
      <>
        <PageHeader title={id === "new" ? "New broadcast" : "Edit draft"}>
          <Link to="/broadcasts" className="btn">← Back</Link>
        </PageHeader>
        <ErrorBanner message={error} onClose={() => setError("")} />
        {info && <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{info}</div>}

        <div className="grid gap-5 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div><label className="label">Subject</label><input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. 3 mistakes new drinks brands make" /></div>
            <div>
              <label className="label">Email</label>
              <RichEditor initialHtml={html} onChange={setHtml} />
              <p className="mt-1 text-xs text-slate-500">Use <code>{"{{first_name}}"}</code> to greet people by name (falls back to "there"). A footer with an unsubscribe link is added automatically.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card space-y-3">
              <h2 className="font-semibold">Who gets it</h2>
              <div>
                <label className="label">Tag</label>
                <select className="input" value={filter.tag_id ?? ""} onChange={(e) => setF("tag_id", e.target.value)}>
                  <option value="">Any tag</option>{tags.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Source</label>
                <select className="input" value={filter.source_id ?? ""} onChange={(e) => setF("source_id", e.target.value)}>
                  <option value="">Any source</option>{sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Stage</label>
                <select className="input" value={filter.stage ?? ""} onChange={(e) => setF("stage", e.target.value)}>
                  <option value="">Any stage</option>{STAGES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="rounded-lg bg-brand-50 p-3 text-center">
                <div className="text-3xl font-bold text-brand-700">{count ?? "…"}</div>
                <div className="text-xs text-slate-600">people will receive this</div>
              </div>
              <p className="text-xs text-slate-500">Only people who are subscribed and gave marketing consent are included.</p>
            </div>

            <div className="card space-y-2">
              <h2 className="font-semibold">Send a test first</h2>
              <input className="input" type="email" placeholder="Your email address" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
              <button className="btn w-full" disabled={!!busy || !testTo || !subject} onClick={sendTest}>{busy === "test" ? "Sending…" : "Send test to me"}</button>
            </div>

            <div className="flex flex-col gap-2">
              <button className="btn btn-primary" disabled={!!busy || !count} onClick={sendNow}>{busy === "send" ? "Starting…" : `Send now to ${count ?? "…"} people`}</button>
              <button className="btn" disabled={!!busy} onClick={save}>{busy === "save" ? "Saving…" : "Save draft"}</button>
              {id !== "new" && <button className="btn btn-danger" disabled={!!busy} onClick={discard}>Delete draft</button>}
            </div>
          </div>
        </div>
      </>
    );
  }

  // ---------- Sent / sending: progress + per-recipient list ----------
  const p = progress!;
  const pct = p.total ? Math.round(((p.sent + p.failed + p.skipped) / p.total) * 100) : 0;
  const statusStyle: Record<string, string> = { sent: "text-green-700", failed: "text-red-600", pending: "text-slate-500", sending: "text-amber-600", skipped: "text-slate-400" };

  return (
    <>
      <PageHeader title={b!.subject || "(no subject)"} subtitle={`${b!.audience} · ${b!.sent_at ? "finished " + fmtDateTime(b!.sent_at) : "started " + fmtDateTime(b!.created_at)}`}>
        <Link to="/broadcasts" className="btn">← Back</Link>
      </PageHeader>
      <ErrorBanner message={error} onClose={() => setError("")} />

      <div className="card mb-5 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold capitalize">{p.status}{p.status === "sending" && !p.waiting_for_cap && !p.error ? "…" : ""}</span>
          <span className="text-slate-500">{pct}%</span>
        </div>
        <div className="h-3 rounded-full bg-slate-100"><div className="h-3 rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div>
        <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
          {[["Total", p.total, ""], ["Sent", p.sent, "text-green-700"], ["Pending", p.pending, "text-slate-600"], ["Failed", p.failed, "text-red-600"], ["Skipped", p.skipped, "text-slate-500"]].map(([l, v, c]) => (
            <div key={l as string} className="rounded-lg bg-slate-50 p-2"><div className={"text-xl font-bold " + c}>{v}</div><div className="text-xs text-slate-500">{l}</div></div>
          ))}
        </div>
        {p.status === "sending" && p.waiting_for_cap && (
          <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">Daily limit reached ({p.sent_last_24h} sent in the last 24 hours, cap {p.daily_cap}). The rest will go out automatically as the limit frees up — you can close this page.</p>
        )}
        {p.error && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">{p.error}</p>}
        <div className="flex flex-wrap gap-2">
          {p.status === "sending" && <button className="btn btn-danger" disabled={!!busy} onClick={cancel}>Stop sending</button>}
          {p.failed > 0 && <button className="btn" disabled={!!busy} onClick={retry}>Retry {p.failed} failed</button>}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Recipients</h2>
            <select className="input w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All</option>{["sent", "pending", "failed", "skipped"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="max-h-[460px] overflow-y-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-white"><tr><th className="th">Person</th><th className="th">Status</th><th className="th">When</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {b!.recipients.map((r) => (
                  <tr key={r.lead_id}>
                    <td className="td">{r.lead?.name || "—"}<div className="text-xs text-slate-500">{r.lead?.email}</div></td>
                    <td className={"td font-medium capitalize " + statusStyle[r.status]}>{r.status}{r.error && <div className="text-xs font-normal normal-case text-slate-500">{r.error}</div>}</td>
                    <td className="td whitespace-nowrap text-xs text-slate-500">{fmtDateTime(r.sent_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {b!.recipients.length === 0 && <p className="p-4 text-center text-sm text-slate-400">Nobody here.</p>}
          </div>
          <p className="mt-2 text-xs text-slate-400">Showing up to 500 people.</p>
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">What was sent</h2>
          <iframe title="Email preview" sandbox="" srcDoc={b!.body_html} className="h-80 w-full rounded border border-slate-200" />
        </section>
      </div>
    </>
  );
}
