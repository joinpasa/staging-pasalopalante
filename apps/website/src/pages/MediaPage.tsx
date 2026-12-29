import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode, type RefObject } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Facebook,
  Instagram,
  Linkedin,
  Mic,
  Newspaper,
  Play,
  Radio,
  Twitter,
  Youtube,
} from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { MEDIA_EVENT_INFO, mediaSummary, type MediaEventInfo, type MediaItem } from "@/data/mediaCoverage";
import { staticMediaCoverage, useMediaCoverage, type OutletRef } from "@/hooks/useMediaCoverage";
import { outletLogo, splitOutlet } from "@/data/outletLogos";
import { socialThumb } from "@/data/socialThumbs";
import { loadFacebookSdk, loadInstagramEmbed, loadTwitterWidgets } from "@/lib/socialEmbeds";
import { SmoothScroll } from "@/lib/motion";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import { useStoryCopy, type StoryCopy } from "@/components/redesign/story/copy";
import { FIELD } from "@/components/redesign/story/ui";
import { MediaClose, MediaHero, MediaLogos, MediaNumbers, PressKit } from "@/components/redesign/story/media/MediaParts";
import CardSlider from "@/components/redesign/story/media/CardSlider";
import Interviews from "@/components/redesign/story/media/Interviews";
import { COUNTRIES, outletCountry, type CountryKey } from "@/data/outletCountries";
import { extractYouTubeId, interviewCountry } from "@/lib/youtube";

// /media: 2025 Pásalo Pa'lante press coverage. Shown on both
// pasalopalante.com and passkindnessforward.com (shared build — see
// apps/website/index.html) since Pass Kindness Forward uses this coverage
// too, even though the record itself is Puerto Rico–specific — copy below
// is kept brand-neutral for that reason, no on-page explanation needed.
//
// Content comes from the PKF_Media Google Sheet (via useMediaCoverage);
// the hardcoded lists in data/mediaCoverage.ts are the fallback while it
// loads or if the read fails.

const ICONS: Record<MediaItem["type"], typeof Newspaper> = {
  article: Newspaper,
  youtube: Youtube,
  facebook: Facebook,
  instagram: Instagram,
  x: Twitter,
  linkedin: Linkedin,
  spotify: Mic,
};

/** A card renderer in a coverage grid; `index` picks its colour when it has no picture. */
type CardProps = { item: MediaItem; index?: number };

/* Bright fields for cards and chapter openers with no picture. Navy type passes contrast on every one (5.3:1 or more),
 * so magenta, which needs white type, is left out. */
const CARD_FIELDS: string[] = [FIELD.sky, FIELD.orange, FIELD.gold, FIELD.green, FIELD.coral];
const fieldFor = (i = 0) => CARD_FIELDS[((i % CARD_FIELDS.length) + CARD_FIELDS.length) % CARD_FIELDS.length];

function domainOf(url: string, fallback: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return fallback;
  }
}

/** "Read it", "Watch it" or "Listen to it", by what the link opens. */
function actionLabel(item: MediaItem, m: StoryCopy["media"]): string {
  if (item.type === "spotify") return m.listenIt;
  if (item.type === "youtube" || /\/(reels?|videos|share\/v|live)\//.test(item.url)) return m.watchIt;
  return m.readIt;
}

/** The link at the foot of every card, pinned to the bottom so a row of cards lines up. */
function CardAction({ label }: { label: string }) {
  return (
    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-base font-extrabold text-pkf-magenta decoration-2 underline-offset-4 group-hover:underline">
      {label}
      <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </span>
  );
}

function MediaCard({ item }: CardProps) {
  const Icon = ICONS[item.type];
  const m = useStoryCopy().media;
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_#0e234b,0_24px_44px_-30px_rgba(14,35,75,0.55)]"
    >
      {item.imageUrl && (
        <div className="aspect-video w-full overflow-hidden bg-pkf-sky-wash">
          {/* whole picture, never cropped (Simone, 3 Dec) */}
          <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-contain" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-center gap-2 text-pkf-navy">
          <Icon size={16} className="shrink-0" aria-hidden="true" />
          <span className="text-sm font-extrabold">{item.outlet}</span>
        </div>
        {item.title && <p className="line-clamp-3 text-[1.05rem] font-bold leading-snug text-pkf-navy">{item.title}</p>}
        {item.note && <p className="line-clamp-2 text-base leading-snug text-pkf-navy/80">{item.note}</p>}
        <CardAction label={actionLabel(item, m)} />
      </div>
    </a>
  );
}

/**
 * Articles and Digital Press. With a picture: the picture whole in a fixed 16:9 frame (the team's images carry the
 * outlet's own branding), then the outlet, the headline (three lines at most), a short summary and "Read it" pinned to
 * the foot, so every card in a row ends at the same line. With no picture: the whole card is a bright field with the
 * headline set large in navy, the outlet and its address, and the same link at the foot (Simone, 9 Dec: cards without a
 * thumbnail "don't look good and are not aligned").
 */
function PressCard({ item, colour, className = "" }: { item: MediaItem; colour: string; className?: string }) {
  const { lang } = useLanguage();
  const m = useStoryCopy().media;
  const domain = domainOf(item.url, item.outlet);
  // a row with no headline (a sheet field left blank) shows the outlet's name instead, so a card never looks empty
  const headline = item.title || item.outlet;
  const description = item.description ? (lang === "es" ? item.description.es : item.description.en) : undefined;
  const base =
    "group flex h-full flex-col overflow-hidden rounded-[6px] transition-shadow duration-300 hover:shadow-[0_0_0_2px_#0e234b,0_24px_44px_-30px_rgba(14,35,75,0.55)]";

  if (!item.imageUrl) {
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} min-h-[18rem] p-6 text-pkf-navy shadow-[0_20px_40px_-32px_rgba(14,35,75,0.5)] ${className}`}
        style={{ background: colour }}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-white text-pkf-navy" style={{ borderRadius: 4 }} aria-hidden="true">
          <Newspaper size={20} />
        </span>
        <p className="mt-5 line-clamp-6 text-[1.4rem] font-extrabold leading-[1.15] tracking-[-0.02em] md:text-[1.55rem]">{headline}</p>
        <div className="mt-auto pt-6">
          <p className="text-base font-extrabold leading-tight">{item.outlet}</p>
          <p className="mt-0.5 truncate text-base font-semibold">{domain}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 text-base font-extrabold underline decoration-2 underline-offset-4">
            {m.readIt}
            <ArrowUpRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </a>
    );
  }

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${base} bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)] ${className}`}
    >
      <div className="aspect-video w-full shrink-0 overflow-hidden bg-pkf-sky-wash">
        {/* whole picture, never cropped (Simone, 3 Dec) */}
        <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-contain" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-2 text-base font-extrabold text-pkf-navy">
          <span className="h-2 w-2 shrink-0" style={{ background: colour, borderRadius: 1 }} aria-hidden="true" />
          <span className="truncate">{item.outlet}</span>
        </p>
        <p className="mt-2 line-clamp-3 text-[1.08rem] font-extrabold leading-snug text-pkf-navy">{headline}</p>
        {description && <p className="mt-2 line-clamp-3 text-base font-medium leading-relaxed text-pkf-navy/80">{description}</p>}
        <CardAction label={m.readIt} />
      </div>
    </a>
  );
}

/**
 * A video or podcast card: the full 16:9 thumbnail on top with a play button, then outlet, title and summary. Links out
 * to the source rather than playing inline. YouTube's hqdefault is 4:3 with black bars, so it sits in a 16:9 frame that
 * trims exactly the bars and nothing of the picture (Simone, 3 Dec: thumbnails "show properly and not cut off").
 */
function VideoEmbedCard({ item, index = 0 }: CardProps) {
  const { lang } = useLanguage();
  const m = useStoryCopy().media;
  const description = item.description ? (lang === "es" ? item.description.es : item.description.en) : undefined;
  const videoId = item.type === "youtube" ? extractYouTubeId(item.url) : null;
  const thumbnailUrl = item.imageUrl ?? (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null);
  const { account } = splitSocialLabel(item.outlet);
  const Icon = ICONS[item.type];

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_#0e234b,0_24px_44px_-30px_rgba(14,35,75,0.55)]"
    >
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-pkf-sky-wash">
        {thumbnailUrl ? (
          // YouTube's own hqdefault frame is 4:3 with black bars baked in, so only that one is trimmed to 16:9;
          // a picture the team supplied is shown whole
          <img
            src={thumbnailUrl}
            alt=""
            loading="lazy"
            className={`h-full w-full ${item.imageUrl ? "object-contain" : "object-cover"}`}
          />
        ) : (
          // no picture (a podcast): the show's name set large on a bright field, with the platform's mark
          <div className="flex h-full w-full flex-col justify-between p-5 text-pkf-navy md:p-6" style={{ background: fieldFor(index + 1) }}>
            <span className="flex h-10 w-10 items-center justify-center bg-white" style={{ borderRadius: 4 }} aria-hidden="true">
              <Icon size={20} />
            </span>
            <span className="line-clamp-2 pe-16 text-[1.6rem] font-extrabold leading-[1.08] tracking-[-0.02em] md:text-[2rem]">{account}</span>
          </div>
        )}
        <span className={`absolute flex ${thumbnailUrl ? "inset-0 items-center justify-center" : "bottom-5 end-5 md:bottom-6 md:end-6"}`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-pkf-magenta shadow-[0_12px_24px_-12px_rgba(14,35,75,0.7)] transition-transform duration-200 group-hover:scale-110">
            <Play size={22} className="ms-0.5 fill-white text-white" />
          </span>
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <p className="flex items-center gap-2 text-base font-extrabold text-pkf-navy">
          <Icon size={15} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{account}</span>
        </p>
        {item.title && <p className="mt-2 line-clamp-3 text-[1.08rem] font-extrabold leading-snug text-pkf-navy">{item.title}</p>}
        {(description || item.note) && (
          <p className="mt-2 line-clamp-3 text-base font-medium leading-relaxed text-pkf-navy/80">{description ?? item.note}</p>
        )}
        <CardAction label={actionLabel(item, m)} />
      </div>
    </a>
  );
}

const EMBED_WIDTH = 340;

/** Facebook's own "fb-video" plugin covers reels too — detected from the
 * URL shape, since the report doesn't separately flag which links are
 * video vs. a plain post. */
function isFacebookVideoUrl(url: string): boolean {
  return /\/(reel|share\/v|videos)\//.test(url);
}

function extractLinkedInUrn(url: string): string | null {
  const match = url.match(/\/update\/(urn:li:activity:\d+)/);
  return match ? match[1] : null;
}

// Same icon+outlet header every other card on this page uses, plus a
// working link out to the original post — so a card still shows something
// useful (not an empty box) if its embed script is blocked, which is
// common for Facebook/Instagram/X specifically (ad blockers target them
// by name far more often than YouTube or Spotify).
function EmbedShell({ item, children }: { item: MediaItem; children: ReactNode }) {
  const Icon = ICONS[item.type];
  return (
    <div className="flex flex-col gap-2 rounded-[6px] bg-white p-4 shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-pkf-navy">
          <Icon size={16} className="shrink-0" />
          <span className="text-sm font-bold text-pkf-orange">{item.outlet}</span>
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open original post from ${item.outlet} (opens in a new tab)`}
        >
          <ExternalLink size={14} className="shrink-0 text-pkf-navy/50 transition-colors hover:text-pkf-magenta" />
        </a>
      </div>
      {item.title && <p className="text-[0.98rem] font-bold leading-snug text-pkf-navy">{item.title}</p>}
      {item.note && <p className="text-base leading-snug text-pkf-navy/80">{item.note}</p>}
      <div className="flex justify-center overflow-hidden rounded-[4px]">{children}</div>
    </div>
  );
}

function FacebookEmbed({ item }: { item: MediaItem }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    loadFacebookSdk().then(() => window.FB?.XFBML.parse(ref.current ?? undefined));
  }, []);
  return (
    <div ref={ref}>
      <EmbedShell item={item}>
        {isFacebookVideoUrl(item.url) ? (
          <div className="fb-video" data-href={item.url} data-width={EMBED_WIDTH} data-show-text="false" />
        ) : (
          <div className="fb-post" data-href={item.url} data-width={EMBED_WIDTH} />
        )}
      </EmbedShell>
    </div>
  );
}

function InstagramEmbed({ item }: { item: MediaItem }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    loadInstagramEmbed().then(() => window.instgrm?.Embeds.process());
  }, []);
  return (
    <div ref={ref}>
      <EmbedShell item={item}>
        <blockquote
          className="instagram-media"
          data-instgrm-permalink={item.url}
          data-instgrm-version="14"
          style={{ margin: 0, width: "100%", maxWidth: EMBED_WIDTH }}
        />
      </EmbedShell>
    </div>
  );
}

function TwitterEmbed({ item }: { item: MediaItem }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    loadTwitterWidgets().then(() => window.twttr?.widgets.load(ref.current ?? undefined));
  }, []);
  return (
    <div ref={ref}>
      <EmbedShell item={item}>
        <blockquote className="twitter-tweet">
          <a href={item.url}>{item.note ?? item.outlet}</a>
        </blockquote>
      </EmbedShell>
    </div>
  );
}

function LinkedInEmbed({ item }: { item: MediaItem }) {
  const urn = extractLinkedInUrn(item.url);
  if (!urn) return <MediaCard item={item} />;
  return (
    <EmbedShell item={item}>
      <iframe
        title={item.outlet}
        src={`https://www.linkedin.com/embed/feed/update/${urn}`}
        height={400}
        width="100%"
        style={{ border: 0, maxWidth: EMBED_WIDTH }}
        allowFullScreen
      />
    </EmbedShell>
  );
}

const PLATFORM_NAMES: Partial<Record<MediaItem["type"], string>> = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  spotify: "Spotify",
};

/** "Pelota Dura (Instagram reel)" → account "Pelota Dura", kind "Instagram reel". */
function splitSocialLabel(outlet: string): { account: string; kind?: string } {
  const m = outlet.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  return m ? { account: m[1], kind: m[2] } : { account: outlet };
}

/** Just the platform's own embed markup, with no card around it, plus the call that renders it. */
function EmbedBody({ item }: { item: MediaItem }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current ?? undefined;
    if (item.type === "facebook") loadFacebookSdk().then(() => window.FB?.XFBML.parse(node));
    else if (item.type === "instagram") loadInstagramEmbed().then(() => window.instgrm?.Embeds.process());
    else if (item.type === "x") loadTwitterWidgets().then(() => window.twttr?.widgets.load(node));
  }, [item.type]);
  const urn = item.type === "linkedin" ? extractLinkedInUrn(item.url) : null;
  return (
    <div ref={ref} className="flex w-full justify-center">
      {item.type === "facebook" &&
        (isFacebookVideoUrl(item.url) ? (
          <div className="fb-video" data-href={item.url} data-width={EMBED_WIDTH} data-show-text="false" />
        ) : (
          <div className="fb-post" data-href={item.url} data-width={EMBED_WIDTH} />
        ))}
      {item.type === "instagram" && (
        <blockquote
          className="instagram-media"
          data-instgrm-permalink={item.url}
          data-instgrm-version="14"
          style={{ margin: 0, width: "100%", maxWidth: EMBED_WIDTH, minWidth: 0, border: 0 }}
        />
      )}
      {item.type === "x" && (
        // hidden until X's script swaps it for the real post (its raw text would otherwise sit on the panel)
        <blockquote className="twitter-tweet" data-dnt="true" style={{ visibility: "hidden", margin: 0 }}>
          <a href={item.url}>{item.outlet}</a>
        </blockquote>
      )}
      {urn && (
        <iframe
          title={item.outlet}
          src={`https://www.linkedin.com/embed/feed/update/${urn}`}
          height={560}
          width="100%"
          loading="lazy"
          style={{ border: 0, maxWidth: EMBED_WIDTH }}
        />
      )}
    </div>
  );
}

/**
 * Facebook's embed can only read a post's full address (facebook.com/<page>/posts/<number>, /reel/<number>,
 * /videos/<number>). Short "share" links and slug-style post links show its dark "Video unavailable" box instead, so
 * those go straight to the plain panel; the fix is the post's full link, or a screenshot in the sheet's Image URL.
 */
function canEmbed(item: MediaItem): boolean {
  if (item.type !== "facebook") return true;
  if (/facebook\.com\/share\//.test(item.url)) return false;
  if (/\/posts\/(?!\d+\/?$)/.test(item.url)) return false;
  return true;
}

/** What a social card says about its post: a name, the kind of post and its platform said once, and the link's word. */
interface SocialInfo {
  /** the account, or the post's headline or event when the sheet only says "Facebook post" */
  headline: string;
  /** a second line under the headline (a headline or event the headline didn't already use) */
  secondary?: string;
  /** "Reel on Facebook", "Post on X", or "On LinkedIn": the only place the platform is named */
  line: string;
  action: string;
}

const GENERIC_ACCOUNT = /^(facebook|instagram|x|twitter|linkedin|youtube|tiktok)(\s+(post|posts|reel|reels|video|videos|live))?$/i;

function socialInfo(item: MediaItem, m: StoryCopy["media"], lang: string): SocialInfo {
  const platform = PLATFORM_NAMES[item.type] ?? "";
  const { account, kind } = splitSocialLabel(item.outlet);
  const generic = GENERIC_ACCOUNT.test(account.trim());
  const kindText = `${kind ?? ""} ${generic ? account : ""}`.toLowerCase();
  const sort =
    /reel/.test(kindText) || /\/reels?\//.test(item.url)
      ? "reel"
      : /video|live/.test(kindText) || /\/(videos|share\/v|live)\//.test(item.url)
        ? "video"
        : /post/.test(kindText) || /\/(posts|share\/p|p|status|feed\/update)\//.test(item.url)
          ? "post"
          : undefined;
  const line = (sort === "reel" ? m.reelOn : sort === "video" ? m.videoOn : sort === "post" ? m.postOn : m.onPlatform).replace(
    "{platform}",
    platform,
  );
  const event = item.event ? (lang === "es" ? item.event.es : item.event.en) : undefined;
  const fallback = sort === "reel" ? m.aboutReel : sort === "video" ? m.aboutVideo : m.aboutPost;
  const headline = (generic ? undefined : account) ?? item.title ?? event ?? fallback;
  const secondary = [item.title, event].find((x) => x && x !== headline);
  return { headline, secondary, line, action: sort === "reel" || sort === "video" ? m.watchIt : m.readIt };
}

/**
 * A post with no picture to show (or before its embed has loaded): the whole panel is a bright field with the name set
 * large in navy and the platform's mark, so it reads as a designed card, never an empty box with a small icon.
 */
function SocialPanel({ item, info, colour, fill = false }: { item: MediaItem; info: SocialInfo; colour: string; fill?: boolean }) {
  const Icon = ICONS[item.type];
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={-1}
      aria-hidden="true"
      className={`flex w-full flex-col justify-between gap-8 p-6 text-pkf-navy md:p-7 ${fill ? "h-full" : "min-h-[14rem] md:min-h-[16rem]"}`}
      style={{ background: colour }}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-white" style={{ borderRadius: 4 }}>
        <Icon size={22} />
      </span>
      <span className="block">
        <span className="line-clamp-4 block text-[1.5rem] font-extrabold leading-[1.1] tracking-[-0.02em] md:text-[1.8rem]">{info.headline}</span>
        {info.secondary && <span className="mt-3 line-clamp-2 block text-base font-bold leading-snug">{info.secondary}</span>}
        {item.note && <span className="mt-1.5 block text-base font-semibold leading-snug">{item.note}</span>}
      </span>
    </a>
  );
}

/**
 * Loads a post's official embed only when its card comes near the screen, so fifteen social posts don't load fifteen
 * players up front. The embed shows whole, scaled down when it is taller than its frame (never cropped). Until it has rendered, or if an ad blocker
 * or a removed post stops it, the bright panel shows instead, so a card is never an empty box.
 */
function LazyEmbed({ item, placeholder, onReady }: { item: MediaItem; placeholder: ReactNode; onReady: (ready: boolean) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  // how much the post is scaled down so the whole of it fits the card's frame (30 Dec 2026: smaller previews, uncropped)
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = holder.current;
    if (!near || !el) return;
    // ready while the platform's frame has real height; Instagram can grow a frame and then shrink it to 2px when a
    // post won't load, so this is re-checked rather than latched
    const check = () => {
      const frame = el.querySelector("iframe");
      const ok = !!frame && frame.offsetHeight > 80;
      setReady(ok);
      if (!ok) return;
      const room = el.parentElement?.clientHeight ?? 0;
      const height = el.offsetHeight;
      const scale = room > 0 && height > room ? room / height : 1;
      setFit((f) => (Math.abs(f.scale - scale) < 0.005 && Math.abs(f.height - height) < 2 ? f : { scale, height }));
    };
    const mo = new MutationObserver(check);
    mo.observe(el, { childList: true, subtree: true, attributes: true });
    const poll = window.setInterval(check, 800);
    const stop = window.setTimeout(() => window.clearInterval(poll), 45000);
    return () => {
      mo.disconnect();
      window.clearInterval(poll);
      window.clearTimeout(stop);
    };
  }, [near]);
  useEffect(() => onReady(ready), [ready, onReady]);

  return (
    <div className={`relative flex h-full justify-center overflow-hidden ${ready && fit.scale === 1 ? "items-center" : "items-start"}`}>
      {!ready && <div className="absolute inset-0 z-0">{placeholder}</div>}
      <div
        ref={holder}
        className={`relative z-10 flex w-full shrink-0 origin-top justify-center ${ready ? "py-2" : "pointer-events-none min-h-[14rem] items-center opacity-0"}`}
        style={ready ? { transform: `scale(${fit.scale})` } : undefined}
      >
        {near && <EmbedBody item={item} />}
      </div>
    </div>
  );
}

/**
 * Social coverage as previews of the posts themselves (Argie, 3 Dec 2026: "put the preview of each coverage, not
 * just socmed icon and link so it will be more enticing"). A row's own Image URL (a screenshot the team adds in the
 * PKF_Media sheet, or one we keep in data/socialThumbs.ts) shows first, whole; otherwise the platform's official embed,
 * scaled to fit the frame whole; otherwise a bright panel with the account's name. Under it: the name (when the panel
 * doesn't already show it), the kind of post with its platform named once ("Reel on Facebook"), and "Watch it" or "Read it". A row
 * whose outlet only says "Facebook post" is named by its headline or event, or as "A post about Pásalo Pa'lante" (Simone,
 * 9 Dec). Since 30 Dec the cards slide in one row (Argie), every preview in a frame of the same height, always whole.
 */
function SocialPreviewCard({ item, index = 0 }: CardProps) {
  const { lang } = useLanguage();
  const m = useStoryCopy().media;
  const info = socialInfo(item, m, lang);
  const Icon = ICONS[item.type];
  const colour = fieldFor(index);
  const thumb = item.imageUrl ?? socialThumb(item.url);
  const mode = thumb ? "thumb" : canEmbed(item) ? "embed" : "panel";
  const [embedReady, setEmbedReady] = useState(false);
  const panelShown = mode === "panel" || (mode === "embed" && !embedReady);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)]">
      {/* shown whole at its own shape (Simone, 3 Dec: "make sure the thumbnail and the cards show properly and not cut off") */}
      {mode === "thumb" && (
        <a href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} className={`block shrink-0 overflow-hidden bg-pkf-sky-wash ${SOCIAL_FRAME}`}>
          <img src={thumb} alt={`${info.headline}, ${info.line}`} loading="lazy" className="block h-full w-full object-contain" />
        </a>
      )}
      {mode === "embed" && (
        <div className={`shrink-0 bg-pkf-sky-wash ${SOCIAL_FRAME}`}>
          <LazyEmbed item={item} onReady={setEmbedReady} placeholder={<SocialPanel item={item} info={info} colour={colour} fill />} />
        </div>
      )}
      {mode === "panel" && (
        <div className={`shrink-0 ${SOCIAL_FRAME}`}>
          <SocialPanel item={item} info={info} colour={colour} fill />
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center text-pkf-navy" style={{ background: colour, borderRadius: 4 }} aria-hidden="true">
            <Icon size={17} />
          </span>
          <div className="min-w-0">
            {!panelShown && <p className="line-clamp-2 text-base font-extrabold leading-tight text-pkf-navy">{info.headline}</p>}
            <p className="text-base font-bold leading-tight text-pkf-navy/80">{info.line}</p>
          </div>
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${info.action}: ${info.headline}, ${info.line}`}
          className="group inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-base font-extrabold text-pkf-magenta decoration-2 underline-offset-4 hover:underline"
        >
          {info.action}
          <ArrowUpRight size={17} aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      </div>
      {!panelShown && (info.secondary || item.note) && (
        <div className="-mt-1 px-4 pb-4">
          {info.secondary && <p className="line-clamp-2 text-base font-bold leading-snug text-pkf-navy">{info.secondary}</p>}
          {item.note && <p className="line-clamp-2 text-base leading-snug text-pkf-navy/80">{item.note}</p>}
        </div>
      )}
    </article>
  );
}

/**
 * Broadcast, radio and other outlets as a wall of logos (Argie, 3 Dec 2026). Each tile shows the network's official
 * logo with the show's name under it; an outlet we have no logo for shows its name set in bold instead, in the same
 * tile, so the wall stays even.
 */
function OutletWall({ outlets, columns }: { outlets: OutletRef[]; columns: string }) {
  return (
    <ul className={`grid gap-3 ${columns}`}>
      {outlets.map(({ name, logoUrl }) => {
        const { show, network } = splitOutlet(name);
        const logo = logoUrl ?? outletLogo(name);
        return (
          <li
            key={name}
            className="flex min-h-[132px] flex-col items-center justify-center gap-2.5 rounded-[6px] bg-white px-3 py-4 text-center shadow-[0_0_0_1px_#dcecf5]"
          >
            {logo ? (
              <>
                <img src={logo} alt={show} loading="lazy" className="h-14 w-auto max-w-[85%] object-contain" />
                <span className="text-sm font-semibold leading-snug text-pkf-navy/80">{name}</span>
              </>
            ) : network ? (
              // no logo yet: the name set in bold, with the network or town under it
              <>
                <span className="text-base font-extrabold leading-tight text-pkf-navy">{show}</span>
                <span className="text-sm font-semibold leading-snug text-pkf-navy/80">{network}</span>
              </>
            ) : name.length > 24 ? (
              // a description rather than a name ("Regional radio stations across the island")
              <>
                <Radio size={26} className="text-pkf-navy/70" aria-hidden="true" />
                <span className="text-sm font-semibold leading-snug text-pkf-navy/80">{name}</span>
              </>
            ) : (
              <span className="text-base font-extrabold leading-tight text-pkf-navy">{name}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Section heading for the coverage blocks: a full-strength colour mark and the name, large and navy. */
function CoverageHead({ children, colour }: { children: ReactNode; colour: string }) {
  return (
    <h3 className="mb-6 flex items-center gap-3 text-2xl font-extrabold tracking-[-0.02em] text-pkf-navy md:text-[2rem]">
      <span className="h-[0.55em] w-[0.55em] shrink-0" style={{ background: colour, borderRadius: 2 }} aria-hidden="true" />
      {children}
    </h3>
  );
}

/** Dispatches every embeddable item to its platform's real embed — YouTube
 * thumbnail+play, Spotify's own player, or each social platform's official
 * widget — falling back to a plain link card for anything without one
 * (plain news articles, or a malformed URL). */
function RichEmbedCard({ item, index }: CardProps) {
  switch (item.type) {
    case "youtube":
    case "spotify":
      return <VideoEmbedCard item={item} index={index} />;
    case "facebook":
      return <FacebookEmbed item={item} />;
    case "instagram":
      return <InstagramEmbed item={item} />;
    case "x":
      return <TwitterEmbed item={item} />;
    case "linkedin":
      return <LinkedInEmbed item={item} />;
    default:
      return <MediaCard item={item} />;
  }
}

function Section({
  id,
  eyebrow,
  items,
  CardComponent = MediaCard,
  columns = 3,
  colour = "#00a3e0",
}: {
  id?: string;
  eyebrow: string;
  items: MediaItem[];
  CardComponent?: ComponentType<CardProps>;
  columns?: 2 | 3;
  colour?: string;
}) {
  if (items.length === 0) return null;
  return (
    <div id={id} className="mb-16 scroll-mt-28">
      <CoverageHead colour={colour}>{eyebrow}</CoverageHead>
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
        {items.map((item, i) => (
          <CardComponent key={`${item.url}-${i}`} item={item} index={i} />
        ))}
      </div>
    </div>
  );
}

/** One event (or "More coverage") with its stories, in the order they came. */
interface CoverageGroup {
  key: string;
  label: string;
  items: MediaItem[];
  info?: MediaEventInfo;
  /** Global Kindness Season: shown first, as the big top banner */
  season: boolean;
  colour: string;
}

/** The season's stories from one country (or "Other outlets"). */
interface CountryGroup {
  key: CountryKey | "other";
  label: string;
  items: MediaItem[];
}
/** Puerto Rico first, then the countries with the most stories; outlets we have no country for go last. */
function byCountry(items: MediaItem[], lang: string, other: string): CountryGroup[] {
  const map = new Map<CountryGroup["key"], CountryGroup>();
  for (const item of items) {
    const key = outletCountry(item.url) ?? "other";
    if (!map.has(key)) map.set(key, { key, label: key === "other" ? other : lang === "es" ? COUNTRIES[key].es : COUNTRIES[key].en, items: [] });
    map.get(key)!.items.push(item);
  }
  const rank = (g: CountryGroup) => (g.key === "pr" ? 1e6 : g.key === "other" ? -1 : g.items.length);
  return [...map.values()].sort((a, b) => rank(b) - rank(a));
}

const MORE_KEY = "__more";
const ALL_KEY = "__all";
const SEASON_LABEL = /global kindness season|temporada global/i;

/* In the "All" view each event shows its first cards before "See all": one on phones, two where the grid has two
 * columns, three on wide screens (one row each time). */
const PREVIEW_HIDE = ["", "hidden sm:flex", "hidden xl:flex"];
const seeAllClasses = (n: number) =>
  [n > 1 ? "inline-flex" : "hidden", n > 2 ? "sm:inline-flex" : "sm:hidden", n > 3 ? "xl:inline-flex" : "xl:hidden"].join(" ");

/**
 * Keeps `--nav-bottom` on `ref` equal to where the fixed navigation ends on screen (it slides away while scrolling down
 * and back on the way up), so the event list can stick just under it and never under it. Runs only while the block is
 * on screen.
 */
function useNavBottom(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let nav: HTMLElement | null = null;
    let raf = 0;
    let on = false;
    let last = -1;
    const tick = () => {
      if (!nav || !nav.isConnected) nav = document.querySelector<HTMLElement>("nav.fixed.top-0");
      const b = nav ? Math.max(0, Math.round(nav.getBoundingClientRect().bottom)) : 0;
      if (b !== last) {
        el.style.setProperty("--nav-bottom", `${b}px`);
        last = b;
      }
      if (on) raf = requestAnimationFrame(tick);
    };
    tick();
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => {
      on = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [ref]);
}

/**
 * An event's chapter opener: a bright field with the date as a SemiBold line, the event's name ExtraBold and large,
 * how many stories, and the outlets that carried it. Global Kindness Season gets the big version (the top banner), with
 * a few of its real clippings fanned out on wider screens.
 */
function EventOpener({ group, count }: { group: CoverageGroup; count: string }) {
  const { lang } = useLanguage();
  const m = useStoryCopy().media;
  const when = group.info ? (lang === "es" ? group.info.when.es : group.info.when.en) : undefined;
  const note = group.info?.note ? (lang === "es" ? group.info.note.es : group.info.note.en) : undefined;
  const outlets = [...new Set(group.items.map((i) => i.outlet))];
  const shown = outlets.slice(0, group.season ? 6 : 3);
  const rest = outlets.length - shown.length;
  const clippings = group.season
    ? group.items.filter((i, n, all) => i.imageUrl && all.findIndex((x) => x.imageUrl === i.imageUrl) === n).slice(0, 3)
    : [];

  if (group.season) {
    return (
      <header className="relative overflow-hidden px-6 py-8 text-pkf-navy md:px-10 md:py-11" style={{ background: group.colour, borderRadius: 6 }}>
        <div className="relative z-10 md:max-w-[58%] lg:max-w-[62%]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="tag-bar tag-bar--white -rotate-1 text-sm font-extrabold md:text-base">{m.seasonTag}</span>
            <span className="text-base font-extrabold">{count}</span>
          </div>
          {when && <p className="hl-light mt-6 text-lg leading-snug md:text-xl">{when}</p>}
          <h3 className="hl-heavy mt-1 leading-[0.98] tracking-[-0.035em]" style={{ fontSize: "clamp(2.2rem, 1.1rem + 3.2vw, 4.2rem)" }}>
            {group.label}
          </h3>
          {note && <p className="mt-4 text-base font-bold">{note}</p>}
          <ul className="mt-6 flex flex-wrap items-center gap-2">
            {shown.map((o) => (
              <li key={o} className="bg-white px-2.5 py-1 text-sm font-extrabold" style={{ borderRadius: 3 }}>
                {o}
              </li>
            ))}
            {rest > 0 && <li className="px-1 text-sm font-extrabold">{m.outletsMore.replace("{n}", String(rest))}</li>}
          </ul>
        </div>
        {/* a few of the real clippings, fanned out on the field (wider screens only) */}
        <div className="pointer-events-none absolute inset-y-0 end-0 hidden w-[44%] md:block lg:w-[40%]" aria-hidden="true">
          {clippings.map((c, i) => (
            <span
              key={c.url}
              className="absolute block w-[62%] bg-white p-1.5 shadow-[0_26px_44px_-26px_rgba(14,35,75,0.75)]"
              style={{
                borderRadius: 4,
                right: ["14%", "34%", "6%"][i],
                top: ["12%", "36%", "56%"][i],
                rotate: ["4deg", "-5deg", "2deg"][i],
                zIndex: i,
              }}
            >
              <img src={c.imageUrl} alt="" loading="lazy" className="block aspect-video w-full bg-white object-contain" style={{ borderRadius: 2 }} />
            </span>
          ))}
        </div>
      </header>
    );
  }

  return (
    <header className="flex flex-col gap-4 px-6 py-6 text-pkf-navy md:flex-row md:items-end md:justify-between md:gap-8 md:px-8 md:py-8" style={{ background: group.colour, borderRadius: 6 }}>
      <div className="min-w-0">
        {when && <p className="hl-light text-base leading-snug md:text-lg">{when}</p>}
        <h3 className="hl-heavy mt-1 leading-[1.04] tracking-[-0.03em]" style={{ fontSize: "clamp(1.65rem, 1.1rem + 1.6vw, 2.6rem)" }}>
          {group.label}
        </h3>
        <p className="mt-3 text-base font-semibold leading-snug">
          {shown.join(", ")}
          {rest > 0 && ` ${m.outletsMore.replace("{n}", String(rest))}`}
        </p>
      </div>
      <span className="tag-bar tag-bar--white shrink-0 self-start -rotate-1 text-base font-extrabold md:self-end">{count}</span>
    </header>
  );
}

/**
 * Articles and Digital Press, grouped by event as on the old site (Argie, 2 Dec 2026: "collate all the articles by
 * event title"; Simone, 9 Dec: "a top banner Global Kindness Season etc and by date"). Global Kindness Season comes
 * first as the big banner, then the other events in the sheet's Sort Order (the team keeps it newest first, Articles
 * before Digital Press), each opening with its own chapter: a bright field with its date. Stories without an event go
 * last, under "More coverage".
 *
 * The events double as filters: "All" shows every chapter with its first cards and "See all"; an event shows only its
 * chapter, in full, with a way on to the next one. On phones and tablets the events are a row of chips that sticks
 * under the navigation and swipes sideways; on wide screens they are a list beside the stories that stays in view.
 */
function NewsCoverage({ items }: { items: MediaItem[] }) {
  const { lang, t } = useLanguage();
  const tx = t.mediaPage;
  const m = useStoryCopy().media;
  const reduce = useReducedMotion();
  const [active, setActive] = useState(ALL_KEY);
  // the season's chapter can be narrowed to one country (null: all of them, each under its own heading)
  const [country, setCountry] = useState<CountryGroup["key"] | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const chipRowRef = useRef<HTMLDivElement>(null);
  useNavBottom(wrapRef);

  const groups = useMemo<CoverageGroup[]>(() => {
    const byKey = new Map<string, CoverageGroup>();
    for (const item of items) {
      const key = item.event?.en ?? MORE_KEY;
      const label = item.event ? (lang === "es" ? item.event.es : item.event.en) : tx.moreCoverage;
      if (!byKey.has(key)) {
        const info = item.event ? MEDIA_EVENT_INFO[item.event.en] : undefined;
        const season = !!info?.season || (key !== MORE_KEY && SEASON_LABEL.test(key));
        byKey.set(key, { key, label, items: [], info, season, colour: "" });
      }
      byKey.get(key)!.items.push(item);
    }
    const list = [...byKey.values()];
    // the season first, the events in the sheet's order, "More coverage" last
    const ordered = [
      ...list.filter((g) => g.season),
      ...list.filter((g) => !g.season && g.key !== MORE_KEY),
      ...list.filter((g) => g.key === MORE_KEY),
    ];
    return ordered.map((g, i) => ({ ...g, colour: g.info?.colour ?? (g.season ? FIELD.sky : fieldFor(i)) }));
  }, [items, lang, tx.moreCoverage]);

  // A tab can vanish if the sheet changes while the page is open.
  const selected = groups.find((g) => g.key === active);
  const showAll = active === ALL_KEY || !selected;
  const current = showAll ? ALL_KEY : active;

  const count = (n: number) => (n === 1 ? tx.storyOne : tx.storyMany.replace("{count}", String(n)));

  // keep the chosen chip in view in the sideways row
  useEffect(() => {
    const row = chipRowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
  }, [current, reduce]);

  /** Show one event (or all) and bring the start of the stories into view if it has scrolled away. */
  const pick = (key: string, from: CountryGroup["key"] | null = null) => {
    setActive(key);
    setCountry(from);
    requestAnimationFrame(() => {
      const list = listRef.current;
      if (!list) return;
      const nav = document.querySelector<HTMLElement>("nav.fixed.top-0");
      const chips = chipsRef.current;
      const chipsH = chips && chips.offsetParent ? chips.offsetHeight : 0;
      const want = (nav?.offsetHeight ?? 0) + chipsH + 16;
      const top = list.getBoundingClientRect().top;
      if (top < want || top > window.innerHeight * 0.75) {
        window.scrollTo({ top: window.scrollY + top - want, behavior: reduce ? "auto" : "smooth" });
      }
    });
  };

  if (items.length === 0) return null;

  // Only one group (e.g. nothing tagged yet): no event list, just the chapter.
  const showTabs = groups.length > 1;
  const visible = showAll ? groups : [selected!];
  const next = !showAll ? groups[groups.findIndex((g) => g.key === active) + 1] : undefined;
  const tabs = [
    { key: ALL_KEY, label: tx.allCoverage, longLabel: m.allEvents, n: items.length, colour: FIELD.navy, short: undefined as string | undefined },
    ...groups.map((g) => ({
      key: g.key,
      label: g.label,
      longLabel: g.label,
      n: g.items.length,
      colour: g.colour,
      short: g.info ? (lang === "es" ? g.info.short.es : g.info.short.en) : undefined,
    })),
  ];

  return (
    <div
      id="articles"
      ref={wrapRef}
      className={`mb-20 scroll-mt-28 ${showTabs ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 xl:gap-12" : ""}`}
    >
      {showTabs && (
        // wide screens: the events as a list that stays in view beside the stories
        <aside className="hidden lg:block">
          <nav
            aria-label={m.eventsTitle}
            data-lenis-prevent
            className="sticky overflow-y-auto pb-2 [scrollbar-width:thin]"
            style={{ top: "calc(var(--nav-bottom, 0px) + 24px)", maxHeight: "calc(100vh - var(--nav-bottom, 0px) - 48px)" }}
          >
            <p className="mb-3 text-base font-extrabold text-pkf-navy">{m.eventsTitle}</p>
            <div role="tablist" aria-orientation="vertical" aria-label={tx.filterByEvent} className="flex flex-col border-s-2 border-pkf-navy/10">
              {tabs.map((tab) => {
                const on = tab.key === current;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-controls="coverage-stories"
                    onClick={() => pick(tab.key)}
                    className={`-ms-[2px] flex min-h-[44px] w-full flex-col items-start gap-0.5 border-s-[3px] py-2.5 pe-2 ps-4 text-start transition-colors duration-200 ${
                      on ? "border-pkf-magenta" : "border-transparent hover:border-pkf-navy/50 hover:bg-pkf-sky-wash"
                    }`}
                  >
                    {tab.short && <span className="text-sm font-bold leading-tight text-pkf-navy/80">{tab.short}</span>}
                    <span className="flex w-full items-start justify-between gap-3">
                      <span className="flex items-start gap-2 text-[0.98rem] font-extrabold leading-snug text-pkf-navy">
                        <span className="mt-[0.42em] h-2.5 w-2.5 shrink-0" style={{ background: tab.colour, borderRadius: 2 }} aria-hidden="true" />
                        {tab.longLabel}
                      </span>
                      <span className="tabular mt-0.5 shrink-0 text-sm font-extrabold text-pkf-navy/80">{tab.n}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </aside>
      )}

      <div className="min-w-0">
        {showTabs && (
          // phones and tablets: a row of chips that sticks under the navigation and swipes sideways
          <div
            ref={chipsRef}
            className="sticky z-30 -mx-5 mb-6 border-b border-pkf-hair bg-white md:-mx-10 lg:hidden"
            style={{ top: "var(--nav-bottom, 0px)" }}
          >
            <div
              ref={chipRowRef}
              role="tablist"
              aria-label={tx.filterByEvent}
              data-lenis-prevent
              className="relative flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 py-2.5 [scrollbar-width:none] md:scroll-px-10 md:px-10 [&::-webkit-scrollbar]:hidden"
            >
              {tabs.map((tab) => {
                const on = tab.key === current;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-controls="coverage-stories"
                    onClick={() => pick(tab.key)}
                    className={`inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-[4px] border-2 px-3.5 text-base font-extrabold transition-colors duration-200 ${
                      on ? "border-pkf-magenta bg-pkf-magenta text-white" : "border-pkf-navy/20 bg-white text-pkf-navy"
                    }`}
                  >
                    {tab.key !== ALL_KEY && <span className="h-2.5 w-2.5 shrink-0" style={{ background: tab.colour, borderRadius: 2 }} aria-hidden="true" />}
                    {tab.label}
                    <span className={`tabular rounded-[3px] px-1.5 py-0.5 text-sm font-extrabold ${on ? "bg-white text-pkf-magenta" : "bg-pkf-sky-wash text-pkf-navy"}`}>
                      {tab.n}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div ref={listRef} id="coverage-stories" className="flex scroll-mt-40 flex-col gap-14 md:gap-16">
          {visible.map((g) => {
            const preview = showTabs && showAll;
            const list = preview ? g.items.slice(0, PREVIEW_HIDE.length) : g.items;
            // Global Kindness Season goes by country (Argie, 30 Dec 2026); the other events stay as one list
            const countries = g.season ? byCountry(g.items, lang, m.otherCountries) : [];
            const chosen = preview ? undefined : countries.find((x) => x.key === country);
            const chips = countries.length > 1 && (
              <div className="mt-5" role="group" aria-label={m.byCountry}>
                <p className="mb-2.5 text-base font-extrabold text-pkf-navy">{m.byCountry}</p>
                <div className="flex flex-wrap gap-2">
                  {[...(preview ? [] : [{ key: null, label: m.allCountries, items: g.items }]), ...countries].map((x) => {
                    const on = !preview && (chosen?.key ?? null) === x.key;
                    return (
                      <button
                        key={x.key ?? "all"}
                        type="button"
                        aria-pressed={on}
                        onClick={() => pick(g.key, x.key)}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border-2 px-3.5 text-base font-extrabold transition-colors duration-200 ${
                          on ? "border-pkf-navy bg-pkf-navy text-white" : "border-pkf-navy/20 bg-white text-pkf-navy hover:border-pkf-navy"
                        }`}
                      >
                        {x.label}
                        <span className={`tabular rounded-[3px] px-1.5 py-0.5 text-sm ${on ? "bg-white text-pkf-navy" : "bg-pkf-sky-wash text-pkf-navy"}`}>{x.items.length}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
            if (!preview && countries.length > 1) {
              return (
                <section key={g.key} aria-label={g.label}>
                  <EventOpener group={g} count={count(g.items.length)} />
                  {chips}
                  {(chosen ? [chosen] : countries).map((x) => (
                    <section key={x.key} aria-label={x.label} className="mt-10">
                      <h4 className="mb-5 flex items-baseline gap-3 border-b-2 border-pkf-navy/10 pb-3 text-xl font-extrabold text-pkf-navy md:text-2xl">
                        {x.label}
                        <span className="text-base font-bold text-pkf-navy/80">{count(x.items.length)}</span>
                      </h4>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-3">
                        {(chosen ? x.items : x.items.slice(0, 3)).map((item, i) => (
                          <PressCard key={`${item.url}-${i}`} item={item} colour={g.colour} />
                        ))}
                      </div>
                      {!chosen && x.items.length > 3 && (
                        <button
                          type="button"
                          onClick={() => pick(g.key, x.key)}
                          className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[4px] border-2 border-pkf-navy px-5 text-base font-extrabold text-pkf-navy transition-colors duration-200 hover:bg-pkf-navy hover:text-white"
                        >
                          {m.seeAllFrom.replace("{n}", String(x.items.length)).replace("{country}", x.label)}
                          <ArrowRight size={18} aria-hidden="true" />
                        </button>
                      )}
                    </section>
                  ))}
                </section>
              );
            }
            return (
              <section key={g.key} aria-label={g.label}>
                <EventOpener group={g} count={count(g.items.length)} />
                {chips}
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-3">
                  {list.map((item, i) => (
                    <PressCard key={`${item.url}-${i}`} item={item} colour={g.colour} className={preview ? PREVIEW_HIDE[i] : ""} />
                  ))}
                </div>
                {preview && g.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => pick(g.key)}
                    className={`mt-5 min-h-[44px] items-center justify-center gap-2 rounded-[4px] border-2 border-pkf-navy px-5 text-base font-extrabold text-pkf-navy transition-colors duration-200 hover:bg-pkf-navy hover:text-white ${seeAllClasses(g.items.length)}`}
                  >
                    {tx.seeAllStories.replace("{count}", String(g.items.length))}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                )}
              </section>
            );
          })}

          {showTabs && !showAll && (
            <div className="flex flex-col gap-3 border-t-2 border-pkf-navy/10 pt-6 sm:flex-row sm:flex-wrap sm:items-center">
              {next && (
                <button
                  type="button"
                  onClick={() => pick(next.key)}
                  className="inline-flex min-h-[48px] items-center justify-between gap-3 rounded-[4px] px-5 py-2.5 text-start text-base font-extrabold text-pkf-navy transition-transform duration-200 hover:-translate-y-0.5"
                  style={{ background: next.colour }}
                >
                  {m.nextEvent.replace("{label}", next.label)}
                  <ArrowRight size={18} aria-hidden="true" className="shrink-0" />
                </button>
              )}
              <button
                type="button"
                onClick={() => pick(ALL_KEY)}
                className="inline-flex min-h-[48px] items-center rounded-[4px] border-2 border-pkf-navy px-5 text-base font-extrabold text-pkf-navy transition-colors duration-200 hover:bg-pkf-navy hover:text-white"
              >
                {m.backToAll}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Three real clippings for the hero: Puerto Rico's own newsrooms first, each with a different picture. */
const CLIPPING_PREFERENCE = [/metro/i, /wapa/i, /teleonce/i, /wipr/i, /notiuno/i];
function pickClippings(items: MediaItem[]): MediaItem[] {
  const withImage = items.filter((i) => !!i.imageUrl);
  const out: MediaItem[] = [];
  const seen = new Set<string>();
  const take = (i?: MediaItem) => {
    if (i && !seen.has(i.imageUrl!) && out.length < 3) {
      out.push(i);
      seen.add(i.imageUrl!);
    }
  };
  for (const re of CLIPPING_PREFERENCE) take(withImage.find((i) => re.test(i.outlet)));
  for (const i of withImage) take(i);
  return out;
}

/** Every social preview's frame, so the cards of the row line up. */
const SOCIAL_FRAME = "h-[27rem]";

/** Videos and podcasts, sliding sideways; three to a view on a computer. */
function VideoSlider({ items, heading }: { items: MediaItem[]; heading: string }) {
  if (items.length === 0) return null;
  return (
    <div id="videos" className="mb-16 scroll-mt-28">
      <CardSlider heading={<CoverageHead colour="#f37023">{heading}</CoverageHead>} label={heading} itemClassName="w-[min(82vw,24rem)] lg:w-[calc((100%-2.5rem)/3)]">
        {items.map((item, i) => (
          <RichEmbedCard key={`${item.url}-${i}`} item={item} index={i} />
        ))}
      </CardSlider>
    </div>
  );
}

/** Social coverage, sliding sideways. The cards are at least as wide as the platforms' own players (326 to 340 px). */
function SocialCoverage({ items, heading }: { items: MediaItem[]; heading: string }) {
  return (
    <div id="social" className="mb-16 scroll-mt-28">
      <CardSlider heading={<CoverageHead colour="#39b54a">{heading}</CoverageHead>} label={heading} itemClassName="w-[min(88vw,22.5rem)]">
        {items.map((item, i) => (
          <SocialPreviewCard key={`${item.url}-${i}`} item={item} index={i} />
        ))}
      </CardSlider>
    </div>
  );
}

// /media, Dec 2026 redesign: a short hero with real clippings, then the coverage the team keeps in the PKF_Media sheet
// (Global Kindness Season first, then the events by date, then videos and social), the newsrooms' logos, the numbers,
// and the press room proper (a dated fact sheet, logo kit and contacts) further down. The sheet's content and logic are
// unchanged. Shown on both domains (shared build), so the copy stays brand-neutral.
export default function MediaPage() {
  const { t } = useLanguage();
  const tx = t.mediaPage;
  const s = useStoryCopy();
  useScrollTriggerRefresh();

  const { data: live } = useMediaCoverage();
  const {
    featured,
    articles,
    digitalNews,
    videoAndPodcast,
    socialCoverage,
    broadcastOutlets,
    otherOutletsReached,
  } = live ?? staticMediaCoverage;
  // interviews have their own part, and don't count towards the 2025 campaign's placements below
  const videos = useMemo(() => videoAndPodcast.filter((i) => !interviewCountry(i)), [videoAndPodcast]);
  const placementCount = digitalNews.length + videos.length + socialCoverage.length;
  const newsItems = useMemo(() => [...articles, ...digitalNews], [articles, digitalNews]);
  const clippings = useMemo(() => pickClippings([...staticMediaCoverage.digitalNews, ...staticMediaCoverage.articles]), []);

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO title={`${s.media.kicker} | Kindness Forward`} description={s.media.seoDesc} path="/media" />
        <ScrollToTop />
        <Navbar />
        <main>
          {/* Simone, 9 Dec: visitors see the coverage first, story by story, then the newsrooms, and the fact sheet, kit
              and contacts lower down */}
          <MediaHero clippings={clippings} />

          {/* the coverage itself, from the PKF_Media sheet */}
          <section id="coverage" className="scroll-mt-20 bg-white pb-16 pt-6 md:pb-20 md:pt-10">
            <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
              <h2 className="display-lg mb-10 max-w-[52rem] text-pkf-navy md:mb-12">
                <span className="hl-light block text-[0.6em] leading-[1.15]">{s.media.coverageTitle1}</span>
                <span className="hl-heavy block">
                  <span className="tag-bar tag-bar--sky inline-block -rotate-1">{s.media.coverageTitle2}</span>
                </span>
              </h2>
              <Section id="featured" eyebrow={tx.featured} items={featured} CardComponent={RichEmbedCard} columns={2} colour="#fdb813" />
              {/* Articles and Digital Press together, grouped by event. */}
              <NewsCoverage items={newsItems} />
              <Interviews items={videoAndPodcast} />
              <VideoSlider items={videos} heading={tx.videoPodcast} />
              {socialCoverage.length > 0 && <SocialCoverage items={socialCoverage} heading={tx.socialMediaCoverage} />}
            </div>
          </section>

          {/* the newsrooms that carried it */}
          <MediaLogos />
          <section className="bg-white py-16 md:py-24">
            <div className="mx-auto flex max-w-[1320px] flex-col gap-14 px-5 md:px-10 lg:px-14">
              <div id="broadcast" className="scroll-mt-28">
                <CoverageHead colour="#00a3e0">{tx.broadcastRadio}</CoverageHead>
                <OutletWall outlets={broadcastOutlets} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" />
              </div>
              <div id="outlets" className="scroll-mt-28">
                <CoverageHead colour="#d81b60">{tx.otherOutletsReached}</CoverageHead>
                <OutletWall outlets={otherOutletsReached} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" />
              </div>
              <p className="max-w-2xl text-base font-semibold leading-relaxed text-pkf-navy/80">{s.media.sampleNote}</p>
            </div>
          </section>

          {/* then the numbers, and the press room proper: fact sheet, logos and kit, contacts */}
          <MediaNumbers placements={placementCount} impressions={mediaSummary.impressions} earned={mediaSummary.earnedMediaValue} />
          <PressKit />
          <MediaClose />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
}
