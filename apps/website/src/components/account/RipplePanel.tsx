import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight, ArrowLeftRight, Check, Link2, Footprints, HandHeart, Share2, Target, UserPlus } from "lucide-react";
import type { ReachStats } from "@shared/lib/reach";
import RippleVisual from "./ripple/RippleVisual";
import { normaliseRings, RING_COLORS } from "./ripple/rippleLayout";
import { useAccountCopy } from "./copy";
import { AccountAvatar, Card, RollNumber, SkeletonBlock, formatDate, initialsOf } from "./ui";
import { useInviteLink } from "./InvitationsPanel";
import {
  useAccountHandOffs,
  useAccountInvitees,
  useAccountLongestChain,
  useAccountReach,
  useAccountReferralStats,
} from "@/hooks/useAccountData";
import type { HandOff } from "./data/types";
import type { AccountTab } from "./tabs";

/** People per ring, from my_reach_stats: everyone you're connected with directly, then each ripple out. */
export function ringsFromReach(reach: ReachStats | undefined): number[] {
  if (!reach) return [];
  return normaliseRings([reach.directConnections, ...reach.connectionRipples]);
}

/** Copies the invite link: everyone who joins with it lands in the ripple. */
export function ShareRippleButton({ userId, className = "", label }: { userId: string; className?: string; label?: string }) {
  const { c } = useAccountCopy();
  const link = useInviteLink(userId);
  const [copied, setCopied] = useState(false);
  async function share() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success(c.rippleCopiedToast);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error(c.copyFailed);
    }
  }
  return (
    <button type="button" onClick={share} disabled={!link} className={`acc-btn acc-btn-magenta acc-btn-lg ${className}`}>
      {copied ? <Check className="h-[18px] w-[18px]" aria-hidden="true" /> : <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />}
      {copied ? c.copied : label ?? c.shareRipple}
    </button>
  );
}

const RING_TEXT = ["#0e234b", "#0e234b", "#ffffff", "#0e234b", "#0e234b"];

/** One solid colour tile per ring: how many people, and who they are. */
function RingTiles({
  rings,
  nf,
  onActive,
  compact = false,
}: {
  rings: number[];
  nf: Intl.NumberFormat;
  onActive?: (ring: number | null) => void;
  compact?: boolean;
}) {
  const { c } = useAccountCopy();
  return (
    <ul className={`m-0 grid list-none gap-2 p-0 ${compact ? "grid-cols-3" : ""}`} onMouseLeave={() => onActive?.(null)}>
      {rings.map((count, i) => {
        const navy = i === 4;
        return (
          <li key={i}>
            <button
              type="button"
              onMouseEnter={() => onActive?.(i + 1)}
              onFocus={() => onActive?.(i + 1)}
              onBlur={() => onActive?.(null)}
              className={`acc-tile w-full ${compact ? "gap-1 px-3 py-2.5" : "items-center gap-4 px-4 py-3"}`}
              style={{
                ...(navy ? { background: "#fff", color: "#0e234b", boxShadow: "inset 0 0 0 2.5px #0e234b" } : { background: RING_COLORS[i], color: RING_TEXT[i] }),
                ...(compact ? {} : { flexDirection: "row" as const }),
              }}
            >
              <span className={`acc-num leading-none ${compact ? "text-[28px]" : "min-w-[2.6ch] text-[36px]"}`}>{nf.format(count)}</span>
              <span className="min-w-0 text-start">
                <span className={`block font-extrabold leading-tight ${compact ? "text-[12.5px]" : "text-[15px]"}`}>{c.ringName(i + 1)}</span>
                {!compact && <span className="block text-[13.5px] font-semibold leading-snug">{c.ringTileDesc(i + 1)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The big number on tag bars. */
function ReachTags({ reached, size = "lg" }: { reached: number; size?: "lg" | "md" }) {
  const { c, lang } = useAccountCopy();
  return (
    <p className="m-0 flex flex-col items-start">
      <span
        className={`acc-num bg-[#fdb813] px-[0.14em] pb-[0.04em] text-[#0e234b] ${
          size === "lg" ? "text-[88px] leading-[1] md:text-[112px]" : "text-[64px] leading-[1] md:text-[76px]"
        }`}
        style={{ letterSpacing: "-0.05em" }}
      >
        <RollNumber value={reached} locale={lang} />
      </span>
      <span
        className={`-mt-0.5 ms-3 -rotate-2 bg-[#00a3e0] px-[0.42em] pb-[0.14em] pt-[0.1em] font-extrabold text-[#0e234b] ${
          size === "lg" ? "text-[22px] md:text-[26px]" : "text-[18px] md:text-[20px]"
        }`}
      >
        {c.peopleReached(reached)}
      </span>
    </p>
  );
}

/** The full "My ripple" tab: the ripple large, the number beside it on tag bars, then what's behind it. */
export default function RipplePanel({ userId, name, onTab }: { userId: string; name: string; onTab: (t: AccountTab) => void }) {
  const { c, lang } = useAccountCopy();
  const nf = new Intl.NumberFormat(lang);
  const { data: reach } = useAccountReach(userId);
  const { data: referral } = useAccountReferralStats(userId);
  const { data: chain } = useAccountLongestChain(userId);
  const { data: handOffs, isLoading: handOffsLoading } = useAccountHandOffs(userId);
  const [active, setActive] = useState<number | null>(null);
  const rings = ringsFromReach(reach);
  const reached = reach?.peopleReached ?? 0;
  const empty = reach !== undefined && reached === 0;

  return (
    <div className="flex flex-col gap-6">
      <section className="acc-card overflow-hidden" aria-labelledby="acc-ripple-title">
        <div className="brand-strip" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <div className="relative flex items-center justify-center px-2 py-6 md:px-6 md:py-8">
            {reach === undefined ? (
              <SkeletonBlock className="aspect-square w-full max-w-[600px] rounded-full" />
            ) : (
              <div className="w-full max-w-[640px]">
                <RippleVisual
                  rings={rings}
                  initials={initialsOf(name)}
                  youLabel={c.you}
                  ariaLabel={c.rippleAria(reached, rings)}
                  activeRing={active}
                  sparks={3}
                  locale={lang}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5 border-t-[1.5px] border-[#dcecf5] p-5 md:p-7 xl:border-s-[1.5px] xl:border-t-0">
            <div>
              <p className="acc-eyebrow">{c.rippleHeading}</p>
              <h2 id="acc-ripple-title" className="acc-h-big mt-2">
                {empty ? (
                  <span className="hl-heavy">{c.rippleEmptyTitle}</span>
                ) : (
                  <>
                    <span className="hl-light block">{c.rippleHeroLine}</span>
                    <span className="hl-heavy block">{c.rippleHeroRings(rings.length)}</span>
                  </>
                )}
              </h2>
            </div>

            {reach === undefined ? (
              <SkeletonBlock className="h-28 w-48" />
            ) : empty ? (
              <p className="m-0 text-[16px] font-medium leading-relaxed text-[#33415e]">{c.rippleEmptyBody}</p>
            ) : (
              <>
                <ReachTags reached={reached} />
                <RingTiles rings={rings} nf={nf} onActive={setActive} />
              </>
            )}

            <div className="mt-auto flex flex-wrap gap-2.5">
              <ShareRippleButton userId={userId} />
              <button type="button" onClick={() => onTab("invitations")} className="acc-btn acc-btn-line acc-btn-lg">
                <UserPlus className="h-[18px] w-[18px]" aria-hidden="true" />
                {c.invite}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* the numbers behind it: one strip, a thick colour edge per number */}
      <dl className="m-0 grid grid-cols-2 gap-[2px] overflow-hidden rounded-[3px] bg-[#0e234b] p-[2px] lg:grid-cols-4">
        <BehindStat color="#f37023" icon={<Link2 className="h-[18px] w-[18px]" />} label={c.joinedWithLink} value={reach?.directJoins} nf={nf} />
        <BehindStat color="#d81b60" icon={<Target className="h-[18px] w-[18px]" />} label={c.invitedPledges} value={referral?.pledge_total} nf={nf} />
        <BehindStat color="#fdb813" icon={<HandHeart className="h-[18px] w-[18px]" />} label={c.invitedActs} value={referral?.acts_count} nf={nf} />
        <BehindStat
          color="#00a3e0"
          icon={<Footprints className="h-[18px] w-[18px]" />}
          label={c.chainLabel}
          value={chain}
          nf={nf}
          format={(n) => c.chainValue(n)}
        />
      </dl>

      <CountriesField userId={userId} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* a solid gold field, not another white card */}
        <section className="rounded-[4px] bg-[#fdb813] p-6 text-[#0e234b] md:p-8" aria-labelledby="acc-how">
          <h3 id="acc-how" className="acc-h-big m-0">
            {c.howHeading}
          </h3>
          <ol className="m-0 mt-6 flex list-none flex-col gap-5 p-0">
            {c.how.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[3px] bg-[#0e234b] text-[28px] font-extrabold text-[#fdb813]" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="pt-0.5">
                  <span className="block text-[18px] font-extrabold leading-tight">{step.title}</span>
                  <span className="mt-1 block text-[14.5px] font-semibold leading-snug">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => onTab("invitations")} className="acc-btn acc-btn-line mt-7">
            {c.linkHeading}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        </section>

        <Card title={c.handOffsHeading} accent="sky">
          <p className="m-0 -mt-2 mb-4 text-[14px] font-medium text-[#33415e]">{c.handOffsBody}</p>
          {handOffsLoading ? (
            <SkeletonBlock className="h-28 w-full" />
          ) : !handOffs?.length ? (
            <p className="m-0 border-2 border-dashed border-[#00a3e0] px-4 py-6 text-center text-[14px] font-bold text-[#0e234b]">
              {c.handOffsEmpty}
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {handOffs.slice(0, 8).map((h) => (
                <HandOffRow key={h.userId} h={h} lang={lang} />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

/** Where the first ring lives, from the invitees' and hand-offs' countries (a personal map, as a list). */
function CountriesField({ userId }: { userId: string }) {
  const { c } = useAccountCopy();
  const { data: invitees } = useAccountInvitees(userId);
  const { data: handOffs } = useAccountHandOffs(userId);
  const counts = new Map<string, number>();
  for (const r of invitees?.rows ?? []) if (r.country) counts.set(r.country, (counts.get(r.country) ?? 0) + 1);
  for (const h of handOffs ?? []) if (h.country) counts.set(h.country, (counts.get(h.country) ?? 0) + 1);
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (list.length === 0) return null;
  return (
    <section className="rounded-[3px] bg-[#d81b60] p-5 text-white md:p-8" aria-labelledby="acc-countries-title">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
        <div className="lg:w-[320px] lg:shrink-0">
          <h2 id="acc-countries-title" className="acc-h-big !text-white">
            <span className="hl-light block">{c.countriesHeading}</span>
          </h2>
          <p className="m-0 mt-3 inline-block -rotate-2 whitespace-nowrap bg-[#fdb813] px-[0.3em] pb-[0.06em] text-[36px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0e234b] md:text-[42px]">
            {c.countriesCount(list.length)}
          </p>
          <p className="m-0 mt-4 text-[14px] font-semibold leading-relaxed">{c.countriesBody}</p>
        </div>
        <ul className="m-0 flex flex-1 list-none flex-wrap content-start gap-2.5 p-0">
          {list.map(([country, n]) => (
            <li key={country} className="flex items-stretch overflow-hidden rounded-[3px] bg-white text-[#0e234b]">
              <span className="px-3.5 py-2.5 text-[16px] font-extrabold">{country}</span>
              <span className="flex min-w-[40px] items-center justify-center bg-[#fdb813] px-2 text-[16px] font-extrabold tabular-nums">{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function HandOffRow({ h, lang }: { h: HandOff; lang: string }) {
  const { c } = useAccountCopy();
  const text = h.direction === "both" ? c.handOffBoth(h.name) : h.direction === "received_from" ? c.handOffReceived(h.name) : c.handOffPassed(h.name);
  return (
    <li className="flex items-center gap-3 border-t-[1.5px] border-[#dcecf5] py-3 first:border-t-0 first:pt-0">
      <AccountAvatar name={h.name} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold leading-snug">{text}</span>
        <span className="block text-[12.5px] font-semibold text-[#7a8499]">
          {[h.country, formatDate(h.connectedAt, lang)].filter(Boolean).join(" · ")}
        </span>
      </span>
      <ArrowLeftRight className="h-4 w-4 shrink-0 text-[#00a3e0]" aria-hidden="true" />
    </li>
  );
}

function BehindStat({
  color,
  icon,
  label,
  value,
  nf,
  format,
}: {
  color: string;
  icon: React.ReactNode;
  label: string;
  value: number | undefined;
  nf: Intl.NumberFormat;
  format?: (n: number) => string;
}) {
  return (
    <div className="flex flex-col gap-3 bg-white p-4 md:p-5" style={{ boxShadow: `inset 0 8px 0 ${color}` }}>
      <dt className="mt-2 flex items-start gap-2 text-[13.5px] font-bold leading-snug text-[#0e234b]">
        <span className="mt-px" style={{ color }} aria-hidden="true">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="m-0">
        {value === undefined ? (
          <SkeletonBlock className="h-9 w-16" />
        ) : (
          <span className="acc-num text-[34px] leading-none md:text-[40px]">{format ? format(value) : nf.format(value)}</span>
        )}
      </dd>
    </div>
  );
}

/** The ripple on the overview: the visual and the number side by side, with a way in and a way to share. */
export function RippleCard({ userId, name, onTab }: { userId: string; name: string; onTab: (t: AccountTab) => void }) {
  const { c, lang } = useAccountCopy();
  const nf = new Intl.NumberFormat(lang);
  const { data: reach } = useAccountReach(userId);
  const rings = ringsFromReach(reach);
  const reached = reach?.peopleReached ?? 0;
  const empty = reach !== undefined && reached === 0;
  return (
    <section className="acc-card overflow-hidden" data-accent="sky">
      <div className="grid grid-cols-[minmax(0,1fr)] items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="mx-auto w-full max-w-[340px] p-4 md:max-w-none md:p-6">
          {reach === undefined ? (
            <SkeletonBlock className="aspect-square w-full rounded-full" />
          ) : (
            <RippleVisual
              rings={rings}
              initials={initialsOf(name)}
              youLabel={c.you}
              ariaLabel={c.rippleAria(reached, rings)}
              compact
              sparks={2}
              locale={lang}
            />
          )}
        </div>
        <div className="flex flex-col gap-5 border-t-[1.5px] border-[#dcecf5] p-5 md:border-s-[1.5px] md:border-t-0 md:p-7">
          <p className="acc-eyebrow">{c.rippleHeading}</p>
          {empty ? (
            <>
              <h2 className="acc-h-big hl-heavy">{c.rippleEmptyTitle}</h2>
              <p className="m-0 text-[15px] font-medium leading-relaxed text-[#33415e]">{c.rippleEmptyBody}</p>
            </>
          ) : reach === undefined ? (
            <SkeletonBlock className="h-24 w-40" />
          ) : (
            <>
              <ReachTags reached={reached} size="md" />
              <RingTiles rings={rings} nf={nf} compact />
            </>
          )}
          <div className="flex flex-wrap gap-2.5">
            <ShareRippleButton userId={userId} className="!h-11 !text-[15px]" />
            <button type="button" onClick={() => onTab("ripple")} className="acc-btn acc-btn-line">
              {c.seeRipple}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
