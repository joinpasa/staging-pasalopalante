import { useEffect, useState } from "react";
import { supabase } from "@shared/integrations/supabase/client";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { CountUp } from "@/components/home/motion";
import { usePledgeTotal } from "@/components/home/data";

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

function compactNumber(n: number, locale: string) {
  try {
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  } catch {
    return n.toLocaleString();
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
 *
 * Dec 2026 redesign: light, navy numbers that count up when they come into view, square-ish chips.
 */
export default function PledgeCounter({ className = "", refreshKey = 0 }: Props) {
  const { lang, t } = useLanguage();
  // 10 Dec 2026: the total is the same live read the homepage's hero and counter use (one query, shared), so every
  // count on the page lands on the same number; a new pledge (refreshKey) reads it again
  const { data: total, refetch } = usePledgeTotal();
  const acts = total ?? null;
  const [big, setBig] = useState<BigPledge[]>([]);
  const [bigTotal, setBigTotal] = useState(0);

  useEffect(() => {
    if (refreshKey) refetch();
  }, [refreshKey, refetch]);

  useEffect(() => {
    (async () => {
      const [{ data: bigRows }] = await Promise.all([
        supabase
          .from("commitments")
          .select("org_name, pledge_count")
          .eq("status", "published")
          .eq("type", "organization")
          .gte("pledge_count", BIG_PLEDGE_MIN)
          .order("pledge_count", { ascending: false })
          .order("org_name"),
      ]);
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
      <div className="pledge-counter-stats flex flex-wrap items-end gap-x-8 gap-y-4">
        <div>
          <div className="whitespace-nowrap text-3xl font-extrabold leading-none tracking-tight text-pkf-navy sm:text-4xl">
            <CountUp value={acts} locale={locale} placeholder="—" />
          </div>
          <div className="mt-1.5 text-sm font-semibold text-pkf-navy">{t.commit.statActs}</div>
        </div>
        <div className="hidden h-12 w-px bg-pkf-hair sm:block" />
        <div>
          <div className="whitespace-nowrap text-3xl font-extrabold leading-none tracking-tight text-pkf-magenta sm:text-4xl">{t.commit.statGoalValue}</div>
          <div className="mt-1.5 text-sm font-semibold text-pkf-navy">{t.commit.statGoal}</div>
        </div>
      </div>
      {big.length > 0 && (
        <div className="mt-5 text-start">
          <div className="mb-2 text-sm font-bold text-pkf-navy">{t.commit.bigPledges}</div>
          <ul className="flex flex-wrap gap-2">
            {big.map((p) => (
              <li
                key={p.name}
                className="pledge-chip inline-flex items-center gap-1.5 rounded-[4px] bg-pkf-sky-wash px-3 py-1.5 text-sm text-pkf-navy"
              >
                <span className="font-semibold">{p.name}</span>
                <span className="font-extrabold text-pkf-magenta">{compactNumber(p.count, locale)}</span>
              </li>
            ))}
            {bigTotal > big.length && (
              <li className="inline-flex items-center px-1 py-1 text-sm font-medium text-pkf-navy">{t.commit.bigPledgesMore}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
