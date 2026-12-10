/*
 * /meditation-day (World Meditation Day with Heartfulness, 21 December 2026). Everything the team may need to change
 * lives here; the words are in copy.ts.
 *
 * Checked facts (9 Dec 2026): Monday 21 December 2026, 8:00 PM IST = 10:30 AM Puerto Rico = 9:30 AM New York =
 * 14:30 UTC. Free. A 20-minute guided meditation with Daaji, about 30 minutes in all, live on YouTube; the recording stays
 * up for 48 hours. No official livestream or registration link exists yet (Simone, 10 Dec), so the page links to none:
 * people pre-register with us and we send them the link.
 */

/** 14:30 UTC on Monday 21 December 2026. */
export const EVENT_START = Date.UTC(2026, 11, 21, 14, 30);
/** About 30 minutes in all. */
export const EVENT_END = EVENT_START + 30 * 60 * 1000;
/** The recording stays up for 48 hours after the session. */
export const RECORDING_UNTIL = EVENT_END + 48 * 3600 * 1000;

/** The official Heartfulness logo (downloaded from their asset server, used as is). */
export const HEARTFULNESS_LOGO = "/partners/heartfulness-logo.svg";

export const PAGE_URL = "https://passkindnessforward.com/meditation-day";
export const ICS_URL = "/calendar/world-meditation-day-2026.ics";

/**
 * "The HeartMath map of what we did in Puerto Rico last year" (Chin, 8 Dec). We don't have it yet. When it arrives,
 * put the image in public/meditation/ and set its path here (for example "/meditation/pr-coherence-map.webp"); the
 * panel for it appears on the page by itself. Fill in the caption and credit in copy.ts (coherence.mapCaption) too.
 */
export const PR_COHERENCE_MAP = "";

/**
 * The live pre-registration count (meditation_registration_count(), once the migration is applied) only shows from
 * this many people on. Simone, 10 Dec: take the "first 1,000 hearts" bar off so nobody thinks the numbers are low, and
 * show it only when there's a lot. Below this, the counter card and the "so far" line stay hidden; they appear by
 * themselves once the total passes it.
 */
export const SHOW_COUNT_FROM = 10_000;

/** Our sign-up list: the meditation-register edge function (supabase/functions/meditation-register). */
export const REGISTER_FUNCTION = "meditation-register";

/* ---------------------------------------------------------------- outbound links */

const UTM = "utm_source=pasalopalante&utm_medium=meditation_page&utm_campaign=wmd2026";

/** IN TRUTH tracks installs on their side; the tags say which of our buttons sent the visitor ("content" = where). */
export const intruthUrl = (content: string) => `https://www.intruth.io/?${UTM}&utm_content=${content}`;
/** The App Store ignores utm tags, but they do no harm and show up in IN TRUTH's own link reports. */
export const intruthAppStore = (content: string) => `https://apps.apple.com/us/app/intruth/id6467687372?${UTM}&utm_content=${content}`;
/** Google Play passes campaign tags through its own `referrer` parameter. */
export const intruthPlay = (content: string) =>
  `https://play.google.com/store/apps/details?id=io.intruth.intruth&referrer=${encodeURIComponent(`${UTM}&utm_content=${content}`)}`;

export const HEARTMATH = {
  gci: "https://www.heartmath.org/gci/",
  global: "https://www.heartmath.org/coherence/global/",
  app: "https://www.heartmath.org/gci/global-coherence-app/",
} as const;

export const SOURCES = {
  un: "https://news.un.org/en/story/2025/12/1166641",
  guinness: "https://www.guinnessworldrecords.com/world-records/774533-most-viewers-of-a-guided-meditation-video-live-stream-on-youtube",
  estimate: "https://lite.aol.com/entertainment/story/0022/20260104/9619380.htm",
  /** ANI's story of Heartfulness's 2025 announcement, whose headline the page quotes */
  ani: "https://www.lokmattimes.com/business/heartfulness-sets-guinness-world-record-as-20-million-participate-in-global-meditation-on-world-meditation-day",
} as const;

/** Shared links carry the network so the team can see which one brings people back. */
export const shareUrl = (source: string) => `${PAGE_URL}?utm_source=${source}&utm_medium=social&utm_campaign=wmd2026`;

/* ---------------------------------------------------------------- time zones */

/**
 * The converter's fixed rows (computed from 14:30 UTC, so they are always right). India, New York and the UK come first
 * (Simone, 10 Dec) and are also the hero's times row; the visitor's own zone is added on top when it isn't one of these.
 */
export const ZONES = [
  { id: "Asia/Kolkata", en: "India (IST)", es: "India (IST)" },
  { id: "America/New_York", en: "New York (EST)", es: "Nueva York (EST)" },
  { id: "Europe/London", en: "UK", es: "Reino Unido" },
  { id: "America/Puerto_Rico", en: "Puerto Rico", es: "Puerto Rico" },
  { id: "America/Los_Angeles", en: "Los Angeles", es: "Los Ángeles" },
  { id: "Europe/Madrid", en: "Madrid", es: "Madrid" },
  { id: "Asia/Manila", en: "Manila", es: "Manila" },
] as const;
/** The hero's times row: the first three zones. */
export const HERO_ZONES = ZONES.slice(0, 3);

/* ---------------------------------------------------------------- follow us (Simone, 10 Dec: this page asks people to
   follow @passkindnessforward first, then @joinpasa; @te.amo_pr is not on this page) */

export const FOLLOW = [
  { handle: "@passkindnessforward", href: "https://www.instagram.com/passkindnessforward/" },
  { handle: "@joinpasa", href: "https://www.instagram.com/joinpasa/" },
] as const;

/* ---------------------------------------------------------------- the pre-registration counter */

/** The bar fills toward the next of these; passed ones show as hearts. */
export const MILESTONES = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000] as const;

/* ---------------------------------------------------------------- photos (Pexels License, credits in
   D:/PKF/redesign-shots/stock/credits.txt; models, not PKF participants, so the words never say who they are) */

export const PHOTOS = {
  hero: { src: "/meditation/hero-group-1600.webp", small: "/meditation/hero-group-900.webp", w: 1600, h: 1199 },
  circle: { src: "/meditation/circle-group-1100.webp", small: "/meditation/circle-group-640.webp" },
  elders: { src: "/meditation/elders-park-1100.webp", small: "/meditation/elders-park-640.webp" },
  self: { src: "/meditation/sky-breath-1200.webp", small: "/meditation/sky-breath-700.webp" },
  beings: { src: "/meditation/friends-park-1200.webp", small: "/meditation/friends-park-700.webp" },
  earth: { src: "/meditation/open-arms-1200.webp", small: "/meditation/open-arms-700.webp" },
  dawn: { src: "/meditation/beach-dawn-1200.webp", small: "/meditation/beach-dawn-700.webp" },
  pair: { src: "/meditation/sun-pair-1200.webp", small: "/meditation/sun-pair-700.webp" },
  sit: { src: "/meditation/sky-sit-900.webp", small: "/meditation/sky-sit-560.webp" },
  // added 10 Dec (faces, men and women): Pexels 8174435, 8795385, 8556604
  pray: { src: "/meditation/pray-1200.webp", small: "/meditation/pray-700.webp" },
  silence: { src: "/meditation/silence-1200.webp", small: "/meditation/silence-700.webp" },
} as const;

/** `?preview=live`, `?preview=after`, `?preview=ended` and `?preview=thanks` let the team check the other states early. */
export function previewParam(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return new URLSearchParams(window.location.search).get("preview");
  } catch {
    return null;
  }
}
