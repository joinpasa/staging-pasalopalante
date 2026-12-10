import { Crown, Flame, HandHeart, Heart, MapPin, Settings, Target, UserPlus } from "lucide-react";
import type { ReactNode } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import Ribbon from "@/components/brand/Ribbon";
import { pt, type Anchor } from "@/lib/ribbon";
import bandLarge from "@/assets/account/account-perla-1920.jpg";
import bandSmall from "@/assets/account/account-perla-960.jpg";
import { useAccountBoxSize } from "@/hooks/useAccountBoxSize";
import { useAccountCopy } from "./copy";
import { AccountAvatar, RollNumber, SkeletonBlock, formatDate } from "./ui";
import type { AccountProfile } from "./data/types";
import type { AccountTab } from "./tabs";

interface Props {
  profile: AccountProfile | null | undefined;
  name: string;
  actsShared: number | undefined;
  pledged: number | undefined;
  pledgeDone: number | undefined;
  streak: number | undefined;
  joined: number | undefined;
  reached: number | undefined;
  onTab: (tab: AccountTab, anchor?: string) => void;
  onShareAct: () => void;
}

/**
 * The profile head: a bright photo band, the name huge in two weights, "people reached" on solid tag bars with
 * a ribbon behind it, and the other numbers as solid colour tiles.
 */
export default function AccountHeader({ profile, name, actsShared, pledged, pledgeDone, streak, joined, reached, onTab, onShareAct }: Props) {
  const { t } = useLanguage();
  const { c, lang } = useAccountCopy();
  const nf = new Intl.NumberFormat(lang);
  const since = profile?.createdAt ? formatDate(profile.createdAt, lang, { month: "long", year: "numeric" }) : "";
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const rest = words.slice(1).join(" ");

  const role = (() => {
    if (profile?.orgName) return `${t.account.roleGroupLeader} · ${profile.orgName}`;
    switch (profile?.helpRole) {
      case "champion":
        return t.account.roleChampion;
      case "ambassador":
        return t.account.roleAmbassador;
      case "civic":
        return t.account.roleCivic;
      case "volunteer":
        return t.account.roleVolunteer;
      default:
        return null;
    }
  })();

  const hasPledge = (pledged ?? 0) > 0;
  const pct = hasPledge ? Math.min(100, Math.round(((pledgeDone ?? 0) / (pledged ?? 1)) * 100)) : 0;

  return (
    <header className="relative overflow-hidden">
      {/* the photo band, edge to edge */}
      <div className="acc-band">
        <picture>
          <source media="(max-width: 767px)" srcSet={bandSmall} />
          {/* real people: a Pásalo Pa'lante moment at La Perla, San Juan (from the 2025 music video) */}
          <img src={bandLarge} alt="" width={1920} height={1080} />
        </picture>
        <span className="brand-strip absolute inset-x-0 bottom-0" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
      </div>

      <div className="relative mx-auto max-w-[1280px] px-4 md:px-6">
        <button
          type="button"
          onClick={() => onTab("settings")}
          className="absolute end-4 top-3 flex h-11 w-11 items-center justify-center rounded-sm bg-white text-[#0e234b] shadow-[inset_0_0_0_2px_#0e234b] md:hidden"
          aria-label={c.settings}
        >
          <Settings className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_560px] lg:gap-x-10">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            {/* avatar over the photo's edge */}
            <div className="-mt-[52px] mb-1 md:-mt-[68px] md:mb-0">
              {profile === undefined ? (
                <SkeletonBlock className="h-[104px] w-[104px] border-[5px] border-white md:h-[136px] md:w-[136px]" />
              ) : (
                <>
                  <AccountAvatar name={name} url={profile?.avatarUrl} size={104} className="border-[5px] border-white md:hidden" />
                  <AccountAvatar name={name} url={profile?.avatarUrl} size={136} className="hidden border-[5px] border-white md:flex" />
                </>
              )}
            </div>

            <h1 className="acc-name mt-4">
              <span className="acc-name-hello">{c.welcomeBack}</span>
              {first ? (
                <>
                  <span className="hl-heavy">{first}</span>
                  {rest && <span className="hl-light"> {rest}</span>}
                </>
              ) : (
                <SkeletonBlock className="h-16 w-64" />
              )}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14.5px] font-bold text-[#0e234b]">
              {role && (
                <span className="acc-tag acc-tag--gold !text-[13.5px]">
                  <Crown className="h-4 w-4" aria-hidden="true" />
                  {role}
                </span>
              )}
              {profile?.country && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-[18px] w-[18px] text-[#d81b60]" aria-hidden="true" />
                  {profile.country}
                </span>
              )}
              {since && <span className="font-semibold text-[#33415e]">{c.memberSince(since)}</span>}
            </div>
          </div>

          {/* "people reached" on tag bars with the ribbon behind: beside the name on a computer, under it on a phone */}
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-5">
            <ReachTag reached={reached} onOpen={() => onTab("ripple")} />
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:col-start-1 lg:row-start-2 lg:flex lg:self-end">
            <button type="button" onClick={onShareAct} className="acc-btn acc-btn-magenta acc-btn-lg">
              <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
              {c.shareAct}
            </button>
            <button type="button" onClick={() => onTab("invitations")} className="acc-btn acc-btn-line acc-btn-lg">
              <UserPlus className="h-[18px] w-[18px]" aria-hidden="true" />
              {c.invite}
            </button>
          </div>
        </div>

        {/* the numbers, on solid brand colours */}
        <div className="mt-8 grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-[1fr_1.45fr_1fr_1.15fr]">
          <Tile tone="orange" icon={<HandHeart className="h-5 w-5" />} label={c.statActs} onClick={() => onTab("acts")}>
            <Num value={actsShared} nf={nf} />
          </Tile>
          <Tile
            tone="magenta"
            icon={<Target className="h-5 w-5" />}
            label={c.pledgeLabel}
            onClick={() => onTab("overview", "pledge")}
            className="col-span-2 row-start-1 lg:col-span-1 lg:row-start-auto"
          >
            {pledged === undefined ? (
              <SkeletonBlock className="h-12 w-28 !bg-white" />
            ) : hasPledge ? (
              <>
                <span className="flex items-baseline gap-2">
                  <span className="acc-tile-num">{nf.format(pledgeDone ?? 0)}</span>
                  <span className="text-[22px] font-extrabold md:text-[26px]">/ {nf.format(pledged)}</span>
                </span>
                <span
                  className="acc-bigbar mt-3 block !h-[18px] !p-[3px] !shadow-none"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  aria-label={c.pledgeProgress(pledgeDone ?? 0, pledged)}
                >
                  <span style={{ width: `${Math.max(pct, 4)}%` }} />
                </span>
              </>
            ) : (
              <span className="mt-1 text-[22px] font-extrabold leading-tight underline decoration-2 underline-offset-4">{c.pledgeMake}</span>
            )}
          </Tile>
          <Tile tone="gold" icon={<Flame className="h-5 w-5" />} label={c.statStreak} onClick={() => onTab("badges")}>
            <Num value={streak} nf={nf} />
          </Tile>
          <Tile tone="sky" icon={<UserPlus className="h-5 w-5" />} label={c.statJoined} onClick={() => onTab("invitations")} className="col-span-2 lg:col-span-1">
            <Num value={joined} nf={nf} />
          </Tile>
        </div>
      </div>
    </header>
  );
}

function Num({ value, nf }: { value: number | undefined; nf: Intl.NumberFormat }) {
  if (value === undefined) return <SkeletonBlock className="h-12 w-20 !bg-white" />;
  return <span className="acc-tile-num">{nf.format(value)}</span>;
}

function Tile({
  tone,
  icon,
  label,
  onClick,
  children,
  className = "",
}: {
  tone: "orange" | "sky" | "gold" | "magenta";
  icon: ReactNode;
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button type="button" onClick={onClick} className={`acc-tile acc-tile--${tone} justify-between gap-4 p-4 md:p-5 ${className}`}>
      <span className="acc-tile-label flex items-center gap-2">
        <span aria-hidden="true">{icon}</span>
        {label}
      </span>
      <span className="flex flex-col">{children}</span>
    </button>
  );
}

/**
 * The big number on tag bars with a brand ribbon behind it. The ribbon's viewBox is the box's measured size, so it
 * is drawn 1:1: 64 px at its widest on a computer, 40 on a phone, nearly even, with a long tapered tip at each end
 * and one gentle curve. It dips under the tag bars and rises behind them to the upper right, so it never crosses a
 * word, and it sits below the photo, so it never crosses a face.
 */
function ReachTag({ reached, onOpen }: { reached: number | undefined; onOpen: () => void }) {
  const { c, lang } = useAccountCopy();
  const nf = new Intl.NumberFormat(lang);
  const [boxRef, box] = useAccountBoxSize<HTMLDivElement>();
  const wide = !!box && box.h >= 240;
  const anchors: Anchor[] | null = box
    ? wide
      ? [pt(16, box.h * 0.5), pt(box.w * 0.42, box.h * 0.8), pt(box.w - 14, box.h * 0.26)]
      : [pt(10, box.h - 26), pt(box.w - 10, 22)]
    : null;
  return (
    <div ref={boxRef} className="relative h-[150px] w-full lg:h-[270px]">
      {box && anchors && (
        <Ribbon
          anchors={anchors}
          width={box.w}
          height={box.h}
          tone="sun"
          wmin={58}
          wmax={64}
          tip={130}
          px={64}
          pxSmall={40}
          duration={1.4}
          delay={0.3}
          viewAmount={0}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 h-full w-full"
        />
      )}
      <button
        type="button"
        onClick={onOpen}
        className={`group absolute flex flex-col items-start ${wide ? "end-[12%] top-[13%]" : "start-1/2 top-[12%] -translate-x-1/2 rtl:translate-x-1/2"}`}
        aria-label={reached === undefined ? c.statReached : `${nf.format(reached)} ${c.peopleReached(reached)}`}
      >
        {reached === undefined ? (
          <SkeletonBlock className="h-24 w-40" />
        ) : (
          <span className="acc-tagnum bg-[#fdb813] text-[#0e234b] transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true">
            <RollNumber value={reached} locale={lang} />
          </span>
        )}
        <span className="acc-taglabel -mt-0.5 ms-3 -rotate-2 whitespace-nowrap bg-[#00a3e0] text-[#0e234b]" aria-hidden="true">
          {reached === undefined ? c.statReached : c.peopleReached(reached)}
        </span>
      </button>
    </div>
  );
}
