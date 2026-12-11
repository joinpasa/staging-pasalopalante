import { useEffect } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { CountUp } from "@/components/home/motion";
import { usePledgeTotal } from "@/components/home/data";

interface Props {
  className?: string;
  refreshKey?: number;
}

/**
 * The pledge box's numbers: the acts pledged by everyone and the 1 billion goal. No "acts logged" and no people-count
 * (3 Dec 2026), and no single pledge is named (11 Dec 2026).
 *
 * Dec 2026 redesign: light, navy numbers that count up when they come into view.
 */
export default function PledgeCounter({ className = "", refreshKey = 0 }: Props) {
  const { lang, t } = useLanguage();
  // 10 Dec 2026: the total is the same live read the homepage's hero and counter use (one query, shared), so every
  // count on the page lands on the same number; a new pledge (refreshKey) reads it again
  const { data: total, refetch } = usePledgeTotal();
  const acts = total ?? null;

  useEffect(() => {
    if (refreshKey) refetch();
  }, [refreshKey, refetch]);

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
    </div>
  );
}
