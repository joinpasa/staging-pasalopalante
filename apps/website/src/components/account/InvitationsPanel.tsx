import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, ArrowRight, Check, Copy, Instagram, Link2, Mail, MessageCircle, Share2, Lock } from "lucide-react";
import { toast } from "sonner";
import { siteOrigin } from "@shared/lib/referral";
import cardLarge from "@/assets/account/account-card-hands-1400.jpg";
import cardSmall from "@/assets/account/account-card-hands-800.jpg";
import { useAccountCopy } from "./copy";
import { AccountAvatar, Card, SkeletonBlock, formatDate } from "./ui";
import InviteQrCode from "./InviteQrCode";
import { useAccountDemo } from "./data/demoContext";
import {
  useAccountCommitments,
  useAccountHandOffs,
  useAccountInvitees,
  useAccountProfile,
  useAccountReach,
  useAccountReferralStats,
} from "@/hooks/useAccountData";
import type { AccountTab } from "./tabs";

const MILESTONES = [1, 3, 10, 25, 50];
const MILESTONE_TONES: { bg: string; fg: string }[] = [
  { bg: "#fdb813", fg: "#0e234b" },
  { bg: "#f37023", fg: "#0e234b" },
  { bg: "#00a3e0", fg: "#0e234b" },
  { bg: "#d81b60", fg: "#ffffff" },
  { bg: "#fdb813", fg: "#0e234b" },
];

/** Chin's order (2 Dec 2026): join, follow and share, pledge, amplify. Lead with the handle (accounts in the team's order, 11 Dec). */
const SOCIALS = [
  { handle: "@passkindnessforward", name: "Pass Kindness Forward", url: "https://www.instagram.com/passkindnessforward/" },
  { handle: "@joinpasa", name: "JoinPasa", url: "https://www.instagram.com/joinpasa/" },
  { handle: "@te.amo_pr", name: "Te Amo PR", url: "https://www.instagram.com/te.amo_pr/" },
];
const PILLAR_COLORS = ["#00a3e0", "#d81b60", "#f37023", "#fdb813"];
const FOLLOWED_EVENT = "pkf-acc-followed";

export function useInviteLink(userId: string) {
  const { data: profile } = useAccountProfile(userId);
  const code = profile?.referralCode;
  return code ? `${siteOrigin()}/wave?r=${encodeURIComponent(code)}` : "";
}

/** Remembers (on this device) that someone opened our socials, for the next-steps list. */
function useFollowedSocials(userId: string) {
  const demo = useAccountDemo();
  const key = `pkf_acc_followed_${userId}`;
  const [followed, setFollowed] = useState<boolean>(() => {
    if (demo) return demo.acts.length > 0; // the active demo member follows us; the brand-new one doesn't yet
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  const mark = () => {
    setFollowed(true);
    window.dispatchEvent(new CustomEvent(FOLLOWED_EVENT));
    if (demo) return;
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* storage blocked */
    }
  };
  // the next-steps card on this page, or another tab on the same device
  useEffect(() => {
    const onLocal = () => setFollowed(true);
    const onStorage = (e: StorageEvent) => e.key === key && e.newValue === "1" && setFollowed(true);
    window.addEventListener(FOLLOWED_EVENT, onLocal);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(FOLLOWED_EVENT, onLocal);
      window.removeEventListener("storage", onStorage);
    };
  }, [key]);
  return { followed, mark };
}

export default function InvitationsPanel({ userId, onTab }: { userId: string; onTab: (t: AccountTab, anchor?: string) => void }) {
  return (
    <div className="flex flex-col gap-6">
      <InviteLinkCard userId={userId} />
      <MilestoneGame userId={userId} />
      <JourneyCard userId={userId} onTab={onTab} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <TimelineCard userId={userId} />
        <SocialsCard userId={userId} />
      </div>
      <PillarsCard />
    </div>
  );
}

export function InviteLinkCard({ userId, compact = false }: { userId: string; compact?: boolean }) {
  const { c } = useAccountCopy();
  const link = useInviteLink(userId);
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const message = link ? c.shareMessage(link) : "";

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success(c.copiedToast);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(c.copyFailed);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: c.emailSubject, text: message.replace(link, "").trim(), url: link });
    } catch {
      /* closed the sheet */
    }
  }

  const copyButton = (
    <button type="button" onClick={copy} disabled={!link} className="acc-btn acc-btn-magenta">
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      {copied ? c.copied : c.copy}
    </button>
  );

  const buttons = link && (
    <div className={compact ? `grid gap-2 ${canShare ? "grid-cols-3" : "grid-cols-2"}` : "flex flex-wrap gap-2"}>
      {!compact && copyButton}
      <a
        href={`https://wa.me/?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`acc-btn ${compact ? "acc-btn-line acc-btn-sm" : "acc-btn-soft"}`}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {c.whatsapp}
      </a>
      <a
        href={`mailto:?subject=${encodeURIComponent(c.emailSubject)}&body=${encodeURIComponent(message)}`}
        className={`acc-btn ${compact ? "acc-btn-line acc-btn-sm" : "acc-btn-soft"}`}
      >
        <Mail className="h-4 w-4" aria-hidden="true" />
        {c.email}
      </a>
      {canShare && (
        <button type="button" onClick={nativeShare} className={`acc-btn ${compact ? "acc-btn-line acc-btn-sm" : "acc-btn-soft"}`}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          {c.moreShare}
        </button>
      )}
    </div>
  );

  // the one pill we use: the magenta URL pill
  const field = link ? (
    <button
      type="button"
      onClick={copy}
      title={c.copy}
      className="url-pill max-w-full gap-2.5 self-start !py-2.5 !pe-4 !ps-5 text-start text-[16px] transition-[filter] hover:brightness-110 md:text-[18px]"
    >
      <span className="min-w-0 truncate" dir="ltr">
        {link.replace(/^https?:\/\//, "")}
      </span>
      {copied ? <Check className="h-[18px] w-[18px] shrink-0" aria-hidden="true" /> : <Copy className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />}
    </button>
  ) : (
    <SkeletonBlock className="h-12 w-full" />
  );

  if (compact) {
    return (
      // a solid sky field with the magenta link pill, not another white card
      <section className="h-full rounded-[4px] bg-[#00a3e0] p-5 text-[#0e234b] md:p-6" aria-labelledby="acc-quick-invite">
        <h2 id="acc-quick-invite" className="m-0 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">
          {c.quickInviteHeading}
        </h2>
        <p className="m-0 mt-1.5 mb-4 text-[14.5px] font-semibold">{c.quickInviteBody}</p>
        <div className="flex flex-col gap-3">
          {field}
          {buttons}
        </div>
      </section>
    );
  }

  return (
    <section className="acc-card grid overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* a real Pásalo Pa'lante card passing from hand to hand (2025 music video). The words sit top left, clear of the card */}
      <div className="relative min-h-[230px] md:min-h-[320px]">
        <picture>
          <source media="(max-width: 767px)" srcSet={cardSmall} />
          <img src={cardLarge} alt="" width={1400} height={788} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_70%]" />
        </picture>
        <p className="absolute start-4 top-4 m-0 flex flex-col items-start text-[#0e234b] md:start-6 md:top-6">
          <span className="bg-white px-[0.4em] pb-[0.1em] pt-[0.05em] text-[20px] font-semibold md:text-[24px]">{c.photoTag1}</span>
          <span className="-mt-0.5 ms-2 -rotate-2 bg-[#fdb813] px-[0.25em] pb-[0.06em] text-[40px] font-extrabold leading-[1.1] tracking-[-0.03em] md:text-[52px]">
            {c.photoTag2}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-5 md:p-8">
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p className="acc-eyebrow">{c.tabInvites}</p>
            <h2 className="acc-h-big hl-heavy mt-1">{c.linkHeading}</h2>
            <p className="m-0 mt-2 text-[15px] font-medium text-[#33415e]">{c.linkBody}</p>
          </div>
          {field}
          {buttons}
        </div>
        {link && (
          /* the QR under the buttons: beside its note on wider screens, stacked on a phone */
          <div className="flex flex-col items-center gap-3 border-t-[1.5px] border-[#dcecf5] pt-5 sm:flex-row sm:items-center sm:gap-5">
            <InviteQrCode value={link} size={112} />
            <div className="text-center sm:text-start">
              <p className="m-0 text-[15px] font-extrabold text-[#0e234b]">{c.qrHeading}</p>
              <p className="m-0 mt-1 max-w-[260px] text-[13px] font-semibold text-[#33415e]">{c.qrBody}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * The milestone game: five tiles that light up in solid colour as people join through you
 * (with your link or a hand-off), and a thick bar to the next one.
 */
export function MilestoneGame({ userId }: { userId: string }) {
  const { c, lang } = useAccountCopy();
  const { data: reach } = useAccountReach(userId);
  const value = reach?.directConnections ?? 0;
  const nextIdx = MILESTONES.findIndex((m) => m > value);
  const next = nextIdx >= 0 ? MILESTONES[nextIdx] : null;
  const prev = nextIdx > 0 ? MILESTONES[nextIdx - 1] : 0;
  const nf = new Intl.NumberFormat(lang);
  const pct = next ? Math.round(((value - prev) / (next - prev)) * 100) : 100;

  return (
    <section className="acc-card overflow-hidden" data-accent="gold" aria-labelledby="acc-game-title">
      <div className="p-5 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[46rem]">
            <h2 id="acc-game-title" className="acc-h-big">
              <span className="hl-light">{c.milestonesHeading}: </span>
              <span className="hl-heavy">{c.gameHeading}</span>
            </h2>
            <p className="m-0 mt-2 text-[15px] font-medium leading-relaxed text-[#33415e]">{c.gameBody}</p>
          </div>
          {reach && (
            <p className="m-0 flex shrink-0 items-baseline gap-2">
              <span className="acc-num text-[56px] leading-none md:text-[64px]">{nf.format(value)}</span>
              <span className="max-w-[9rem] text-[15px] font-extrabold leading-tight">{c.gameCount(value)}</span>
            </p>
          )}
        </div>

        {reach === undefined ? (
          <SkeletonBlock className="mt-6 h-40 w-full" />
        ) : (
          <>
            <ol className="m-0 mt-6 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3 lg:grid-cols-5 lg:gap-3">
              {MILESTONES.map((m, i) => {
                const lit = value >= m;
                const isNext = i === nextIdx;
                const tone = MILESTONE_TONES[i];
                return (
                  <li
                    key={m}
                    className={`relative flex min-h-[150px] flex-col justify-between gap-3 rounded-[3px] p-4 md:min-h-[176px] ${lit ? "acc-light" : ""} ${
                      i === MILESTONES.length - 1 ? "col-span-2 sm:col-span-1" : ""
                    }`}
                    style={
                      lit
                        ? { background: tone.bg, color: tone.fg, animationDelay: `${0.15 + i * 0.12}s` }
                        : isNext
                          ? { background: "#fff", color: "#0e234b", boxShadow: "inset 0 0 0 3px #0e234b" }
                          : { background: "#fff", color: "#4a5875", outline: "2px dashed #9fb3c8", outlineOffset: "-2px" }
                    }
                    aria-label={`${c.gameTiles[i]}: ${c.gameTileTarget(m)}. ${lit ? c.gameLit : isNext ? c.gameToGo(m - value) : ""}`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="acc-num text-[48px] leading-[0.9] md:text-[56px]">{m}</span>
                      {lit ? (
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-sm"
                          style={{ background: tone.fg, color: tone.bg }}
                          aria-hidden="true"
                        >
                          <Check className="h-5 w-5" strokeWidth={3} />
                        </span>
                      ) : !isNext ? (
                        <Lock className="mt-1 h-5 w-5" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span>
                      <span className="block text-[17px] font-extrabold leading-tight">{c.gameTiles[i]}</span>
                      <span className="mt-0.5 block text-[13px] font-bold">
                        {lit ? c.gameLit : isNext ? `${c.gameNextUp} · ${c.gameToGo(m - value)}` : c.gameTileTarget(m)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-[15px] font-extrabold">
                <span>{next ? `${c.gameTiles[nextIdx]} · ${c.gameProgress(value, next)}` : c.gameAllDone}</span>
                {next && <span className="text-[#33415e]">{c.gameToGo(next - value)}</span>}
              </div>
              <div
                className="acc-bigbar"
                role="progressbar"
                aria-valuemin={prev}
                aria-valuemax={next ?? value}
                aria-valuenow={value}
                aria-label={next ? c.milestoneNext(next - value, next) : c.milestoneAll}
              >
                <span style={{ width: `${Math.max(pct, 3)}%` }} />
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

type TimelineItem = { key: string; kind: "joined" | "handoff"; name: string; country: string | null; date: string };

export function TimelineCard({ userId }: { userId: string }) {
  const { c, lang } = useAccountCopy();
  const { data: invitees, isLoading: inviteesLoading } = useAccountInvitees(userId);
  const { data: handOffs, isLoading: handOffsLoading } = useAccountHandOffs(userId);
  const { data: referral } = useAccountReferralStats(userId);
  const [all, setAll] = useState(false);
  const loading = inviteesLoading || handOffsLoading;

  const items: TimelineItem[] = [
    ...(invitees?.rows ?? []).map((r, i) => ({
      key: `j-${i}-${r.joinedAt}`,
      kind: "joined" as const,
      name: r.displayName || c.timelineNewMember,
      country: r.country,
      date: r.joinedAt,
    })),
    ...(handOffs ?? [])
      .filter((h) => h.direction !== "received_from")
      .map((h) => ({ key: `h-${h.userId}`, kind: "handoff" as const, name: h.name, country: h.country, date: h.connectedAt })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  const hiddenJoins = invitees && !invitees.available ? referral?.joined_count ?? 0 : 0;
  const shown = all ? items : items.slice(0, 6);

  return (
    <Card
      title={c.timelineHeading}
      accent="sky"
      action={items.length > 0 && <span className="acc-tag acc-tag--sky !text-[18px]">{items.length + hiddenJoins}</span>}
    >
      {loading ? (
        <SkeletonBlock className="h-40 w-full" />
      ) : items.length === 0 && hiddenJoins === 0 ? (
        <p className="m-0 border-2 border-dashed border-[#00a3e0] px-4 py-8 text-center text-[14.5px] font-bold text-[#0e234b]">
          {c.timelineEmpty}
        </p>
      ) : (
        <>
          {hiddenJoins > 0 && (
            <p className="m-0 mb-4 flex items-start gap-2.5 border-2 border-[#00a3e0] bg-white px-3 py-3 text-[14px] font-bold text-[#0e234b]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {c.timelineCountOnly(hiddenJoins)}
            </p>
          )}
          <ol className="relative m-0 list-none p-0">
            <span className="absolute bottom-3 start-[19px] top-3 w-[2px] bg-[#dcecf5]" aria-hidden="true" />
            {shown.map((item) => (
              <li key={item.key} className="relative flex items-center gap-3.5 py-2.5">
                <span className="relative">
                  <AccountAvatar name={item.name} size={40} className="border-[2.5px] border-white" />
                  <span
                    className={`absolute -bottom-1 -end-1 flex h-[18px] w-[18px] items-center justify-center rounded-sm border-2 border-white text-white ${
                      item.kind === "joined" ? "bg-[#f37023]" : "bg-[#00a3e0]"
                    }`}
                    aria-hidden="true"
                  >
                    {item.kind === "joined" ? <Link2 className="h-2.5 w-2.5" /> : <ArrowLeftRight className="h-2.5 w-2.5" />}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] leading-snug">
                    {item.kind === "joined" ? (
                      <>
                        <strong className="font-extrabold">{item.name}</strong>{" "}
                        <span className="font-medium text-[#33415e]">{c.timelineJoined}</span>
                      </>
                    ) : (
                      <span className="font-bold">{c.handOffPassed(item.name)}</span>
                    )}
                  </span>
                  <span className="block text-[12.5px] font-semibold text-[#7a8499]">
                    {[item.country, formatDate(item.date, lang)].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          {items.length > 6 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="acc-btn-quiet mt-3">
              {all ? c.showLess : c.showAll(items.length)}
            </button>
          )}
        </>
      )}
    </Card>
  );
}

export function JourneyCard({ userId, onTab }: { userId: string; onTab: (t: AccountTab, anchor?: string) => void }) {
  const { c } = useAccountCopy();
  const { followed } = useFollowedSocials(userId);
  const { data: commitments } = useAccountCommitments(userId);
  const { data: reach } = useAccountReach(userId);
  const done = [true, followed, (commitments?.items.length ?? 0) > 0, (reach?.directConnections ?? 0) > 0];
  const current = done.findIndex((d) => !d);
  const actions: (null | { label: string; go: () => void })[] = [
    null,
    { label: c.follow, go: () => onTab("invitations", "socials") },
    { label: c.pledgeMake, go: () => onTab("overview", "pledge") },
    { label: c.invite, go: () => onTab("invitations", "top") },
  ];

  return (
    // a bold numbered strip: the next step solid sky, the others white with thick frames
    <section aria-labelledby="acc-journey">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 id="acc-journey" className="acc-h-big m-0">
          {c.journeyHeading}
        </h2>
        <p className="m-0 text-[14px] font-semibold text-[#33415e]">{c.journeyBody}</p>
      </div>
      <ol className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2 xl:grid-cols-4">
        {c.journey.map((step, i) => {
          const isDone = done[i];
          const isCurrent = i === current;
          const action = actions[i];
          // done: white with a thick orange frame and an orange number; next: solid sky; later: white, navy frame
          const look = isDone
            ? { background: "#fff", color: "#0e234b", boxShadow: "inset 0 0 0 4px #f37023" }
            : isCurrent
              ? { background: "#00a3e0", color: "#0e234b" }
              : { background: "#fff", color: "#0e234b", boxShadow: "inset 0 0 0 2px #0e234b" };
          return (
            <li key={step.title} className="relative flex min-h-[176px] flex-col rounded-[4px] p-5" style={look}>
              <span className="flex items-start justify-between gap-3">
                <span className="acc-num text-[56px] leading-[0.85]" style={isDone ? { color: "#f37023" } : undefined} aria-hidden="true">
                  {i + 1}
                </span>
                {isDone && (
                  <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-[#0e234b] text-white">
                    <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                    <span className="sr-only">{c.done}</span>
                  </span>
                )}
              </span>
              <span className="mt-4 block text-[18px] font-extrabold leading-tight">{step.title}</span>
              <span className="mt-1 block text-[13.5px] font-semibold leading-snug">{step.body}</span>
              {isCurrent && action && (
                <span className="mt-auto pt-4">
                  <button type="button" onClick={action.go} className="acc-btn acc-btn-line acc-btn-sm">
                    {action.label}
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function SocialsCard({ userId }: { userId: string }) {
  const { c } = useAccountCopy();
  const { mark } = useFollowedSocials(userId);
  return (
    <section id="acc-socials" className="rounded-[4px] bg-[#d81b60] p-5 text-white md:p-6" aria-labelledby="acc-socials-h">
      <h2 id="acc-socials-h" className="m-0 text-[24px] font-extrabold leading-tight tracking-[-0.02em]">
        {c.socialsHeading}
      </h2>
      <p className="m-0 mt-1.5 text-[14px] font-semibold">{c.socialsBody}</p>
      <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
        {SOCIALS.map((s) => (
          <li key={s.handle} className="flex items-center gap-3 rounded-[3px] bg-white px-3 py-2.5 text-[#0e234b]">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[#fdb813] text-[#0e234b]" aria-hidden="true">
              <Instagram className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-[15px] font-extrabold leading-tight tracking-[-0.01em]" dir="ltr">
                {s.handle}
              </span>
              <span className="block truncate text-[12.5px] font-semibold text-[#33415e]">{s.name}</span>
            </span>
            <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={mark} className="acc-btn acc-btn-magenta acc-btn-sm !px-3">
              {c.follow}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PillarsCard() {
  const { c } = useAccountCopy();
  return (
    <section className="flex flex-col gap-5 py-2">
      <h2 className="acc-h-big max-w-[40rem]">
        <span className="hl-light">{c.journey[3].title}: </span>
        <span className="hl-heavy">{c.pillarsHeading}</span>
      </h2>
      <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 lg:grid-cols-4 lg:gap-3">
        {c.pillars.map((p, i) => (
          <li
            key={p.title}
            className="flex min-h-[132px] flex-col justify-end gap-1.5 rounded-[3px] p-4 md:p-5"
            style={{ background: PILLAR_COLORS[i], color: i === 1 ? "#fff" : "#0e234b" }}
          >
            <span className="block text-[19px] font-extrabold leading-tight md:text-[22px]">{p.title}</span>
            <span className="block text-[13.5px] font-semibold leading-snug">{p.body}</span>
          </li>
        ))}
      </ul>
      <Link to="/get-involved" className="acc-btn acc-btn-line self-start">
        {c.pillarsLink}
        <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </Link>
    </section>
  );
}
