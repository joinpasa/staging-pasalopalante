import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import {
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
import { mediaSummary, type MediaItem } from "@/data/mediaCoverage";
import { staticMediaCoverage, useMediaCoverage, type OutletRef } from "@/hooks/useMediaCoverage";
import { outletLogo, splitOutlet } from "@/data/outletLogos";
import { socialThumb } from "@/data/socialThumbs";
import { loadFacebookSdk, loadInstagramEmbed, loadTwitterWidgets } from "@/lib/socialEmbeds";
import { SmoothScroll } from "@/lib/motion";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import { useStoryCopy } from "@/components/redesign/story/copy";
import { MediaClose, MediaHero, MediaLogos, MediaNumbers, PressKit } from "@/components/redesign/story/media/MediaParts";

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

function MediaCard({ item }: { item: MediaItem }) {
  const Icon = ICONS[item.type];
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_#0e234b,0_24px_44px_-30px_rgba(14,35,75,0.55)]"
    >
      {item.imageUrl && (
        <div className="aspect-video w-full overflow-hidden bg-pkf-sky-wash">
          {/* whole picture, never cropped (Simone, 3 Dec) */}
          <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-contain" />
        </div>
      )}
      <div className="flex flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-pkf-navy">
            <Icon size={16} className="shrink-0" />
            <span className="text-sm font-bold text-pkf-orange">
              {item.outlet}
            </span>
          </div>
          <ExternalLink
            size={14}
            className="shrink-0 text-pkf-navy/50 transition-colors group-hover:text-pkf-magenta"
          />
        </div>
        {item.title && (
          <p className="text-[0.98rem] font-bold leading-snug text-pkf-navy">{item.title}</p>
        )}
        {item.note && <p className="text-sm leading-snug text-pkf-navy/75">{item.note}</p>}
      </div>
    </a>
  );
}

/** Digital News & Press only — bigger photo, headline as a link, source
 * domain, and a short summary underneath, editorial-style. The photo is
 * expected to already have the outlet's own branding baked in (team
 * supplies these), so unlike MediaCard this never falls back to an
 * icon+outlet header when there's no image. */
function PressCard({ item, className = "" }: { item: MediaItem; className?: string }) {
  const { lang } = useLanguage();
  const domain = (() => {
    try {
      return new URL(item.url).hostname.replace(/^www\./, "");
    } catch {
      return item.outlet;
    }
  })();
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_#0e234b,0_24px_44px_-30px_rgba(14,35,75,0.55)] ${className}`}
    >
      <div className="aspect-video w-full overflow-hidden bg-pkf-sky-wash">
        {item.imageUrl ? (
          // whole picture, never cropped: the team's images carry the outlet's own branding
          <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="tag-bar tag-bar--gold -rotate-2 text-lg font-extrabold">{item.outlet}</span>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1.5 p-5">
        {/* No headline on the row (a sheet field left blank) shows the outlet
            name instead, so a card never looks empty. */}
        <p className="text-sm font-bold text-pkf-orange">{domain}</p>
        <p className="text-[1.05rem] font-extrabold leading-snug text-pkf-navy decoration-pkf-magenta decoration-2 underline-offset-4 group-hover:underline">
          {item.title || item.outlet}
        </p>
        {item.description && (
          <p className="mt-1 line-clamp-3 text-sm font-medium leading-relaxed text-pkf-navy/80">
            {lang === "es" ? item.description.es : item.description.en}
          </p>
        )}
      </div>
    </a>
  );
}

function extractYouTubeId(url: string): string | null {
  const patterns = [/youtube\.com\/watch\?v=([^&]+)/, /youtube\.com\/live\/([^?&]+)/, /youtu\.be\/([^?&]+)/];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/**
 * A video or podcast card: the full 16:9 thumbnail on top with a play button, then outlet, title and summary. Links out
 * to the source rather than playing inline. YouTube's hqdefault is 4:3 with black bars, so it sits in a 16:9 frame that
 * trims exactly the bars and nothing of the picture (Simone, 3 Dec: thumbnails "show properly and not cut off").
 */
function VideoEmbedCard({ item }: { item: MediaItem }) {
  const { lang } = useLanguage();
  const description = item.description ? (lang === "es" ? item.description.es : item.description.en) : undefined;
  const videoId = item.type === "youtube" ? extractYouTubeId(item.url) : null;
  const thumbnailUrl = item.imageUrl ?? (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null);

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)] transition-shadow duration-300 hover:shadow-[0_0_0_2px_#0e234b,0_24px_44px_-30px_rgba(14,35,75,0.55)]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-pkf-sky-wash">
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
          <div className="flex h-full w-full items-center justify-center">
            <Mic size={34} className="text-pkf-navy/60" />
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-pkf-magenta shadow-[0_12px_24px_-12px_rgba(14,35,75,0.7)] transition-transform duration-200 group-hover:scale-110">
            <Play size={22} className="ms-0.5 fill-white text-white" />
          </span>
        </span>
      </div>
      <div className="flex min-w-0 flex-col gap-1 p-5">
        <p className="text-sm font-bold text-pkf-orange">{item.outlet}</p>
        {item.title && <p className="text-[1.05rem] font-extrabold leading-snug text-pkf-navy">{item.title}</p>}
        {description && <p className="line-clamp-3 text-sm font-medium leading-relaxed text-pkf-navy/80">{description}</p>}
        {!description && item.note && <p className="line-clamp-3 text-sm font-medium leading-relaxed text-pkf-navy/80">{item.note}</p>}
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
      {item.note && <p className="text-sm leading-snug text-pkf-navy/75">{item.note}</p>}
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

/** The plain branded panel: the account, the platform and a link out. Used when there's no preview to show. */
function PreviewPanel({ item }: { item: MediaItem }) {
  const Icon = ICONS[item.type];
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-full min-h-[240px] w-full flex-col items-center justify-center gap-3 bg-pkf-sky-wash p-6 text-center"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-pkf-sky text-pkf-navy">
        <Icon size={26} />
      </span>
      <span className="text-base font-extrabold text-pkf-navy">{splitSocialLabel(item.outlet).account}</span>
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-pkf-magenta">
        {PLATFORM_NAMES[item.type] ?? item.outlet}
        <ExternalLink size={12} />
      </span>
    </a>
  );
}

/**
 * Loads a post's official embed only when its card comes near the screen, so fifteen social posts don't load fifteen
 * players up front. The embed shows at its own full height (never cropped). Until it has rendered, or if an ad blocker
 * or a removed post stops it, the plain linked panel shows instead, so a card is never an empty box.
 */
function LazyEmbed({ item }: { item: MediaItem }) {
  const holder = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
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
      setReady(!!frame && frame.getBoundingClientRect().height > 80);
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

  return (
    <div className="relative">
      {!ready && (
        <div className="absolute inset-0 z-0">
          <PreviewPanel item={item} />
        </div>
      )}
      <div
        ref={holder}
        className={`relative z-10 flex w-full justify-center ${ready ? "py-3" : "min-h-[240px] items-center opacity-0"}`}
      >
        {near && <EmbedBody item={item} />}
      </div>
    </div>
  );
}

/**
 * Social coverage as previews of the posts themselves (Argie, 3 Dec 2026: "put the preview of each coverage, not
 * just socmed icon and link so it will be more enticing"). A row's own Image URL (a screenshot the team adds in the
 * PKF_Media sheet, or one we keep in data/socialThumbs.ts) shows first, whole; otherwise the platform's official embed at
 * its full height. The cards sit in columns (masonry) so different heights never leave gaps or get cut.
 */
function SocialPreviewCard({ item }: { item: MediaItem }) {
  const Icon = ICONS[item.type];
  const { account, kind } = splitSocialLabel(item.outlet);
  const platform = PLATFORM_NAMES[item.type];
  const thumb = item.imageUrl ?? socialThumb(item.url);
  return (
    <article className="group mb-5 flex break-inside-avoid flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)]">
      <header className="flex items-center justify-between gap-3 border-b border-pkf-hair px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-pkf-sky text-pkf-navy">
            <Icon size={16} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold leading-tight text-pkf-navy">{account}</p>
            {kind && <p className="truncate text-sm font-semibold leading-tight text-pkf-navy/75">{kind}</p>}
          </div>
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open the post from ${account} on ${platform ?? "the original site"} (opens in a new tab)`}
          className="shrink-0 text-pkf-navy/50 transition-colors hover:text-pkf-magenta"
        >
          <ExternalLink size={15} />
        </a>
      </header>
      {/* shown whole at its own shape: a picture at its natural size, or the full embed (Simone, 3 Dec: "make sure the
          thumbnail and the cards show properly and not cut off") */}
      <div className="bg-pkf-sky-wash">
        {thumb ? (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden">
            <img
              src={thumb}
              alt={item.title ?? `${account} on ${platform ?? "social media"}`}
              loading="lazy"
              className="block h-auto w-full"
            />
          </a>
        ) : canEmbed(item) ? (
          <LazyEmbed item={item} />
        ) : (
          <PreviewPanel item={item} />
        )}
      </div>
      {(item.title || item.note) && (
        <div className="px-4 pb-1 pt-3">
          {item.title && <p className="line-clamp-2 text-[0.95rem] font-bold leading-snug text-pkf-navy">{item.title}</p>}
          {item.note && <p className="line-clamp-2 text-sm leading-snug text-pkf-navy/75">{item.note}</p>}
        </div>
      )}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto flex items-center justify-between gap-2 px-4 py-3 text-sm font-extrabold text-pkf-magenta hover:underline"
      >
        {platform ?? item.outlet}
        <ExternalLink size={14} className="shrink-0" />
      </a>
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
function RichEmbedCard({ item }: { item: MediaItem }) {
  switch (item.type) {
    case "youtube":
    case "spotify":
      return <VideoEmbedCard item={item} />;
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
  CardComponent?: typeof MediaCard;
  columns?: 2 | 3;
  colour?: string;
}) {
  if (items.length === 0) return null;
  return (
    <div id={id} className="mb-16 scroll-mt-28">
      <CoverageHead colour={colour}>{eyebrow}</CoverageHead>
      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
        {items.map((item, i) => (
          <CardComponent key={`${item.url}-${i}`} item={item} />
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
}

const MORE_KEY = "__more";
const ALL_KEY = "__all";
/** Cards per event in the "All" view before "See all": one row of three on
 * wider screens, a single card on phones so the page stays short. */
const PREVIEW_COUNT = 3;

/**
 * Articles and Digital Press, grouped by event (Argie, 2 Dec 2026: "collate
 * all the articles by event title", with a tab per event). A row of tabs —
 * "All" plus one per event with its story count — filters the cards. "All"
 * shows every event as its own block with its first few stories and a
 * "See all" button that opens that event's tab, so the list no longer grows
 * into one long scroll. Event order follows the stories' own order (the
 * sheet's Sort Order, Articles before Digital Press): an event sits where its
 * first story sits. Stories without an event go last, under "More coverage".
 */
function NewsCoverage({ items }: { items: MediaItem[] }) {
  const { lang, t } = useLanguage();
  const tx = t.mediaPage;
  const [active, setActive] = useState(ALL_KEY);
  const sectionRef = useRef<HTMLDivElement>(null);

  const groups = useMemo<CoverageGroup[]>(() => {
    const byKey = new Map<string, CoverageGroup>();
    for (const item of items) {
      const key = item.event?.en ?? MORE_KEY;
      const label = item.event ? (lang === "es" ? item.event.es : item.event.en) : tx.moreCoverage;
      if (!byKey.has(key)) byKey.set(key, { key, label, items: [] });
      byKey.get(key)!.items.push(item);
    }
    const list = [...byKey.values()];
    // "More coverage" always last.
    return [...list.filter((g) => g.key !== MORE_KEY), ...list.filter((g) => g.key === MORE_KEY)];
  }, [items, lang, tx.moreCoverage]);

  // A tab can vanish if the sheet changes while the page is open.
  const selected = groups.find((g) => g.key === active);
  const showAll = active === ALL_KEY || !selected;

  const count = (n: number) => (n === 1 ? tx.storyOne : tx.storyMany.replace("{count}", String(n)));

  const openGroup = (key: string) => {
    setActive(key);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (items.length === 0) return null;

  // Only one group (e.g. nothing tagged yet): no tabs, just the cards.
  const showTabs = groups.length > 1;
  const tabs = [{ key: ALL_KEY, label: tx.allCoverage, n: items.length }, ...groups.map((g) => ({ key: g.key, label: g.label, n: g.items.length }))];

  const grid = (list: MediaItem[], preview = false) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((item, i) => (
        <PressCard
          key={`${item.url}-${i}`}
          item={item}
          // In the "All" preview, phones show only the first card.
          className={preview && i > 0 ? "hidden sm:flex" : ""}
        />
      ))}
    </div>
  );
  const seeAllButton = (g: CoverageGroup, visibility: string) => (
    <button
      type="button"
      onClick={() => openGroup(g.key)}
      className={`mt-5 h-11 items-center justify-center gap-2 rounded-[4px] border-2 border-pkf-navy px-5 text-sm font-extrabold text-pkf-navy transition-colors duration-200 hover:bg-pkf-navy hover:text-white ${visibility}`}
    >
      {tx.seeAllStories.replace("{count}", String(g.items.length))}
    </button>
  );

  return (
    <div id="articles" ref={sectionRef} className="mb-16 scroll-mt-28">
      <CoverageHead colour="#d81b60">{t.navbar.mediaArticles}</CoverageHead>

      {showTabs && (
        <div
          role="tablist"
          aria-label={tx.filterByEvent}
          className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
        >
          {tabs.map((tab) => {
            const isActive = tab.key === ALL_KEY ? showAll : tab.key === active;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(tab.key)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-[4px] border-2 px-4 py-2 text-sm font-extrabold transition-colors duration-200 ${
                  isActive
                    ? "border-pkf-magenta bg-pkf-magenta text-white"
                    : "border-pkf-navy/20 bg-white text-pkf-navy hover:border-pkf-navy"
                }`}
              >
                {tab.label}
                <span
                  className={`tabular rounded-[3px] px-1.5 py-0.5 text-xs font-extrabold ${
                    isActive ? "bg-white text-pkf-magenta" : "bg-pkf-sky-wash text-pkf-navy"
                  }`}
                >
                  {tab.n}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {showAll || !selected ? (
        <div className="flex flex-col gap-12">
          {groups.map((g) => (
            <div key={g.key}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-pkf-navy/15 pb-3">
                <h4 className="text-xl font-extrabold leading-snug text-pkf-navy md:text-2xl">{g.label}</h4>
                <span className="text-sm font-bold text-pkf-navy/75">{count(g.items.length)}</span>
              </div>
              {showTabs ? grid(g.items.slice(0, PREVIEW_COUNT), true) : grid(g.items)}
              {/* Phones: "See all" once there's more than the one card shown;
                  wider screens: once there's more than a row of three. */}
              {showTabs && g.items.length > 1 && seeAllButton(g, "inline-flex sm:hidden")}
              {showTabs && g.items.length > PREVIEW_COUNT && seeAllButton(g, "hidden sm:inline-flex")}
            </div>
          ))}
        </div>
      ) : (
        <div>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-pkf-navy/15 pb-3">
            <h4 className="text-xl font-extrabold leading-snug text-pkf-navy md:text-2xl">{selected.label}</h4>
            <span className="text-sm font-bold text-pkf-navy/75">{count(selected.items.length)}</span>
          </div>
          {grid(selected.items)}
        </div>
      )}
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

/*
 * Social coverage, in at most two columns: Instagram embeds are at least 326px wide and Facebook ones 340px, so three
 * columns would clip them. On a phone the first few posts show and the rest wait behind a button, so the page doesn't
 * turn into a long run of embeds (Simone, 4 Dec: nothing should feel clunky on mobile).
 */
const SOCIAL_ON_PHONE = 4;
function SocialCoverage({ items, heading, moreLabel }: { items: MediaItem[]; heading: string; moreLabel: string }) {
  const [all, setAll] = useState(false);
  return (
    <div id="social" className="mb-16 scroll-mt-28">
      <CoverageHead colour="#39b54a">{heading}</CoverageHead>
      <div className="columns-1 gap-5 lg:columns-2">
        {items.map((item, i) => (
          <div key={`${item.url}-${i}`} className={!all && i >= SOCIAL_ON_PHONE ? "hidden md:block" : undefined}>
            <SocialPreviewCard item={item} />
          </div>
        ))}
      </div>
      {!all && items.length > SOCIAL_ON_PHONE && (
        <div className="md:hidden">
          <button type="button" onClick={() => setAll(true)} className="btn-pkf-line min-h-[44px] w-full justify-center text-base">
            {moreLabel.replace("{n}", String(items.length))}
          </button>
        </div>
      )}
    </div>
  );
}

// /media, Dec 2026 redesign: a press room (hero with real clippings, the numbers, the networks' logos, a dated fact
// sheet, logo kit and contacts) on top of the coverage the team keeps in the PKF_Media sheet, which is unchanged in
// content and logic. Shown on both domains (shared build), so the copy stays brand-neutral.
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
  const placementCount = digitalNews.length + videoAndPodcast.length + socialCoverage.length;
  const newsItems = useMemo(() => [...articles, ...digitalNews], [articles, digitalNews]);
  const clippings = useMemo(() => pickClippings([...staticMediaCoverage.digitalNews, ...staticMediaCoverage.articles]), []);

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO title={`${s.media.kicker} | Kindness Forward`} description={s.media.seoDesc} path="/media" />
        <ScrollToTop />
        <Navbar />
        <main>
          <MediaHero clippings={clippings} />
          <MediaNumbers placements={placementCount} impressions={mediaSummary.impressions} earned={mediaSummary.earnedMediaValue} />
          <MediaLogos />
          <PressKit />

          {/* the coverage itself, from the PKF_Media sheet */}
          <section id="coverage" className="scroll-mt-20 bg-white py-20 md:py-28">
            <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
              <h2 className="display-lg mb-14 max-w-[52rem] text-pkf-navy">
                <span className="hl-light block text-[0.6em] leading-[1.15]">{s.media.coverageTitle1}</span>
                <span className="hl-heavy block">
                  <span className="tag-bar tag-bar--sky inline-block -rotate-1">{s.media.coverageTitle2}</span>
                </span>
              </h2>
              <Section id="featured" eyebrow={tx.featured} items={featured} CardComponent={RichEmbedCard} columns={2} colour="#fdb813" />
              {/* Articles and Digital Press together, grouped by event. */}
              <NewsCoverage items={newsItems} />
              <Section id="videos" eyebrow={tx.videoPodcast} items={videoAndPodcast} CardComponent={RichEmbedCard} columns={2} colour="#f37023" />
              {socialCoverage.length > 0 && (
                <SocialCoverage items={socialCoverage} heading={tx.socialMediaCoverage} moreLabel={s.media.showAllPosts} />
              )}
            </div>
          </section>

          <section className="border-t-2 border-pkf-navy/10 bg-white py-16 md:py-24">
            <div className="mx-auto flex max-w-[1320px] flex-col gap-14 px-5 md:px-10 lg:px-14">
              <div id="broadcast" className="scroll-mt-28">
                <CoverageHead colour="#00a3e0">{tx.broadcastRadio}</CoverageHead>
                <OutletWall outlets={broadcastOutlets} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" />
              </div>
              <div id="outlets" className="scroll-mt-28">
                <CoverageHead colour="#d81b60">{tx.otherOutletsReached}</CoverageHead>
                <OutletWall outlets={otherOutletsReached} columns="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" />
              </div>
              <p className="max-w-2xl text-sm font-semibold leading-relaxed text-pkf-navy/80">{s.media.sampleNote}</p>
            </div>
          </section>

          <MediaClose />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
}
