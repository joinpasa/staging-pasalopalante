import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Ear,
  Eye,
  Flame,
  Gift,
  HandCoins,
  HandHelping,
  Heart,
  HeartHandshake,
  MessageCircleHeart,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { badgeText, type BadgeDef } from "@shared/lib/badges";
import BadgeHint from "@shared/components/badges/BadgeHint";
import { useAccountBadges, useAccountStreak } from "@/hooks/useAccountData";
import { useAccountDemo } from "./data/demoContext";
import { useAccountCopy } from "./copy";
import { Card, SkeletonBlock } from "./ui";

/** Brand icons in place of the database emoji, in the Partners Hub's badge style. */
// earned badges are solid brand colours, with navy type (white on magenta)
const BADGE_LOOK: Record<string, { icon: LucideIcon; color: string; ink: string }> = {
  streak: { icon: Flame, color: "#f37023", ink: "#0e234b" },
  good_word: { icon: MessageCircleHeart, color: "#00a3e0", ink: "#0e234b" },
  listener: { icon: Ear, color: "#d81b60", ink: "#ffffff" },
  gift_giver: { icon: Gift, color: "#f37023", ink: "#0e234b" },
  open_hand: { icon: HandCoins, color: "#fdb813", ink: "#0e234b" },
  sleeves_up: { icon: HandHelping, color: "#00a3e0", ink: "#0e234b" },
  hug_dealer: { icon: HeartHandshake, color: "#d81b60", ink: "#ffffff" },
  grateful_heart: { icon: Heart, color: "#fdb813", ink: "#0e234b" },
  kindness_spotter: { icon: Eye, color: "#00a3e0", ink: "#0e234b" },
  wave_maker: { icon: Waves, color: "#00a3e0", ink: "#0e234b" },
};
const FALLBACK = { icon: Award, color: "#f37023", ink: "#0e234b" };

/** Streak and badges, with live progress toward each next stage. */
const StreaksBadges = ({ userId }: { userId: string }) => {
  const { t, lang } = useLanguage();
  const { c } = useAccountCopy();
  const demo = useAccountDemo();
  const { data: streak } = useAccountStreak(userId);
  const { data: badges } = useAccountBadges(userId);
  const [justEarned, setJustEarned] = useState<Set<string>>(new Set());
  const nf = new Intl.NumberFormat(lang);

  // A one-time "new stage" pop, remembered on this device (not in the demo).
  useEffect(() => {
    if (!badges || demo) return;
    const reached = badges.stages;
    const key = `ppl_seen_badge_stages_${userId}`;
    let seen: Record<string, number> | null = null;
    try {
      seen = JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      /* ignore */
    }
    const fresh = Object.keys(reached).filter((id) => reached[id] > (seen?.[id] ?? 0));
    try {
      localStorage.setItem(key, JSON.stringify(reached));
    } catch {
      /* ignore */
    }
    if (seen && fresh.length > 0) {
      setJustEarned(new Set(fresh));
      const timer = window.setTimeout(() => setJustEarned(new Set()), 2400);
      return () => window.clearTimeout(timer);
    }
  }, [badges, demo, userId]);

  const list = useMemo(() => {
    if (!badges) return [] as BadgeDef[];
    const { catalogue, progress, stages } = badges;
    const ratio = (b: BadgeDef) => {
      const p = progress[b.id];
      return p ? Math.min(p.current_count, p.target) / (p.target || 1) : 0;
    };
    // earned first, then closest to the next stage, then table order
    return catalogue
      .filter((b) => b.kind !== "streak")
      .sort((a, b) => {
        const ea = (stages[a.id] ?? 0) > 0;
        const eb = (stages[b.id] ?? 0) > 0;
        if (ea !== eb) return ea ? -1 : 1;
        const d = ratio(b) - ratio(a);
        if (Math.abs(d) > 1e-9) return d;
        return (a.sort_order || 0) - (b.sort_order || 0);
      });
  }, [badges]);

  const streakBadge = badges?.catalogue.find((b) => b.kind === "streak");
  const earned = badges ? list.filter((b) => (badges.stages[b.id] ?? 0) > 0).length + (streakBadge && (badges.stages[streakBadge.id] ?? 0) > 0 ? 1 : 0) : 0;
  const total = badges ? list.length + (streakBadge ? 1 : 0) : 0;
  const stageLabel = (stage: number) => t.appBadges.stage.replace("{stage}", String(stage));

  return (
    <div className="flex flex-col gap-5">
      {/* streak */}
      <Card bodyClassName="p-0" className="overflow-hidden">
        <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex items-center gap-4 bg-[#f37023] p-5 text-[#0e234b] md:p-7">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-[#fdb813]" aria-hidden="true">
              <Flame className="h-9 w-9" />
            </span>
            <div>
              <p className="m-0 text-[15px] font-extrabold">{c.streakHeading}</p>
              {streak === undefined ? (
                <SkeletonBlock className="mt-1 h-9 w-32 !bg-white" />
              ) : (
                <p className="m-0 mt-0.5 text-[30px] font-extrabold leading-[1.05] tracking-[-0.025em] md:text-[36px]">{c.streakDays(streak.current_streak)}</p>
              )}
            </div>
          </div>
          <div className="flex flex-col justify-center gap-1.5 border-t-[1.5px] border-[#dcecf5] p-5 sm:border-s-[1.5px] sm:border-t-0 md:p-6">
            <span className="text-[13.5px] font-bold text-[#0e234b]">{c.streakBest}</span>
            <span className="acc-num text-[40px] leading-none">{streak ? nf.format(streak.longest_streak) : "–"}</span>
          </div>
          <div className="flex flex-col justify-center gap-1.5 border-t-[1.5px] border-[#dcecf5] p-5 sm:border-s-[1.5px] sm:border-t-0 md:p-6">
            <span className="text-[13.5px] font-bold text-[#0e234b]">{c.streakTotal}</span>
            <span className="acc-num text-[40px] leading-none">{streak ? nf.format(streak.total_acts) : "–"}</span>
          </div>
        </div>
        {streakBadge && badges && (
          <div className="border-t-[1.5px] border-[#dcecf5] px-5 py-3 md:px-6">
            <BadgeProgressLine badge={streakBadge} badges={badges} lang={lang} stageLabel={stageLabel} />
          </div>
        )}
      </Card>

      {/* badges */}
      <Card title={c.badgesHeading} accent="gold" action={badges && <span className="acc-tag acc-tag--gold !text-[14px]">{c.badgesEarned(earned, total)}</span>}>
        {badges === undefined ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {Array.from({ length: 8 }, (_, i) => (
              <SkeletonBlock key={i} className="h-40" />
            ))}
          </div>
        ) : (
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3">
            {list.map((b) => {
              const look = BADGE_LOOK[b.id] ?? FALLBACK;
              const Icon = look.icon;
              const stage = badges.stages[b.id] ?? 0;
              const got = stage > 0;
              const p = badges.progress[b.id];
              const maxed = !!p && p.stage >= p.max_stage;
              const pct = p ? (maxed ? 100 : Math.min(100, Math.round((Math.min(p.current_count, p.target) / (p.target || 1)) * 100))) : 0;
              return (
                <li
                  key={b.id}
                  className={`rounded-[3px] ${justEarned.has(b.id) ? "acc-pop" : ""}`}
                  style={
                    got
                      ? { background: look.color, color: look.ink }
                      : { background: "#fff", color: "#0e234b", outline: "2px dashed #9fb3c8", outlineOffset: "-2px" }
                  }
                >
                  <BadgeHint text={badgeText(b, lang, "description")} className="flex h-full w-full flex-col items-center gap-2 px-3 pb-3.5 pt-4 text-center">
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-sm"
                      style={got ? { background: look.ink, color: look.color } : { background: "#fff", color: "#4a5875", boxShadow: "inset 0 0 0 2px #9fb3c8" }}
                      aria-hidden="true"
                    >
                      <Icon className="h-7 w-7" />
                    </span>
                    <span className="text-[14.5px] font-extrabold leading-tight">{badgeText(b, lang, "name")}</span>
                    {got ? (
                      <span className="acc-tag" style={{ background: look.ink, color: look.color }}>
                        {stageLabel(stage)}
                      </span>
                    ) : (
                      <span className="text-[12px] font-semibold leading-snug text-[#33415e]">{badgeText(b, lang, "description")}</span>
                    )}
                    {p && (
                      <span className="mt-auto w-full pt-1">
                        <span className="block h-2 overflow-hidden rounded-sm bg-white" style={got ? undefined : { boxShadow: "inset 0 0 0 1.5px #9fb3c8" }}>
                          <span className="block h-full rounded-sm" style={{ width: `${pct}%`, background: got ? look.ink : "#00a3e0" }} />
                        </span>
                        <span className="mt-1 block text-[12px] font-extrabold tabular-nums">
                          {maxed ? p.current_count : `${p.current_count}/${p.target}`}
                        </span>
                      </span>
                    )}
                  </BadgeHint>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

function BadgeProgressLine({
  badge,
  badges,
  lang,
  stageLabel,
}: {
  badge: BadgeDef;
  badges: { stages: Record<string, number>; progress: Record<string, { current_count: number; target: number }> };
  lang: string;
  stageLabel: (n: number) => string;
}) {
  const { c } = useAccountCopy();
  const stage = badges.stages[badge.id] ?? 0;
  const p = badges.progress[badge.id];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-bold text-[#33415e]">
      <span className="font-extrabold text-[#0e234b]">{badgeText(badge, lang, "name")}</span>
      {stage > 0 && <span className="acc-tag acc-tag--orange">{stageLabel(stage)}</span>}
      {p && <span className="text-[#4a5875]">{c.badgeNext(p.current_count, p.target)}</span>}
    </div>
  );
}

export default StreaksBadges;
