import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CalendarPlus, Check, Clock, ExternalLink, Link2, Play, Radio, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { useScrollToHash } from "@/hooks/useScrollToHash";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { LIVE_END, LIVE_FROM, LIVE_SCHEDULE, isLivePreview, isMasterclassAt, scheduledEntry } from "@/lib/liveBroadcast";
import { trackEvent } from "@/lib/analytics";
import { useLiveStream } from "@/lib/useLiveStream";
import YouTubeQueuePlayer from "@/lib/YouTubeQueuePlayer";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useStoryCopy } from "@/components/redesign/story/copy";
import { RollingNumber, StripLabel } from "@/components/redesign/story/ui";
import { LiveVisual, PledgedBand } from "@/components/redesign/story/live/LiveParts";

// /live: the 11.11.2026 Global Live Broadcast event page. All copy lives in
// the `livePage` namespace of the i18n files; everything else the team may
// need to change is in the constants at the top of this file.

// ---------------------------------------------------------------- the event
// 11:11 AM AST (Puerto Rico, UTC-4, no daylight saving) = 15:11 UTC.
const EVENT_START = Date.parse("2026-11-11T11:11:00-04:00");
// The Heartfulness Masterclasses with Daaji, both at 11:16 AM AST (15:16 UTC).
const MASTERCLASSES = [
  { n: 2, nameKey: "mcCleansing", start: Date.UTC(2026, 10, 12, 15, 16) },
  { n: 3, nameKey: "mcInner", start: Date.UTC(2026, 10, 13, 15, 16) },
] as const;
// The recordings of last 11.11 live on this playlist.
const PLAYLIST_URL = "https://www.youtube.com/playlist?list=PLeJ8gSEkU3Cs";

const YOUTUBE_CHANNEL = "https://www.youtube.com/@passkindnessforward";
const YOUTUBE_LIVE = `${YOUTUBE_CHANNEL}/live`;
const SUBMIT_URL = "https://forms.pasalopalante.com/24hr-global-live";
const LIVE_PAGE_URL = "https://passkindnessforward.com/live";
// The live panel normally asks the live-stream function (YouTube Data API)
// which stream is on air. While that function is not available (it needs a
// YouTube API key), the panel follows LIVE_SCHEDULE in src/lib/liveBroadcast.ts:
// the latest entry whose "from" time has passed, switching for people who are
// already watching when the next one comes up.
const WATCH_LIVE_URL = `https://www.youtube.com/watch?v=${LIVE_SCHEDULE[0].id}`;

// IN TRUTH tracks installs on their side; the UTM tags tell them which of our
// buttons sent the visitor. "content" is the placement.
const intruthUrl = (content: string) =>
  `https://www.intruth.io/?utm_source=pasalopalante&utm_medium=live_page&utm_campaign=1111&utm_content=${content}`;
// Shared links carry the network so GA4 can show which one brings people back.
const shareUrl = (source: string) =>
  `${LIVE_PAGE_URL}?utm_source=${source}&utm_medium=social&utm_campaign=1111_live`;
const MASTERCLASS_URL = "https://heartfulness.org/global/masterclass/";
const HEARTFULNESS_LOGO = "https://primary-assets.heartfulness.org/strapi-assets/Heartfulness_Logo_Blk_Pwd_8f65f0f06c.svg";

// Calendar links for the broadcast.
const toCal = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const HERO_GOOGLE_CAL =
  "https://calendar.google.com/calendar/render?" +
  new URLSearchParams({
    action: "TEMPLATE",
    text: "11.11 Global Live Broadcast",
    dates: `${toCal(EVENT_START)}/${toCal(EVENT_START + 24 * 3600 * 1000)}`,
    details: `Watch live: ${LIVE_PAGE_URL}`,
    location: LIVE_PAGE_URL,
  }).toString();
const HERO_ICS = "/calendar/11-11-global-live-broadcast.ics";

// Time zones in the selector. The visitor's own zone is detected and chosen
// for them; this list is only for looking at another one.
const ZONES: Array<{ id: string; label: string }> = [
  { id: "America/Los_Angeles", label: "PST — Los Angeles" },
  { id: "America/Denver", label: "MST — Denver" },
  { id: "America/Chicago", label: "CST — Chicago" },
  { id: "America/New_York", label: "EST — New York" },
  { id: "America/Puerto_Rico", label: "AST — Puerto Rico" },
  { id: "America/Sao_Paulo", label: "BRT — São Paulo" },
  { id: "Europe/London", label: "GMT — United Kingdom" },
  { id: "Europe/Berlin", label: "CET — Germany" },
  { id: "Africa/Lagos", label: "WAT — Nigeria" },
  { id: "Africa/Johannesburg", label: "SAST — South Africa" },
  { id: "Asia/Dubai", label: "GST — United Arab Emirates" },
  { id: "Asia/Kolkata", label: "IST — India" },
  { id: "Asia/Manila", label: "PHT — Philippines" },
  { id: "Asia/Tokyo", label: "JST — Japan" },
  { id: "Australia/Perth", label: "AWST — Perth" },
  { id: "Australia/Sydney", label: "AEDT — Sydney" },
  { id: "Pacific/Auckland", label: "NZDT — Auckland" },
];

// The rows of the FAQ's "what time is it for me" table.
const FAQ_ZONES = [
  { id: "America/Los_Angeles", label: "zonePacific" },
  { id: "America/New_York", label: "zoneEastern" },
  { id: "America/Puerto_Rico", label: "zonePR" },
  { id: "Europe/London", label: "zoneUK" },
  { id: "Asia/Kolkata", label: "zoneIndia" },
  { id: "Asia/Manila", label: "zonePhil" },
  { id: "Australia/Perth", label: "zonePerth" },
  { id: "Australia/Sydney", label: "zoneSydney" },
] as const;

// -------------------------------------------------------------- time helpers
function makeTime(loc: string) {
  const fmt = (ms: number, timeZone: string, opts: Intl.DateTimeFormatOptions): string => {
    try {
      return new Intl.DateTimeFormat(loc, { timeZone, ...opts }).format(ms);
    } catch {
      return new Intl.DateTimeFormat("en-US", { timeZone: "America/Puerto_Rico", ...opts }).format(ms);
    }
  };
  const timeOf = (ms: number, tz: string) => fmt(ms, tz, { hour: "numeric", minute: "2-digit" });
  const longDay = (ms: number, tz: string) => fmt(ms, tz, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const shortDay = (ms: number, tz: string) => fmt(ms, tz, { weekday: "short", month: "short", day: "numeric" });
  const tzAbbr = (ms: number, tz: string) => {
    // Friendly abbreviations from our own list ("PHT", not Intl's "GMT+8").
    const known = ZONES.find((z) => z.id === tz && z.label.includes(" — "));
    if (known) return known.label.split(" — ")[0];
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" })
        .formatToParts(ms)
        .find((p) => p.type === "timeZoneName")?.value ?? "";
    } catch {
      return "";
    }
  };
  return { fmt, timeOf, longDay, shortDay, tzAbbr };
}

// Fills "{name}" placeholders in a translated string with React nodes (links).
function rich(str: string, map: Record<string, ReactNode>): ReactNode {
  return str.split(/(\{\w+\})/g).map((part, i) => {
    const m = part.match(/^\{(\w+)\}$/);
    return m && m[1] in map ? <Fragment key={i}>{map[m[1]]}</Fragment> : part;
  });
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function cdOf(diff: number) {
  const d = Math.max(0, diff);
  return {
    days: Math.floor(d / 86400000),
    hours: Math.floor((d / 3600000) % 24),
    mins: Math.floor((d / 60000) % 60),
    secs: Math.floor((d / 1000) % 60),
  };
}

const pad = (n: number) => String(Math.max(0, n)).padStart(2, "0");

// ---------------------------------------------------------------- small parts
function Eyebrow({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <p className={`flex items-center gap-2.5 text-sm font-extrabold ${tone === "dark" ? "text-pkf-navy" : "text-pkf-navy"}`}>
      <span className="h-[3px] w-7" style={{ background: tone === "dark" ? "#0e234b" : "#d81b60" }} aria-hidden="true" />
      {children}
    </p>
  );
}

function CountdownTiles({
  diff,
  label,
  labels,
}: {
  diff: number;
  label: string;
  labels: { days: string; hours: string; minutes: string; seconds: string };
}) {
  const cd = cdOf(diff);
  return (
    <div role="timer" aria-label={label} className="flex w-full max-w-xl gap-2.5">
      {(
        [
          [cd.days, labels.days],
          [cd.hours, labels.hours],
          [cd.mins, labels.minutes],
          [cd.secs, labels.seconds],
        ] as const
      ).map(([n, l], i) => (
        <div
          key={l}
          className="min-w-0 flex-1 px-2 py-4 text-center md:py-5"
          style={{ background: ["#00a3e0", "#fdb813", "#f37023", "#d81b60"][i], color: i === 3 ? "#ffffff" : "#0e234b", borderRadius: 6 }}
        >
          <div className="text-4xl font-extrabold tabular-nums leading-none tracking-[-0.03em] md:text-6xl">{pad(n)}</div>
          <div className="mt-2 text-sm font-bold">{l}</div>
        </div>
      ))}
    </div>
  );
}

function ZoneSelect({
  id,
  zones,
  value,
  onChange,
  tone = "light",
  label,
}: {
  id: string;
  label: string;
  zones: Array<{ id: string; label: string }>;
  value: string;
  onChange: (tz: string) => void;
  tone?: "light" | "dark";
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      // 16px on phones, or iPhones zoom the page in when the list opens
      className={`h-11 max-w-full rounded-[4px] border-2 px-3 text-base font-bold outline-none focus-visible:ring-2 focus-visible:ring-pkf-magenta md:text-sm ${
        tone === "dark" ? "border-pkf-navy/25 bg-white text-pkf-navy" : "border-pkf-navy/25 bg-white text-pkf-navy"
      }`}
    >
      {zones.map((z) => (
        <option key={z.id} value={z.id}>
          {z.label}
        </option>
      ))}
    </select>
  );
}

const btnPrimary = "btn-pkf text-base";
const btnOutlineDark =
  "inline-flex h-[52px] items-center justify-center gap-2 rounded-[4px] border-2 border-pkf-navy px-6 text-base font-extrabold text-pkf-navy transition-colors duration-200 hover:bg-pkf-navy hover:text-white";

function DetailRows({ rows, tone = "light" }: { rows: Array<[string, ReactNode]>; tone?: "light" | "dark" }) {
  const line = tone === "dark" ? "border-pkf-navy/20" : "border-pkf-hair";
  const label = "text-pkf-magenta";
  const value = "text-pkf-navy";
  return (
    <dl className="mt-6">
      {rows.map(([k, v]) => (
        <div key={k} className={`flex gap-5 border-b py-4 first:border-t ${line}`}>
          <dt className={`w-[72px] shrink-0 pt-0.5 text-sm font-extrabold ${label}`}>{k}</dt>
          <dd className={`min-w-0 text-sm leading-relaxed md:text-[15px] ${value}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// "Share to social": on phones it opens the native share sheet; elsewhere it
// reveals links to the main networks plus copy-link.
function ShareButton({
  label,
  text,
  title,
  copyLabel,
  copiedLabel,
}: {
  label: string;
  text: string;
  title: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const networks = [
    { name: "Facebook", key: "facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl("facebook"))}` },
    { name: "X", key: "x", href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(shareUrl("x"))}` },
    { name: "WhatsApp", key: "whatsapp", href: `https://wa.me/?text=${enc(`${text} ${shareUrl("whatsapp")}`)}` },
    { name: "LinkedIn", key: "linkedin", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(shareUrl("linkedin"))}` },
  ];

  async function onClick() {
    const touch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    if (touch && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        trackEvent("share_click", { method: "native" });
        await navigator.share({ title, text, url: shareUrl("share_sheet") });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === "AbortError") return;
      }
    }
    setOpen((v) => !v);
  }

  async function copy() {
    try {
      trackEvent("share_click", { method: "copy_link" });
      await navigator.clipboard.writeText(shareUrl("copy_link"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the network links above still work */
    }
  }

  const chip =
    "inline-flex h-9 items-center gap-1.5 rounded-[4px] border-2 border-pkf-navy/25 bg-white px-3.5 text-sm font-bold text-pkf-navy transition-colors hover:border-pkf-navy";

  return (
    <div className="flex flex-col items-start gap-3">
      <button type="button" onClick={onClick} aria-expanded={open} className={btnPrimary}>
        <Share2 size={18} aria-hidden="true" /> {label}
      </button>
      {open && (
        <div className="flex flex-wrap items-center gap-2">
          {networks.map((n) => (
            <a key={n.name} href={n.href} target="_blank" rel="noopener noreferrer" className={chip} onClick={() => trackEvent("share_click", { method: n.key })}>
              {n.name}
            </a>
          ))}
          <button type="button" onClick={copy} className={chip}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
            {copied ? copiedLabel : copyLabel}
          </button>
        </div>
      )}
    </div>
  );
}

const linkCls = "font-bold text-pkf-magenta underline underline-offset-2 hover:text-pkf-navy";

// ------------------------------------------------------------------ the page
export default function LivePage() {
  useScrollToHash();
  const { lang, t } = useLanguage();
  const tx = t.livePage;
  const story = useStoryCopy();
  const reduce = useReducedMotion();
  const { fmt, timeOf, longDay, shortDay, tzAbbr } = useMemo(() => makeTime(lang), [lang]);
  const now = useNow();

  // Visitor's own zone is detected and pre-selected, so nobody has to choose.
  const detected = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Puerto_Rico";
    } catch {
      return "America/Puerto_Rico";
    }
  }, []);
  const zones = useMemo(
    () =>
      ZONES.some((z) => z.id === detected)
        ? ZONES
        : [{ id: detected, label: tx.yourDevice.replace("{zone}", detected.replace(/_/g, " ")) }, ...ZONES],
    [detected, tx.yourDevice],
  );
  const [tz, setTz] = useState(detected);

  // ?preview=live shows the "live now" state, so the team can check it early.
  const forceLive = isLivePreview();
  const phase: "before" | "live" | "ended" = forceLive || (now >= LIVE_FROM && now < LIVE_END) ? "live" : now < LIVE_FROM ? "before" : "ended";
  // Once the stream is up, a second countdown runs below it to the 11:11 AM
  // AST Global Kindness Moment, and disappears when that moment arrives.
  // Which video the live panel shows: asked of the live-stream function
  // (YouTube Data API) so the exact live segment is embedded and swaps by
  // itself. If that lookup is unavailable, fall back to the pinned video.
  const stream = useLiveStream(phase === "live");
  const playerSrc =
    stream.status === "live" && stream.embeddable && stream.videoId
      ? `https://www.youtube.com/embed/${stream.videoId}?autoplay=1&mute=1&rel=0`
      : null;
  const useQueue = stream.status === "error";
  const [endedVideos, setEndedVideos] = useState<string[]>([]);
  const scheduled = scheduledEntry(now, endedVideos);
  const queueVideo = scheduled.id;
  const watchUrl =
    stream.status === "live" && stream.videoId
      ? `https://www.youtube.com/watch?v=${stream.videoId}`
      : useQueue
        ? `https://www.youtube.com/watch?v=${queueVideo}`
        : WATCH_LIVE_URL;
  const streamLoading = stream.status === "loading";
  // One "live_stream_view" per page load once the player is on screen. Not
  // sent for the ?preview=live team check.
  useEffect(() => {
    if (phase === "live" && !streamLoading && !forceLive) trackEvent("live_stream_view", { language: lang, video_id: stream.videoId ?? queueVideo });
  }, [phase, forceLive, lang, streamLoading, stream.videoId, queueVideo]);
  const momentPending = phase === "live" && now < EVENT_START;
  const cdLabels = { days: tx.days, hours: tx.hours, minutes: tx.minutes, seconds: tx.seconds };

  const startsAt = `${timeOf(EVENT_START, tz)} ${tzAbbr(EVENT_START, tz)}`.trim();
  const startsDay = shortDay(EVENT_START, tz);

  return (
    <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
      <SEO
        title={tx.seoTitle}
        description={tx.seoDesc}
        path="/live"
      />
      <Navbar />
      <main>
        {/* ------------------------------------------------------------ hero (Dec 2026: white ground, the broadcast's
            own footage as the photo block, a giant 11:11 whose digits roll into place) */}
        <section id="top" className="relative overflow-hidden bg-white pb-20 pt-[104px] md:pb-28 md:pt-[128px]">
          <div className="relative mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
            <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-8">
              <div className="relative z-10 lg:col-span-6">
                <StripLabel className="mb-5">{tx.heroEyebrow}</StripLabel>
                <p aria-hidden="true" className="font-extrabold leading-[0.9] tracking-[-0.05em] text-pkf-magenta" style={{ fontSize: "clamp(4.6rem, 2rem + 9vw, 10.5rem)" }}>
                  <RollingNumber value={11} suffix=":11" placeholder="11:11" />
                </p>
                <motion.h1
                  className="hl-heavy mt-3 text-pkf-navy"
                  style={{ fontSize: "clamp(1.9rem, 1rem + 2.2vw, 3.1rem)", lineHeight: 1.06, letterSpacing: "-0.03em" }}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, ease: EASE, delay: 0.35 }}
                >
                  {tx.heroTitle}
                </motion.h1>

                <p className="mt-6 inline-flex items-center gap-2.5 text-base font-extrabold text-pkf-navy">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    {phase === "live" && !reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pkf-magenta opacity-60" />}
                    <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${phase === "live" ? "bg-pkf-magenta" : phase === "before" ? "bg-pkf-sky" : "bg-pkf-orange"}`} />
                  </span>
                  {phase === "before" ? tx.cdBefore : phase === "live" ? (isMasterclassAt(now) ? tx.cdMasterclass : tx.cdLive) : tx.cdEnded}
                </p>

                {/* The intro copy gives way to the stream once it is live. One short paragraph only (Simone, 3 Dec). */}
                {phase !== "live" && (
                  <p className="lede mt-4 max-w-[34rem] font-medium text-pkf-navy">{phase === "ended" ? story.live.endedLede : tx.heroIntro1}</p>
                )}

                {phase === "before" && (
                  <div className="mt-7 flex w-full flex-col items-start gap-4">
                    <CountdownTiles diff={EVENT_START - now} label={tx.timerLabel} labels={cdLabels} />
                    {/* Small zone picker right under the countdown. */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-pkf-navy">
                      <Clock size={16} className="shrink-0 text-pkf-magenta" aria-hidden="true" />
                      <span>
                        {tx.heroStarts}{" "}
                        <strong className="font-extrabold">
                          {startsAt}, {startsDay}
                        </strong>
                      </span>
                      <ZoneSelect id="hero-tz" zones={zones} value={tz} onChange={setTz} label={tx.tzAria} />
                    </div>
                  </div>
                )}

                {phase !== "live" && (
                  <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
                    {phase === "ended" ? (
                      <>
                        <a href="/#get-involved-inline" onClick={() => trackEvent("pledge_click", { placement: "hero_after_stream" })} className={btnPrimary}>
                          {t.navbar.makePledge}
                        </a>
                        <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("view_recording_click")} className={btnOutlineDark}>
                          <Play size={18} aria-hidden="true" /> {tx.viewRecording}
                        </a>
                      </>
                    ) : (
                      <a href={HERO_GOOGLE_CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("add_to_calendar_click", { placement: "hero" })} className={btnPrimary}>
                        <CalendarPlus size={18} aria-hidden="true" /> {tx.addCal}
                      </a>
                    )}
                  </div>
                )}
                {phase === "before" && (
                  <a href={HERO_ICS} onClick={() => trackEvent("add_to_calendar_click", { placement: "hero_apple_outlook" })} className="mt-3 inline-block text-sm font-bold text-pkf-navy underline underline-offset-2 hover:text-pkf-magenta">
                    {tx.appleOutlook}
                  </a>
                )}
              </div>
              <div className="lg:col-span-6">
                <LiveVisual />
              </div>
            </div>

            {/* The live panel appears from LIVE_FROM on. */}
            {phase === "live" && (
              <div id="live" className="mt-12 w-full scroll-mt-28 overflow-hidden rounded-[6px] bg-white text-start shadow-[0_0_0_1px_#dcecf5,0_40px_70px_-40px_rgba(14,35,75,0.7)]">
                <div className="flex items-center gap-2.5 bg-pkf-magenta px-5 py-3 text-sm font-extrabold text-white">
                  <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
                  {tx.livePanel}
                </div>
                {streamLoading ? (
                  <div className="aspect-video w-full bg-black" aria-busy="true" />
                ) : useQueue ? (
                  <YouTubeQueuePlayer
                    videoId={queueVideo}
                    loop={!!scheduled.loop}
                    onEnded={(id) => setEndedVideos((prev) => (prev.includes(id) ? prev : [...prev, id]))}
                    title="11.11 Global Live Broadcast"
                    blockedText={tx.liveStreaming}
                    watchLabel={tx.watchLive}
                  />
                ) : playerSrc ? (
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      key={playerSrc}
                      src={playerSrc}
                      title="11.11 Global Live Broadcast"
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
                    <Radio size={36} className="text-pkf-magenta" aria-hidden="true" />
                    <p className="max-w-md text-base font-semibold leading-relaxed text-pkf-navy">
                      {tx.liveStreaming}
                    </p>
                    <a href={watchUrl} target="_blank" rel="noopener noreferrer" className={btnPrimary}>
                      <Play size={18} aria-hidden="true" /> {tx.watchLive}
                    </a>
                  </div>
                )}
                <div className="flex flex-col items-start gap-3 border-t border-pkf-hair px-5 py-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <ShareButton
                      label={tx.shareButton}
                      text={tx.shareText}
                      title={tx.heroTitle}
                      copyLabel={tx.copyLink}
                      copiedLabel={tx.linkCopied}
                    />
                    <a
                      href={intruthUrl("live_player")}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("intruth_app_click", { placement: "live_player" })}
                      className={btnOutlineDark}
                    >
                      {tx.getIntruthApp} <ExternalLink size={16} aria-hidden="true" />
                    </a>
                  </div>
                  {(playerSrc || useQueue) && (
                    <a
                      href={watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("watch_on_youtube_click", { placement: "live_player" })}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-pkf-navy underline underline-offset-4 hover:text-pkf-magenta"
                    >
                      <Play size={14} aria-hidden="true" /> {tx.watchLive}
                    </a>
                  )}
                </div>
              </div>
            )}

            {momentPending && (
              <div className="mt-10 flex w-full flex-col items-start gap-5">
                <p className="text-base font-extrabold text-pkf-navy">{tx.kmCountdown}</p>
                <CountdownTiles diff={EVENT_START - now} label={tx.kmCountdown} labels={cdLabels} />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-pkf-navy">
                  <Clock size={16} className="shrink-0 text-pkf-magenta" aria-hidden="true" />
                  <span>
                    {tx.heroStarts}{" "}
                    <strong className="font-extrabold">
                      {startsAt}, {startsDay}
                    </strong>
                  </span>
                  <ZoneSelect id="hero-tz" zones={zones} value={tz} onChange={setTz} label={tx.tzAria} />
                </div>
              </div>
            )}

          </div>
        </section>

        {/* the live count of acts pledged this season, rolling (Simone: "put the live acts counter") */}
        <PledgedBand />

        {/* ------------------------------------------- Masterclasses with Daaji */}
        <section id="masterclass" className="scroll-mt-24 bg-white">
          <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28 lg:px-14">
            <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
              <div>
                <Eyebrow>{tx.mcEyebrow}</Eyebrow>
                <h2 className="display-md mt-4 text-pkf-navy hl-heavy">{tx.mcTitle}</h2>
                <p className="mt-5 text-base font-medium leading-relaxed text-pkf-navy md:text-lg">
                  <strong className="font-bold">{tx.daajiLead}</strong>{" "}
                  <a
                    href={MASTERCLASS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent("masterclass_register_click", { placement: "masterclass_text" })}
                    className="font-bold text-pkf-magenta underline underline-offset-2"
                  >
                    heartfulness.org/global/masterclass
                  </a>
                </p>
                <p className="mt-3 text-base font-bold leading-relaxed text-pkf-navy md:text-lg">{tx.daajiThen}</p>
                <p className="mt-3 text-base font-medium leading-relaxed text-pkf-navy/85 md:text-lg">{tx.daajiIntro}</p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <a
                    href={MASTERCLASS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent("masterclass_register_click", { placement: "masterclass_section" })}
                    className={btnPrimary}
                  >
                    {tx.daajiRegister} <ExternalLink size={16} aria-hidden="true" />
                  </a>
                  <label htmlFor="mc-tz" className="sr-only">
                    {tx.yourTimeZone}
                  </label>
                  <ZoneSelect id="mc-tz" zones={zones} value={tz} onChange={setTz} label={tx.tzAria} />
                </div>
              </div>
              <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {MASTERCLASSES.map((m, i) => (
                  <article key={m.n} className="p-6 text-pkf-navy md:p-7" style={{ background: ["#00a3e0", "#fdb813", "#39b54a"][i % 3], borderRadius: 6 }}>
                    <p className="text-sm font-extrabold">{tx.mcNumbered.replace("{n}", String(m.n))}</p>
                    <h3 className="mt-1 text-2xl font-extrabold tracking-[-0.02em]">{tx[m.nameKey]}</h3>
                    <p className="mt-4 text-sm font-bold">{longDay(m.start, tz)}</p>
                    <p className="text-4xl font-extrabold tabular-nums tracking-[-0.03em]">
                      {timeOf(m.start, tz)} <span className="text-base font-bold">{tzAbbr(m.start, tz)}</span>
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------ what's happening */}
        <section id="happening" className="scroll-mt-24 border-t-2 border-pkf-navy/10 bg-white">
          <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28 lg:px-14">
            <div className="flex max-w-2xl flex-col gap-4">
              <Eyebrow>{tx.happeningEyebrow}</Eyebrow>
              <h2 className="display-md mt-4 text-pkf-navy hl-heavy">
                {tx.happeningTitle}
              </h2>
              <p className="text-base font-medium leading-relaxed text-pkf-navy md:text-lg">
                {tx.happeningBody}
              </p>
              <div className="mt-2">
                <a
                  href={PLAYLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("watch_recording_click", { placement: "happened_section" })}
                  className={btnPrimary}
                >
                  <Play size={18} aria-hidden="true" /> {tx.watchRecording}
                </a>
              </div>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {[
                { n: 1, time: tx.act1Time, place: tx.act1Place, title: tx.act1Title, body: tx.act1Body, bar: "#00a3e0" },
                { n: 2, time: tx.act2Time, place: tx.act2Place, title: tx.act2Title, body: tx.act2Body, bar: "#f37023" },
                { n: 3, time: tx.act3Time, place: tx.act3Place, title: tx.act3Title, body: tx.act3Body, bar: "#fdb813" },
              ].map((c) => (
                <motion.article
                  key={c.n}
                  className="flex flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_24px_44px_-34px_rgba(14,35,75,0.6)]"
                  initial={reduce ? false : { opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                  transition={{ duration: 0.7, ease: EASE, delay: c.n * 0.1 }}
                >
                  <div className="flex items-end justify-between gap-3 px-7 pb-5 pt-6" style={{ background: c.bar }}>
                    <p className="text-3xl font-extrabold leading-tight tracking-[-0.02em] text-pkf-navy">{c.time}</p>
                    <span className="text-5xl font-extrabold leading-none text-white/70" aria-hidden="true">{c.n}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-7">
                    <p className="text-sm font-extrabold text-pkf-magenta">{c.place}</p>
                    <h3 className="text-xl font-extrabold leading-snug text-pkf-navy">{c.title}</h3>
                    <p className="text-base font-medium leading-relaxed text-pkf-navy/85">{c.body}</p>
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="mt-14">
              <h3 className="text-2xl font-extrabold tracking-[-0.02em] text-pkf-navy">{tx.glanceTitle}</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  { href: "#happening", top: tx.g1Top, title: tx.g1Title, body: tx.g1Body },
                  { href: PLAYLIST_URL, top: tx.g2Top, title: tx.g2Title, body: tx.g2Body },
                  { href: "#happening", top: tx.g3Top, title: tx.g3Title, body: tx.g3Body },
                  { href: PLAYLIST_URL, top: tx.g4Top, title: tx.g4Title, body: tx.g4Body },
                  { href: "#happening", top: tx.g5Top, title: tx.g5Title, body: tx.g5Body },
                ].map((g) => (
                  <a key={g.title} href={g.href} {...(g.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer", onClick: () => trackEvent("watch_recording_click", { placement: "glance_tile" }) } : {})} className="group flex flex-col gap-1.5 rounded-[6px] bg-white px-5 py-4 shadow-[0_0_0_1px_#dcecf5] transition-shadow hover:shadow-[0_0_0_2px_#d81b60]">
                    <span className="text-sm font-extrabold text-pkf-magenta">{g.top}</span>
                    <span className="text-base font-extrabold text-pkf-navy">{g.title}</span>
                    <span className="text-base font-medium leading-snug text-pkf-navy/80 lg:text-sm">{g.body}</span>
                  </a>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-[6px] bg-pkf-magenta px-6 py-6 text-white">
                <div>
                  <p className="text-sm font-extrabold">{tx.seasonLabel}</p>
                  <p className="text-2xl font-extrabold tracking-[-0.02em]">{tx.seasonDates}</p>
                </div>
                <p className="min-w-0 flex-1 basis-72 text-base font-semibold leading-relaxed">
                  {tx.seasonBody}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ partners */}
        <section id="partners" className="scroll-mt-24 border-t-2 border-pkf-navy/10 bg-white">
          <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28 lg:px-14">
            <div className="flex max-w-2xl flex-col gap-4">
              <Eyebrow>{tx.partnersEyebrow}</Eyebrow>
              <h2 className="display-md mt-4 text-pkf-navy hl-heavy">
                {tx.partnersTitle}
              </h2>
            </div>
            {(
              [
                [
                  tx.partnerGroupStrategic,
                  [
                    { name: "Te Amo PR", src: "/partners/nonprofits_te-amo-pr.png", wide: true },
                    { name: "Heartfulness", src: HEARTFULNESS_LOGO, wide: true },
                    { name: "Yoga Vidya", src: "/partners/faith-based_yoga-vidya.jpg", wide: false },
                  ],
                ],
                [
                  tx.partnerGroupBroadcast,
                  [
                    { name: "HeartMath Institute", src: "/partners/nonprofits_hmi-logo.png", wide: true },
                    { name: "AWAKEN", src: "/partners/corporate_awaken---michael-krauss.jpg", wide: false },
                    { name: "InTruth", src: "/partners/corporate_intruth.svg", wide: true },
                  ],
                ],
              ] as const
            ).map(([group, partners]) => (
              <div key={group} className="mt-10">
                <h3 className="text-lg font-extrabold text-pkf-navy">{group}</h3>
                <div className="mt-4 grid grid-cols-3 gap-3 md:gap-5">
                  {partners.map((p) => (
                    <article key={p.name} className="flex items-center justify-center rounded-[6px] bg-white p-3 shadow-[0_0_0_1px_#dcecf5] sm:p-5 md:p-6">
                      <div className="flex h-20 items-center justify-center md:h-28">
                        <img
                          src={p.src}
                          alt={tx.logoAlt.replace("{name}", p.name)}
                          loading="lazy"
                          className={p.wide ? "h-auto w-full max-w-[170px]" : "h-16 w-16 rounded-[4px] object-cover md:h-28 md:w-28"}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
            <p className="mt-8">
              <Link to="/partners" className="inline-flex min-h-[44px] items-center text-base font-extrabold text-pkf-navy underline decoration-pkf-magenta decoration-2 underline-offset-4 hover:text-pkf-magenta">
                {tx.partnersLink}
              </Link>
            </p>
          </div>
        </section>

        {/* ------------------------------------------------------- IN TRUTH */}
        <section id="intruth" className="scroll-mt-24 bg-pkf-sky text-pkf-navy">
          <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-24 lg:px-14">
            <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <Eyebrow tone="dark">{tx.intruthEyebrow}</Eyebrow>
                <h2 className="display-md hl-heavy mt-4">{tx.intruthTitle}</h2>
                <p className="mt-4 text-base font-medium leading-relaxed md:text-lg">
                  {rich(tx.intruthBody1, {
                    valence: <strong className="font-extrabold">{tx.intruthValence}</strong>,
                    arousal: <strong className="font-extrabold">{tx.intruthArousal}</strong>,
                  })}
                </p>
                <p className="mt-3 text-base font-medium leading-relaxed md:text-lg">{tx.intruthBody2}</p>
              </div>
              <span className="inline-flex shrink-0 items-center justify-center rounded-[6px] bg-white px-10 py-8">
                <img src="/partners/corporate_intruth.svg" alt={tx.logoAlt.replace("{name}", "IN TRUTH")} loading="lazy" className="h-auto w-40 md:w-52" />
              </span>
            </div>

            <ol className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
              {(
                [
                  [tx.intruthS1T, tx.intruthS1B, "#00a3e0"],
                  [tx.intruthS2T, tx.intruthS2B, "#f37023"],
                  [tx.intruthS3T, tx.intruthS3B, "#fdb813"],
                  [tx.intruthS4T, tx.intruthS4B, "#d81b60"],
                ] as const
              ).map(([title, body, color], i) => (
                <li key={title} className="flex flex-col gap-2.5 rounded-[6px] bg-white p-4 sm:gap-3 sm:p-6">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-[4px] text-base font-extrabold"
                    style={{ background: color, color: color === "#d81b60" ? "#ffffff" : "#0e234b" }}
                  >
                    {i + 1}
                  </span>
                  <h3 className="text-base font-extrabold leading-snug sm:text-lg">{title}</h3>
                  <p className="text-base font-medium leading-relaxed text-pkf-navy/85 lg:text-sm">{body}</p>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-[6px] bg-pkf-gold px-6 py-6 text-pkf-navy sm:flex-row sm:items-center md:px-8">
              <p className="text-2xl font-extrabold leading-tight tracking-[-0.02em] md:text-3xl">{tx.intruthCta}</p>
              <a href={intruthUrl("intruth_section")} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("intruth_app_click", { placement: "intruth_section" })} className={`${btnPrimary} shrink-0`}>
                {tx.intruthButton}
              </a>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ FAQ */}
        <section id="faq" className="scroll-mt-24 bg-white">
          <div className="mx-auto max-w-3xl px-5 py-20 md:px-10 md:py-28">
            <Eyebrow>{tx.faqEyebrow}</Eyebrow>
            <h2 className="display-md mt-4 text-pkf-navy hl-heavy">{tx.faqTitle}</h2>
            <div className="mt-8 flex flex-col">
              {(
                [
                  [tx.q1, <p key="a">{tx.a1}</p>],
                  [
                    tx.q2,
                    <div key="a" className="flex flex-col gap-4">
                      <p>{tx.a2a}</p>
                      <ul className="overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5]">
                        {FAQ_ZONES.map((z) => (
                          <li key={z.id} className="flex items-center justify-between gap-4 border-b border-pkf-hair px-4 py-2.5 text-sm last:border-b-0">
                            <span className="font-bold text-pkf-navy">{tx[z.label]}</span>
                            <span className="whitespace-nowrap font-semibold tabular-nums text-pkf-navy/80">
                              {timeOf(EVENT_START, z.id)} · {fmt(EVENT_START, z.id, { month: "short", day: "numeric" })}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p>
                        {rich(tx.a2b, {
                          link: (
                            <a href="https://www.worldtimebuddy.com/" target="_blank" rel="noopener noreferrer" className={linkCls}>
                              World Time Buddy
                            </a>
                          ),
                        })}
                      </p>
                    </div>,
                  ],
                  [tx.q3, <p key="a">{tx.a3}</p>],
                  [
                    tx.q4,
                    <p key="a">
                      {rich(tx.a4, {
                        link: (
                          <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer" className={linkCls}>
                            youtube.com/@passkindnessforward
                          </a>
                        ),
                      })}
                    </p>,
                  ],
                  [
                    tx.q5,
                    <p key="a">
                      {rich(tx.a5, {
                        facebook: (
                          <a href="https://facebook.com/passkindnessforward" target="_blank" rel="noopener noreferrer" className={linkCls}>
                            Facebook
                          </a>
                        ),
                        youtube: (
                          <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer" className={linkCls}>
                            YouTube
                          </a>
                        ),
                        site: (
                          <a href={LIVE_PAGE_URL} className={linkCls}>
                            passkindnessforward.com/live
                          </a>
                        ),
                      })}
                    </p>,
                  ],
                  [tx.q6, <p key="a">{tx.a6}</p>],
                  [
                    tx.q7,
                    <p key="a">
                      {rich(tx.a7, {
                        link: (
                          <a href={SUBMIT_URL} target="_blank" rel="noopener noreferrer" className={linkCls}>
                            {tx.a7Link}
                          </a>
                        ),
                      })}
                    </p>,
                  ],
                  [tx.q8, <p key="a">{tx.a8}</p>],
                  [tx.q9, <p key="a">{tx.a9}</p>],
                  [
                    tx.q10,
                    <p key="a">
                      {rich(tx.a10, {
                        link: (
                          <a href="/#get-involved-inline" className={linkCls}>
                            {tx.a10Link}
                          </a>
                        ),
                      })}
                    </p>,
                  ],
                  [
                    tx.q11,
                    <p key="a">
                      {rich(tx.a11, {
                        link: (
                          <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer" className={linkCls}>
                            {tx.youtubeChannel}
                          </a>
                        ),
                      })}
                    </p>,
                  ],
                ] as Array<[string, ReactNode]>
              ).map(([q, a]) => (
                <details key={q} className="group border-b-2 border-pkf-navy/15 open:border-pkf-magenta">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-start text-base font-extrabold leading-snug text-pkf-navy md:text-lg [&::-webkit-details-marker]:hidden">
                    {q}
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-pkf-sky text-xl font-extrabold leading-none text-pkf-navy transition-transform duration-300 group-open:rotate-45 group-open:bg-pkf-magenta group-open:text-white"
                    >
                      +
                    </span>
                  </summary>
                  <div className="pb-6 text-base font-medium leading-relaxed text-pkf-navy/85">{a}</div>
                </details>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a href={HERO_GOOGLE_CAL} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("add_to_calendar_click", { placement: "faq" })} className={btnPrimary}>
                <CalendarPlus size={18} aria-hidden="true" /> {tx.addCal}
              </a>
              <a href="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-base font-extrabold text-pkf-navy underline decoration-pkf-magenta decoration-2 underline-offset-4 hover:text-pkf-magenta">
                {tx.joinMovement}
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ScrollToTop />
    </div>
  );
}
