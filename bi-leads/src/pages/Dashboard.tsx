import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorText } from "../lib/api";
import { fmtDate, fmtDateTime, todayLocal } from "../lib/format";
import { Empty, ErrorBanner, PageHeader } from "../components/ui";

type Dash = {
  cards: { new_this_week: number; total: number; won: number; dropped: number; clicks_this_week: number };
  recent_clickers: { lead_id: string; name: string; email: string; url: string; clicked_at: string; broadcast: string }[];
  by_source: { id: string; name: string; count: number }[];
  follow_ups: { id: string; name: string; email: string; next_follow_up: string }[];
  broadcasts: { id: string; subject: string; status: string; sent_at: string | null; created_at: string; sent: number; failed: number; total: number }[];
};

export default function Dashboard() {
  const [d, setD] = useState<Dash | null>(null);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const today = todayLocal();

  useEffect(() => {
    api<Dash>(`/dashboard?today=${today}`).then(setD).catch((e) => setError(errorText(e)));
  }, [today]);

  const max = Math.max(1, ...(d?.by_source.map((s) => s.count) ?? [1]));
  const cards = d && [
    { label: "New this week", value: d.cards.new_this_week, to: "/leads" },
    { label: "Total leads", value: d.cards.total, to: "/leads" },
    { label: "Won", value: d.cards.won, to: "/leads?stage=Won" },
    { label: "Dropped", value: d.cards.dropped, to: "/leads?stage=Dropped" },
    { label: "Clicks this week", value: d.cards.clicks_this_week, to: "/broadcasts" },
  ];

  return (
    <>
      <PageHeader title="Dashboard" />
      <ErrorBanner message={error} />
      {!d ? (
        !error && <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {cards!.map((c) => (
              <Link key={c.label} to={c.to} className="card hover:border-brand-500">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{c.label}</div>
                <div className="mt-1 text-3xl font-bold text-slate-900">{c.value}</div>
              </Link>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card">
              <h2 className="mb-3 font-semibold">Leads by source</h2>
              {d.by_source.length === 0 ? <p className="text-sm text-slate-400">No leads yet.</p> : (
                <ul className="space-y-2.5">
                  {d.by_source.map((s) => (
                    <li key={s.id} className="text-sm">
                      <div className="mb-1 flex justify-between"><span>{s.name}</span><b>{s.count}</b></div>
                      <div className="h-2.5 rounded-full bg-slate-100">
                        <div className="h-2.5 rounded-full bg-brand-500" style={{ width: `${(s.count / max) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card">
              <h2 className="mb-3 font-semibold">Follow-ups due today or overdue</h2>
              {d.follow_ups.length === 0 ? <p className="text-sm text-slate-400">Nothing due. 🎉</p> : (
                <ul className="divide-y divide-slate-100">
                  {d.follow_ups.map((l) => (
                    <li key={l.id}>
                      <button onClick={() => nav(`/leads?open=${l.id}`)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-brand-700">
                        <span className="min-w-0"><span className="block truncate font-medium">{l.name || l.email}</span><span className="block truncate text-xs text-slate-500">{l.name && l.email}</span></span>
                        <span className={"whitespace-nowrap text-xs font-semibold " + (l.next_follow_up < today ? "text-red-600" : "text-amber-600")}>
                          {l.next_follow_up < today ? "Overdue · " : "Today · "}{fmtDate(l.next_follow_up)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="card">
            <h2 className="mb-3 font-semibold">Recent clickers</h2>
            {d.recent_clickers.length === 0 ? <p className="text-sm text-slate-400">Nobody has clicked a link yet.</p> : (
              <ul className="divide-y divide-slate-100">
                {d.recent_clickers.map((c) => (
                  <li key={c.lead_id}>
                    <button onClick={() => nav(`/leads?open=${c.lead_id}`)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-brand-700">
                      <span className="min-w-0"><span className="block truncate font-medium">{c.name || c.email}</span><span className="block truncate text-xs text-slate-500">{c.broadcast || "A broadcast"}</span></span>
                      <span className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(c.clicked_at)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Last 5 broadcasts</h2><Link to="/broadcasts" className="text-sm text-brand-600">See all</Link></div>
            {d.broadcasts.length === 0 ? <Empty>No broadcasts yet.</Empty> : (
              <ul className="divide-y divide-slate-100">
                {d.broadcasts.map((b) => (
                  <li key={b.id}>
                    <Link to={`/broadcasts/${b.id}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-brand-700">
                      <span className="min-w-0 truncate font-medium">{b.subject || "(no subject)"}</span>
                      <span className="whitespace-nowrap text-xs text-slate-500">{b.status === "draft" ? "Draft" : `${b.sent} sent${b.failed ? `, ${b.failed} failed` : ""}`} · {fmtDate(b.sent_at || b.created_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
