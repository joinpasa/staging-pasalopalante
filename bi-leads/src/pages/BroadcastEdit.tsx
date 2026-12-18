// One page for a broadcast: draft editor while it's a draft, progress + per-recipient status afterwards.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import { fmtDateTime } from "../lib/format";
import { EMPTY_TEMPLATE, STAGES, type AudienceFilter, type ImageTemplate, type Progress, type Recipient } from "../types";
import { ErrorBanner, PageHeader } from "../components/ui";
import RichEditor from "../components/RichEditor";
import ImagePicker, { type Picked } from "../components/ImagePicker";

type Broadcast = {
  id: string; subject: string; body_html: string; audience_filter: AudienceFilter; status: Progress["status"];
  audience: string; progress: Progress; recipients: Recipient[]; created_at: string; sent_at: string | null;
  mode: Mode; template: Partial<ImageTemplate>; utm_campaign: string;
  send_mode: "now" | "schedule"; schedule_local: string; timezone: string; scheduled_at: string | null; schedule_error: string;
  drip_enabled: boolean; drip_batch_size: number; drip_interval_minutes: number; drip_limit: number;
  stats: { unsubscribed: number; unique_clickers: number; total_clicks: number; links: { url: string; clicks: number; unique_clickers: number }[] };
};
type Mode = "visual" | "html" | "template";
type Preview = { html: string; size_kb: number; warnings: string[] };

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** True if switching from raw HTML to the visual editor would throw away layout or styling. */
const wouldLoseFormatting = (h: string) => /<(table|style|html|head|body|center|font)\b|\sstyle\s*=|\sclass\s*=/i.test(h);
const bodyOf = (h: string) => /<body[^>]*>([\s\S]*)<\/body\s*>/i.exec(h)?.[1] ?? h.replace(/<(!doctype|html|head)[\s\S]*?(<\/head>|>)/i, "");
const imgHtml = (p: Picked) => {
  const img = `<img src="${esc(p.image.url)}" alt="${esc(p.alt)}" style="max-width:100%;height:auto;border:0;display:block;margin:0 auto;">`;
  return p.link ? `<a href="${esc(p.link)}">${img}</a>` : img;
};

const TEST_KEY = "bi_leads_test_email";

const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
const ALL_TZ: string[] = (() => {
  const all: string[] = (Intl as any).supportedValuesOf?.("timeZone") ?? [];
  const first = ["Europe/London", "Asia/Dubai", browserTz];
  return [...new Set([...first, ...all])];
})();
const UNITS = [["minutes", 1], ["hours", 60], ["days", 1440]] as const;
const splitInterval = (m: number): { n: number; unit: number } => {
  for (const u of [1440, 60, 1]) if (m % u === 0) return { n: m / u, unit: u };
  return { n: m, unit: 1 };
};
const fmtWhen = (iso?: string | null, tz?: string) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: tz || undefined, timeZoneName: "short" });
  } catch { return fmtDateTime(iso); }
};

export default function BroadcastEdit() {
  const { id = "new" } = useParams();
  const nav = useNavigate();
  const { tags, sources } = useMeta();

  const [b, setB] = useState<Broadcast | null>(null);
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [mode, setMode] = useState<Mode>("visual");
  const [tpl, setTpl] = useState<ImageTemplate>(EMPTY_TEMPLATE);
  const [utm, setUtm] = useState("");
  // When to send
  const [sendMode, setSendMode] = useState<"now" | "schedule">("now");
  const [schedDate, setSchedDate] = useState("");
  const [schedTime, setSchedTime] = useState("09:00");
  const [tz, setTz] = useState(browserTz);
  const [drip, setDrip] = useState(false);
  const [batchSize, setBatchSize] = useState(100);
  const [everyN, setEveryN] = useState(1);
  const [everyUnit, setEveryUnit] = useState(1440);
  const [dripLimit, setDripLimit] = useState(0);
  const [editorKey, setEditorKey] = useState(0);
  const [picker, setPicker] = useState<"visual" | "html" | "template" | null>(null);
  const [device, setDevice] = useState<375 | 600>(600);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [previewErr, setPreviewErr] = useState("");
  const insertRef = useRef<((h: string) => void) | null>(null);
  const htmlArea = useRef<HTMLTextAreaElement>(null);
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
      setMode(data.mode ?? "visual");
      setUtm(data.utm_campaign ?? "");
      setSendMode(data.send_mode ?? "now");
      if (data.schedule_local) { setSchedDate(data.schedule_local.slice(0, 10)); setSchedTime(data.schedule_local.slice(11, 16)); }
      if (data.timezone) setTz(data.timezone);
      setDrip(!!data.drip_enabled);
      setBatchSize(data.drip_batch_size ?? 100);
      { const iv = splitInterval(data.drip_interval_minutes ?? 1440); setEveryN(iv.n); setEveryUnit(iv.unit); }
      setDripLimit(data.drip_limit ?? 0);
      if (data.mode === "template") setTpl({ ...EMPTY_TEMPLATE, ...data.template });
      else setHtml(data.body_html);
      setEditorKey((k) => k + 1);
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
          if (p.waiting_for_batch) { await new Promise((r) => setTimeout(r, 20000)); continue; } // drip: wait for the next batch
        } catch (e) {
          setError(errorText(e));
          return;
        }
        await new Promise((r) => setTimeout(r, 400));
      }
    })();
    return () => { stop = true; };
  }, [b?.id, b?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live preview: the server builds it with the same code as the real send.
  const previewBody = { subject, mode, body_html: html, template: tpl, utm_campaign: utm };
  const previewKey = JSON.stringify(previewBody);
  useEffect(() => {
    if (!isDraft || !ready) return;
    const t = setTimeout(() => {
      api<Preview>("/broadcasts/preview", { method: "POST", body: previewBody })
        .then((r) => { setPreview(r); setPreviewErr(""); })
        .catch((e) => setPreviewErr(errorText(e)));
    }, 500);
    return () => clearTimeout(t);
  }, [previewKey, isDraft, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  function switchMode(next: Mode) {
    if (next === mode) return;
    if (mode === "html" && next === "visual") {
      if (wouldLoseFormatting(html) && !confirm("Switching to the Visual editor can strip layout and styling from your HTML (tables, styles, classes). Your HTML code will be changed. Switch anyway?")) return;
      setHtml(bodyOf(html));
      setEditorKey((k) => k + 1);
    }
    if (next === "html" && mode === "visual") setEditorKey((k) => k + 1);
    setMode(next);
  }

  function onPicked(p: Picked) {
    const where = picker;
    setPicker(null);
    if (where === "template") { setTpl((t) => ({ ...t, image_url: p.image.url, alt: t.alt || p.alt })); return; }
    if (where === "visual") { insertRef.current?.(imgHtml(p)); return; }
    // HTML tab: put the <img> tag where the cursor is
    const ta = htmlArea.current;
    const at = ta ? ta.selectionStart : html.length;
    setHtml(html.slice(0, at) + imgHtml(p) + html.slice(ta ? ta.selectionEnd : at));
  }

  const setF = (k: keyof AudienceFilter, v: string) => setFilter((f) => ({ ...f, [k]: v || undefined }));

  /** Saves the draft (creating it the first time). Returns its id. */
  async function saveDraft(goToIt = true): Promise<string> {
    const body = {
      send_mode: sendMode, schedule_local: schedDate ? `${schedDate}T${schedTime || "09:00"}` : "", timezone: tz,
      drip_enabled: drip, drip_batch_size: batchSize, drip_interval_minutes: Math.max(1, everyN) * everyUnit, drip_limit: dripLimit,
      subject, mode, body_html: mode === "template" ? "" : html, template: mode === "template" ? tpl : {}, utm_campaign: utm, audience_filter: filter };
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
    await api("/broadcasts/test", { method: "POST", body: { to: testTo, subject, mode, body_html: html, template: tpl, utm_campaign: utm } });
    setInfo(`Test sent to ${testTo}. Check your inbox (and spam).`);
  });

  const dripEvery = Math.max(1, everyN) * everyUnit;
  const people = count == null ? null : dripLimit > 0 ? Math.min(count, dripLimit) : count;
  const batches = people == null ? null : Math.ceil(people / Math.max(1, batchSize));
  const everyText = `${everyN} ${UNITS.find((u) => u[1] === everyUnit)![0].replace(/s$/, everyN === 1 ? "" : "s")}`;
  const spanMin = batches ? (batches - 1) * dripEvery : 0;
  const spanText = spanMin >= 1440 ? `${Math.round(spanMin / 1440)} day${Math.round(spanMin / 1440) === 1 ? "" : "s"}` : spanMin >= 60 ? `${Math.round(spanMin / 60)} hours` : `${spanMin} minutes`;
  const summary = !drip
    ? (sendMode === "now" ? `Everyone gets it right away (up to the daily cap, the rest follows automatically).` : "Everyone gets it at the scheduled time.")
    : `${people ?? "…"} people → ${batches ?? "…"} batch${batches === 1 ? "" : "es"} of ${batchSize}, one every ${everyText}${batches && batches > 1 ? `. All sent about ${spanText} after the first batch.` : "."}`;
  const buttonLabel = busy === "send" ? "Starting…" : busy === "schedule" ? "Scheduling…"
    : sendMode === "now" ? (drip ? `Start drip now (${people ?? "…"} people)` : `Send now to ${count ?? "…"} people`)
    : (drip ? "Schedule drip" : "Schedule send");

  const schedule = () => run("schedule", async () => {
    if (!subject.trim()) throw new Error("Add a subject first.");
    if (!schedDate || !schedTime) throw new Error("Pick a date and time.");
    if (!confirm(`Schedule "${subject}" to start ${schedDate} ${schedTime} (${tz})${drip ? ` as a drip: ${batchSize} every ${everyText}` : ""}?\nThe audience is locked in when it starts, so anyone who unsubscribes before then is left out.`)) return;
    const bid = await saveDraft(false);
    await api(`/broadcasts/${bid}/schedule`, { method: "POST" });
    if (id === "new") nav(`/broadcasts/${bid}`, { replace: true }); else await load();
  });

  const unschedule = () => run("unschedule", async () => {
    await api(`/broadcasts/${id}/unschedule`, { method: "POST" });
    await load();
  });

  const go = () => (sendMode === "schedule" ? schedule() : sendNow());

  const sendNow = () => run("send", async () => {
    if (!subject.trim()) throw new Error("Add a subject first.");
    if (!confirm(drip ? `Start dripping "${subject}" now: ${batchSize} people every ${everyText}, ${people ?? "?"} people in total?` : `Send "${subject}" to ${count ?? "?"} people now? This can't be undone.`)) return;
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
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="label !mb-0">Email</label>
                <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
                  {([["visual", "Visual"], ["html", "HTML code"], ["template", "Designer image email"]] as const).map(([m, label]) => (
                    <button key={m} type="button" onClick={() => switchMode(m)}
                      className={"rounded-md px-3 py-1 font-medium " + (mode === m ? "bg-white shadow text-brand-700" : "text-slate-600 hover:text-slate-900")}>{label}</button>
                  ))}
                </div>
              </div>

              {mode === "visual" && (
                <RichEditor key={editorKey} initialHtml={html} onChange={setHtml} onImageClick={() => setPicker("visual")} insertRef={insertRef} />
              )}

              {mode === "html" && (
                <div>
                  <div className="mb-1 flex justify-end"><button type="button" className="btn btn-sm" onClick={() => { const t = htmlArea.current; if (t) { /* keep cursor */ } setPicker("html"); }}>🖼 Upload image</button></div>
                  <textarea ref={htmlArea} key={editorKey} className="input h-96 font-mono text-xs" spellCheck={false} value={html} onChange={(e) => setHtml(e.target.value)}
                    placeholder={"Paste your full HTML email here…"} />
                  <p className="mt-1 text-xs text-slate-500">Tables and inline CSS are kept. Scripts, iframes, forms, objects and event handlers (onclick…) are removed automatically. The footer and unsubscribe link are added if missing.</p>
                </div>
              )}

              {mode === "template" && (
                <div className="card space-y-3">
                  <div>
                    <label className="label">Image (shown centred, up to 600px wide)</label>
                    {tpl.image_url ? (
                      <div className="flex items-center gap-3"><img src={tpl.image_url} alt="" className="h-20 rounded border border-slate-200" />
                        <button type="button" className="btn btn-sm" onClick={() => setPicker("template")}>Change image</button></div>
                    ) : <button type="button" className="btn" onClick={() => setPicker("template")}>🖼 Upload image</button>}
                    <p className="mt-1 text-xs text-slate-500">Tip: make the image 1200px wide. It's shown at 600px so it stays sharp on phones.</p>
                  </div>
                  <div><label className="label">Click-through link</label><input className="input" value={tpl.link} onChange={(e) => setTpl({ ...tpl, link: e.target.value })} placeholder="https://www.brandinginnovations.co.uk/…" /></div>
                  <div><label className="label">Alt text (describe the image)</label><input className="input" value={tpl.alt} onChange={(e) => setTpl({ ...tpl, alt: e.target.value })} /></div>
                  <div><label className="label">Text above the image (optional)</label><textarea className="input" rows={2} value={tpl.text_above} onChange={(e) => setTpl({ ...tpl, text_above: e.target.value })} placeholder="Hi {{first_name}}," /></div>
                  <div><label className="label">Text below the image (optional)</label><textarea className="input" rows={2} value={tpl.text_below} onChange={(e) => setTpl({ ...tpl, text_below: e.target.value })} /></div>
                </div>
              )}
              <p className="mt-1 text-xs text-slate-500">Use <code>{"{{first_name}}"}</code> to greet people by name (falls back to "there"). A footer with an unsubscribe link is added automatically.</p>
            </div>

            <div>
              <label className="label">Campaign name for link tracking (UTM)</label>
              <input className="input" value={utm} onChange={(e) => setUtm(e.target.value)} placeholder="Leave blank to use the subject, e.g. spring-offer" />
              <p className="mt-1 text-xs text-slate-500">Added as <code>utm_campaign</code> to links to brandinginnovations.co.uk and .ae only (plus utm_source=newsletter, utm_medium=email).</p>
            </div>

            <div className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Preview (exactly what gets sent)</h2>
                <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
                  {([[600, "Desktop"], [375, "Mobile"]] as const).map(([w, label]) => (
                    <button key={w} type="button" onClick={() => setDevice(w)} className={"rounded-md px-3 py-1 font-medium " + (device === w ? "bg-white shadow text-brand-700" : "text-slate-600")}>{label}</button>
                  ))}
                </div>
              </div>
              {previewErr && <p className="text-sm text-red-700">{previewErr}</p>}
              {preview && (
                <>
                  <div className="flex flex-wrap gap-x-4 text-xs text-slate-500"><span>Size: {preview.size_kb} KB</span><span>Showing at {device}px</span></div>
                  {preview.warnings.map((w) => <p key={w} className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">⚠ {w}</p>)}
                  <div className="overflow-x-auto rounded-lg bg-slate-100 p-3">
                    <iframe title="Email preview" sandbox="" srcDoc={preview.html} style={{ width: device }} className="mx-auto block h-[520px] max-w-full border border-slate-200 bg-white" />
                  </div>
                </>
              )}
              {!preview && !previewErr && <p className="text-sm text-slate-400">Preview loading…</p>}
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

            <div className="card space-y-3">
              <h2 className="font-semibold">When to send</h2>
              {b?.schedule_error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-800">The scheduled send didn't start: {b.schedule_error}</p>}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm">
                {([["now", "Send now"], ["schedule", "Schedule"]] as const).map(([m, label]) => (
                  <button key={m} type="button" onClick={() => setSendMode(m)} className={"rounded-md px-3 py-1.5 font-medium " + (sendMode === m ? "bg-white shadow text-brand-700" : "text-slate-600")}>{label}</button>
                ))}
              </div>
              {sendMode === "schedule" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div><label className="label">Date</label><input className="input" type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} /></div>
                    <div><label className="label">Time</label><input className="input" type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)} /></div>
                  </div>
                  <div><label className="label">Timezone</label>
                    <select className="input" value={tz} onChange={(e) => setTz(e.target.value)}>{ALL_TZ.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}</select></div>
                  <p className="text-xs text-slate-500">Starts within 5 minutes of this time.</p>
                </div>
              )}
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={drip} onChange={(e) => setDrip(e.target.checked)} /> Drip it out (send in batches)</label>
              {drip && (
                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  <div><label className="label">Emails per batch</label><input className="input" type="number" min={1} max={2000} value={batchSize} onChange={(e) => setBatchSize(Math.max(1, Number(e.target.value)))} /></div>
                  <div><label className="label">Send a batch every</label>
                    <div className="flex gap-2"><input className="input" type="number" min={1} value={everyN} onChange={(e) => setEveryN(Math.max(1, Number(e.target.value)))} />
                      <select className="input" value={everyUnit} onChange={(e) => setEveryUnit(Number(e.target.value))}>{UNITS.map(([l, v]) => <option key={l} value={v}>{l}</option>)}</select></div>
                    {everyUnit === 1 && everyN < 5 && <p className="mt-1 text-xs text-amber-700">The shortest gap is 5 minutes.</p>}
                  </div>
                  <div><label className="label">Stop after (total emails, optional)</label><input className="input" type="number" min={0} value={dripLimit || ""} placeholder="Everyone" onChange={(e) => setDripLimit(Math.max(0, Number(e.target.value)))} />
                    <p className="mt-1 text-xs text-slate-500">Leave empty to include everyone in the audience.</p></div>
                </div>
              )}
              <p className="rounded-lg bg-brand-50 p-2 text-sm text-slate-700">{summary}</p>
              {drip && batchSize > (progress?.daily_cap ?? 400) && <p className="text-xs text-amber-700">Your daily cap is lower than the batch size, so each batch is trimmed to the cap (change it in Settings).</p>}
            </div>

            <div className="card space-y-2">
              <h2 className="font-semibold">Send a test first</h2>
              <input className="input" type="email" placeholder="Your email address" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
              <button className="btn w-full" disabled={!!busy || !testTo || !subject} onClick={sendTest}>{busy === "test" ? "Sending…" : "Send test to me"}</button>
            </div>

            <div className="flex flex-col gap-2">
              <button className="btn btn-primary" disabled={!!busy || !count} onClick={go}>{buttonLabel}</button>
              <button className="btn" disabled={!!busy} onClick={save}>{busy === "save" ? "Saving…" : "Save draft"}</button>
              {id !== "new" && <button className="btn btn-danger" disabled={!!busy} onClick={discard}>Delete draft</button>}
            </div>
          </div>
        </div>
        {picker && <ImagePicker purpose={picker === "template" ? "pick" : "insert"} onPick={onPicked} onClose={() => setPicker(null)} />}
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

      {p.status === "scheduled" && (
        <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 border-brand-200 bg-brand-50">
          <div>
            <div className="font-semibold">Scheduled</div>
            <div className="text-sm text-slate-700">Starts {fmtWhen(p.scheduled_at, p.timezone)}{p.drip?.enabled ? ` · drip: ${p.drip.batch_size} every ${p.drip.interval_minutes >= 1440 && p.drip.interval_minutes % 1440 === 0 ? p.drip.interval_minutes / 1440 + " day(s)" : p.drip.interval_minutes % 60 === 0 ? p.drip.interval_minutes / 60 + " hour(s)" : p.drip.interval_minutes + " min"}${p.drip.limit ? `, max ${p.drip.limit} people` : ""}` : ""}</div>
            <div className="text-xs text-slate-500">The audience is locked in when it starts, so anyone who unsubscribes before then is left out.</div>
          </div>
          <button className="btn" disabled={!!busy} onClick={unschedule}>Cancel schedule (back to draft)</button>
        </div>
      )}
      {p.status === "sending" && p.drip?.enabled && (
        <div className="card mb-5 text-sm">
          <b>Drip:</b> {p.drip.batch_size} emails every {p.drip.interval_minutes >= 1440 && p.drip.interval_minutes % 1440 === 0 ? p.drip.interval_minutes / 1440 + " day(s)" : p.drip.interval_minutes % 60 === 0 ? p.drip.interval_minutes / 60 + " hour(s)" : p.drip.interval_minutes + " min"}.{" "}
          {p.waiting_for_batch ? <>Next batch: <b>{fmtWhen(p.next_batch_at, browserTz)}</b>. You can close this page; it carries on by itself.</> : "Sending a batch now…"}
        </div>
      )}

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

      <div className="card mb-5 space-y-3">
        <h2 className="font-semibold">Results</h2>
        <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
          {[["Sent", p.sent], ["Failed", p.failed], ["Unsubscribed", b!.stats.unsubscribed], ["Unique clickers", b!.stats.unique_clickers], ["Total clicks", b!.stats.total_clicks]].map(([l, v]) => (
            <div key={l as string} className="rounded-lg bg-slate-50 p-2"><div className="text-xl font-bold">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
          ))}
        </div>
        {b!.stats.links.length > 0 ? (
          <table className="w-full"><thead><tr><th className="th">Link</th><th className="th text-right">Clicks</th><th className="th text-right">People</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{b!.stats.links.map((l) => (
              <tr key={l.url}><td className="td break-all text-xs">{l.url}</td><td className="td text-right font-semibold">{l.clicks}</td><td className="td text-right">{l.unique_clickers}</td></tr>
            ))}</tbody></table>
        ) : <p className="text-sm text-slate-400">No clicks yet. Clicks from security scanners and bots are not counted.</p>}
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
