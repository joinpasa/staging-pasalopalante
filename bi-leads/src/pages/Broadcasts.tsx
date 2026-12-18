import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorText } from "../lib/api";
import { fmtDate } from "../lib/format";
import type { BroadcastRow } from "../types";
import { Empty, ErrorBanner, PageHeader } from "../components/ui";

const STATUS_STYLE: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  scheduled: "bg-blue-50 text-blue-700",
  sending: "bg-amber-50 text-amber-700",
  sent: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

export default function Broadcasts() {
  const [rows, setRows] = useState<BroadcastRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<BroadcastRow[]>("/broadcasts").then(setRows).catch((e) => setError(errorText(e)));
  }, []);

  const badge = (s: string) => <span className={"rounded-full px-2 py-0.5 text-xs font-semibold capitalize " + STATUS_STYLE[s]}>{s}</span>;

  return (
    <>
      <PageHeader title="Broadcasts" subtitle="Newsletters sent one-by-one to your leads.">
        <Link to="/broadcasts/new" className="btn btn-primary">+ New broadcast</Link>
      </PageHeader>
      <ErrorBanner message={error} />
      {rows && rows.length === 0 && <Empty>No broadcasts yet. Create your first one.</Empty>}
      {rows && rows.length > 0 && (
        <>
          <div className="card hidden overflow-x-auto p-0 md:block">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>{["Date", "Subject", "Audience", "Status", "Sent", "Failed"].map((h) => <th key={h} className="th">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="td whitespace-nowrap text-slate-600">{fmtDate(b.sent_at || b.created_at)}</td>
                    <td className="td font-medium"><Link to={`/broadcasts/${b.id}`} className="hover:text-brand-700">{b.subject || "(no subject)"}</Link></td>
                    <td className="td text-slate-600">{b.audience}</td>
                    <td className="td">{badge(b.status)}</td>
                    <td className="td">{b.status === "draft" || b.status === "scheduled" ? "—" : `${b.sent} / ${b.total}`}</td>
                    <td className={"td " + (b.failed ? "font-semibold text-red-600" : "text-slate-400")}>{b.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2 md:hidden">
            {rows.map((b) => (
              <Link key={b.id} to={`/broadcasts/${b.id}`} className="card block">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{b.subject || "(no subject)"}</span>{badge(b.status)}</div>
                <div className="mt-1 text-xs text-slate-500">{fmtDate(b.sent_at || b.created_at)} · {b.audience}</div>
                {b.status !== "draft" && b.status !== "scheduled" && <div className="mt-1 text-sm">{b.sent} / {b.total} sent{b.failed > 0 && <span className="text-red-600"> · {b.failed} failed</span>}</div>}
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
