import { useEffect, useState } from "react";
import { supabase } from "@shared/integrations/supabase/client";
import { useLanguage } from "@shared/contexts/LanguageContext";

interface Props {
  className?: string;
  refreshKey?: number;
}

interface BigPledge {
  name: string;
  count: number;
}

// Organizations at or above this many acts count as a "big pledge".
const BIG_PLEDGE_MIN = 250_000;
const BIG_PLEDGES_SHOWN = 4;

function formatNumber(n: number, locale: string) {
  try {
    return new Intl.NumberFormat(locale).format(n);
  } catch {
    return n.toLocaleString();
  }
}

function compactNumber(n: number, locale: string) {
  try {
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  } catch {
    return formatNumber(n, locale);
  }
}

/** "Society for Human Resource Management (SHRM)" -> "SHRM": a short name that fits on one line. */
function shortName(name: string) {
  const abbr = name.match(/\(([A-Z0-9&.\- ]{2,12})\)\s*$/);
  return (abbr ? abbr[1] : name).trim();
}

/**
 * The pledge box's numbers. 3 Dec 2026 (team via Simone): drop "Acts logged" (and any
 * people-count), which read small next to the acts pledged, and keep only big numbers:
 * the acts pledged, the 1 billion goal, and the organizations that pledged big. Big
 * pledges are read live from published organization commitments, so new ones show up
 * on their own. Individuals are never named here.
 */
export default function PledgeCounter({ className = "", refreshKey = 0 }: Props) {
  const { lang, t } = useLanguage();
  const [acts, setActs] = useState<number | null>(null);
  const [big, setBig] = useState<BigPledge[]>([]);
  const [bigTotal, setBigTotal] = useState(0);

  useEffect(() => {
    (async () => {
      const [{ data: pledgeData }, { data: bigRows }] = await Promise.all([
        supabase.from("pledge_totals").select("total_pledged_acts").maybeSingle(),
        supabase
          .from("commitments")
          .select("org_name, pledge_count")
          .eq("status", "published")
          .eq("type", "organization")
          .gte("pledge_count", BIG_PLEDGE_MIN)
          .order("pledge_count", { ascending: false })
          .order("org_name"),
      ]);
      setActs(Number(pledgeData?.total_pledged_acts ?? 0));
      const rows = (bigRows ?? [])
        .filter((r) => r.org_name && r.pledge_count)
        .map((r) => ({ name: shortName(String(r.org_name)), count: Number(r.pledge_count) }));
      setBig(rows.slice(0, BIG_PLEDGES_SHOWN));
      setBigTotal(rows.length);
    })();
  }, [refreshKey]);

  const locale = lang === "es" ? "es-PR" : "en-US";

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-center pledge-counter-stats">
        <div>
          <div className="font-display text-2xl sm:text-3xl md:text-4xl text-primary whitespace-nowrap">
            {acts === null ? "—" : formatNumber(acts, locale)}
          </div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground mt-1">{t.commit.statActs}</div>
        </div>
        <div className="hidden sm:block h-10 w-px bg-border" />
        <div>
          <div className="font-display text-2xl sm:text-3xl md:text-4xl text-primary whitespace-nowrap">{t.commit.statGoalValue}</div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground mt-1">{t.commit.statGoal}</div>
        </div>
      </div>
      {big.length > 0 && (
        <div className="mt-5 text-start">
          <div className="text-sm font-semibold text-muted-foreground mb-2">{t.commit.bigPledges}</div>
          <ul className="flex flex-wrap gap-2">
            {big.map((p) => (
              <li
                key={p.name}
                className="pledge-chip inline-flex items-center gap-1.5 rounded-full border border-border text-foreground px-3 py-1 text-sm"
              >
                <span className="font-semibold">{p.name}</span>
                <span className="text-primary font-bold">{compactNumber(p.count, locale)}</span>
              </li>
            ))}
            {bigTotal > big.length && (
              <li className="inline-flex items-center px-1 py-1 text-sm text-muted-foreground">
                {t.commit.bigPledgesMore}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
