import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, downloadFile, errorText } from "../lib/api";
import { useMeta } from "../lib/meta";
import { fmtDate, todayLocal } from "../lib/format";
import { STAGES, type LeadRow } from "../types";
import { Empty, ErrorBanner, PageHeader, StageBadge, TagChip } from "../components/ui";
import LeadPanel from "../components/LeadPanel";
import ImportDialog from "../components/ImportDialog";

export default function Leads() {
  const { tags, sources } = useMeta();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState(params.get("stage") || "");
  const [sourceId, setSourceId] = useState("");
  const [tagId, setTagId] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ leads: LeadRow[]; total: number; size: number } | null>(null);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<string | null>(params.get("open"));
  const [importing, setImporting] = useState(false);

  const query = useCallback(
    () => new URLSearchParams({ search, stage, source_id: sourceId, tag_id: tagId }).toString(),
    [search, stage, sourceId, tagId],
  );

  const load = useCallback(async () => {
    try {
      setData(await api(`/leads?${query()}&page=${page}`));
      setError("");
    } catch (e) { setError(errorText(e)); }
  }, [query, page]);

  // Wait a moment after typing in the search box before asking the server.
  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, search]);

  // Go back to page 1 whenever a filter changes.
  useEffect(() => setPage(0), [search, stage, sourceId, tagId]);

  const closePanel = () => {
    setPanel(null);
    if (params.get("open")) setParams({}, { replace: true });
  };

  const today = todayLocal();
  const followUp = (r: LeadRow) =>
    r.next_follow_up ? (
      <span className={r.stage === "New" && r.next_follow_up <= today ? "font-semibold text-red-600" : ""}>{fmtDate(r.next_follow_up)}</span>
    ) : "—";
  const tagChips = (r: LeadRow) => (
    <div className="flex flex-wrap gap-1">
      {r.tag_ids.map((id) => tags.find((t) => t.id === id)).filter(Boolean).map((t) => <TagChip key={t!.id} tag={t!} />)}
    </div>
  );

  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  return (
    <>
      <PageHeader title="Leads" subtitle={data ? `${data.total} lead${data.total === 1 ? "" : "s"}` : ""}>
        <button className="btn" onClick={() => downloadFile(`/leads/export?${query()}`, "bi-leads.csv").catch((e) => setError(errorText(e)))}>Export CSV</button>
        <button className="btn" onClick={() => setImporting(true)}>Import CSV</button>
        <button className="btn btn-primary" onClick={() => setPanel("new")}>+ Add lead</button>
      </PageHeader>
      <ErrorBanner message={error} onClose={() => setError("")} />

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input sm:col-span-2 lg:col-span-1" placeholder="Search name, email, WhatsApp…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
          <option value="">All sources</option>
          {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input" value={tagId} onChange={(e) => setTagId(e.target.value)}>
          <option value="">All tags</option>
          {tags.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>

      {data && data.leads.length === 0 ? (
        <Empty>No leads match. Try clearing the filters, or add your first lead.</Empty>
      ) : (
        <>
          {/* Desktop: table */}
          <div className="card hidden overflow-x-auto p-0 md:block">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>{["Name", "Email", "Source", "Tags", "Stage", "Added", "Next follow-up"].map((h) => <th key={h} className="th">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.leads.map((r) => (
                  <tr key={r.id} onClick={() => setPanel(r.id)} className="cursor-pointer hover:bg-slate-50">
                    <td className="td font-medium">
                      {r.name || "—"}
                      {!r.subscribed && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">UNSUBSCRIBED</span>}
                    </td>
                    <td className="td text-slate-600">{r.email}</td>
                    <td className="td text-slate-600">{r.source?.name}</td>
                    <td className="td">{tagChips(r)}</td>
                    <td className="td"><StageBadge stage={r.stage} /></td>
                    <td className="td whitespace-nowrap text-slate-600">{fmtDate(r.created_at)}</td>
                    <td className="td whitespace-nowrap">{followUp(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <div className="space-y-2 md:hidden">
            {data?.leads.map((r) => (
              <button key={r.id} onClick={() => setPanel(r.id)} className="card block w-full text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.name || r.email}</span>
                  <StageBadge stage={r.stage} />
                </div>
                {r.name && <div className="text-sm text-slate-600">{r.email}</div>}
                <div className="mt-1 text-xs text-slate-500">{r.source?.name} · added {fmtDate(r.created_at)}{r.next_follow_up && <> · follow up {followUp(r)}</>}</div>
                <div className="mt-2">{tagChips(r)}</div>
              </button>
            ))}
          </div>

          {data && pages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3 text-sm">
              <button className="btn btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>← Previous</button>
              <span className="text-slate-500">Page {page + 1} of {pages}</span>
              <button className="btn btn-sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next →</button>
            </div>
          )}
        </>
      )}

      {panel && <LeadPanel leadId={panel} onClose={closePanel} onChanged={load} />}
      {importing && <ImportDialog onClose={() => setImporting(false)} onDone={load} />}
    </>
  );
}
