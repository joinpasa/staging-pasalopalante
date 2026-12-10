import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Instagram, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@shared/components/ui/dialog";
import { useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { normalizeCountry } from "@/lib/countryNames";
import { usePartnerDirectory, type PartnerEntry } from "@/hooks/usePartnerDirectory";
import LoopVideo from "@/components/brand/LoopVideo";
import RollingNumber from "@/components/brand/RollingNumber";
import { useHomeCopy, type HomeCopy } from "./copy";
import { useCountryCounts } from "./data";
import { useScrub, useScrubEach } from "./motion";
import { majorPartnerLogos } from "./partners";
import { NYC_VIDEO_URL, WHY_FACTS, type WhyFact } from "./why-facts";
import InstagramEmbed from "./InstagramEmbed";
import StoryRibbon, { type StoryAnchor, type StoryRibbonHandle } from "./StoryRibbon";
import StoryThread from "./StoryThread";
import "./home-golive.css";
import { ThreadPiece } from "./thread";

/*
 * "Start with why" (Chin, 8 Dec 2026), told as a scroll story right after the hero. Second version (Simone, 9 Dec:
 * "I don't like the phone connected stuff, maybe use a ribbon, we want ribbons"; "just make it like a scroll-driven
 * page with animations"). One brand ribbon is the thread of the story:
 *
 *   1. Connected: "We live in the most digitally connected age in history, yet we have never been more humanly
 *      disconnected." Four real people from Pásalo Pa'lante's 2025 music video, each in their own frame, drift apart
 *      as you scroll. Only the ribbon's tip peeks in.
 *   2-4. The reasons, quick and never dwelt on: loneliness, war (and the people forced from their homes), poverty, each
 *      a checked figure on a colour bar that wipes in (why-facts.ts).
 *   5. Kindness, the turn: "That's why we started a movement for kindness". The ribbon sweeps in, drawn by the scroll,
 *      makes one open loop and pulls the four frames together, and each frame moves on to the moment a few seconds
 *      later in the same scene, when someone is kind to that person.
 *   6. Puerto Rico: the ribbon carries on behind the island's clips and the record line.
 *   7. The world: the ribbon sweeps out past the live country count, the goal and some of the partners, with the New
 *      York City video (a pop-up with Instagram's own embed). Then World Meditation Day and "Now it's your turn".
 *
 * On a computer with room for it the section pins and everything is scrubbed by the scroll (GSAP ScrollTrigger), with
 * a chapter rail you can click. On phones and small screens it is a scroll-linked column: each chapter's frames,
 * figures, words and ribbon move with the scroll as they pass. Reduced motion shows the finished state, no scrubbing.
 *
 * The ribbon is one layer driven by key positions. On a computer it is StoryThread: the ribbon agent's real 3D ribbon
 * (three.js) over the flat StoryRibbon, which stands in whenever 3D can't be drawn. On phones it is the flat
 * StoryRibbon only, so the story adds no WebGL there (the globe further down keeps the one canvas a phone gets).
 */

// words, tags and buttons come up out of a clip from below rather than fading in, so a coloured tag or button never
// looks pale on the way; the open clip reaches past the box, so links keep their full touch area
const UP_FROM = { y: 36, clipPath: "inset(0% 0% 100% 0%)" };
const UP_TO = { y: 0, clipPath: "inset(-40% -6% -40% -6%)" };

const PIN_QUERY = "(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)";

function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setOn(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return on;
}

export default function WhyStory() {
  const pinned = useMedia(PIN_QUERY);
  // an outer box React owns, so the pin spacer GSAP adds never confuses React when the layout switches
  return <div id="why">{pinned ? <PinnedStory /> : <ScrollStory />}</div>;
}

/* ================================================================ the people */

// Real moments from PKF's own Pásalo Pa'lante music video (2025, D:/PKF/reel/footage/PR-Music-Video-FINAL-4K.mov):
// each person first on their own, then the same scene a few seconds later, when someone is kind to them.
const PEOPLE = ["perla", "sj", "car", "ponce"] as const;
const P = "/home/story/people/";

function PersonCard({ id, i, show, className = "", sizes }: { id: (typeof PEOPLE)[number]; i: number; show: "apart" | "together"; className?: string; sizes: string }) {
  const alt = useHomeCopy().why.people[i];
  const src = (k: "apart" | "together") => ({
    src: `${P}${id}-${k}-440.webp`,
    srcSet: `${P}${id}-${k}-440.webp 440w, ${P}${id}-${k}-720.webp 720w`,
  });
  return (
    <figure data-card className={`overflow-hidden bg-white p-[5px] shadow-[0_26px_50px_-28px_rgba(14,35,75,0.55)] ${className}`}>
      <span className="relative block aspect-[4/3] w-full overflow-hidden">
        <img {...src("apart")} sizes={sizes} alt={alt.apart} loading="lazy" decoding="async" width={440} height={330} className="absolute inset-0 h-full w-full object-cover" />
        <img data-together {...src("together")} sizes={sizes} alt={alt.together} loading="lazy" decoding="async" width={440} height={330} className={`absolute inset-0 h-full w-full object-cover ${show === "apart" ? "opacity-0" : ""}`} />
      </span>
    </figure>
  );
}

/* ================================================================ shared pieces */

function useFact(f: WhyFact) {
  const { lang } = useLanguage();
  const es = lang === "es";
  return { words: es ? f.es : f.en, source: (es && f.sourceEs) || f.source, url: f.url };
}

function Source({ fact, className = "", field }: { fact: WhyFact; className?: string; field?: Tone }) {
  const c = useHomeCopy().why;
  const { source, url } = useFact(fact);
  // on white: navy, magenta on hover; on a colour field: the field's own type colour, and white or gold on hover
  const tone = !field ? "text-pkf-navy [&_a:hover]:text-pkf-magenta" : field === "magenta" ? "text-white [&_a:hover]:text-pkf-gold" : "text-pkf-navy [&_a:hover]:text-white";
  return (
    <p className={`text-base font-semibold lg:text-[0.95rem] ${tone} ${className}`}>
      {c.source}{" "}
      {/* the link's touch area reaches past the line, so a thumb finds it (44 px tall) */}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative font-bold underline decoration-[1.5px] underline-offset-[3px] after:absolute after:-inset-y-[13px] after:inset-x-0 after:content-['']"
      >
        {source}
      </a>
    </p>
  );
}

type Tone = "sky" | "orange" | "magenta" | "gold";
const FIELD: Record<Tone, string> = { sky: "bg-pkf-sky", orange: "bg-pkf-orange", magenta: "bg-pkf-magenta", gold: "bg-pkf-gold" };

/** Roughly how wide a figure is, in em of the heavy display face, so it can be sized to fill its line. */
function figureEm(text: string) {
  let em = 0;
  for (const ch of text) em += ch === " " ? 0.28 : /[.,']/.test(ch) ? 0.3 : /[1il]/.test(ch) ? 0.44 : /[0-9]/.test(ch) ? 0.7 : /[mw]/.test(ch) ? 0.92 : 0.64;
  return Math.max(1, em - text.length * 0.04);
}

// type on each colour field: navy on sky and orange (white there is under 3:1), white on magenta (4.9:1)
const ON_FIELD: Record<Tone, string> = { sky: "text-pkf-navy", orange: "text-pkf-navy", magenta: "text-white", gold: "text-pkf-navy" };

/**
 * One checked figure on its colour field: the number as big as its line allows (up to `cap`), rising out of a mask,
 * and the rest of the sentence and its source under it. `width` is the CSS width the number may fill.
 */
function FieldFigure({ fact, tone, width, cap, restClass, className = "" }: { fact: WhyFact; tone: Tone; width: string; cap: string; restClass: string; className?: string }) {
  const { words } = useFact(fact);
  if (!words.figure) return null;
  const size = `min(${cap}, calc(${width} / ${figureEm(words.figure).toFixed(2)}))`;
  return (
    <div className={`${ON_FIELD[tone]} ${className}`}>
      {words.pre && (
        <p data-up className="mb-1 text-[clamp(1.4rem,0.9rem+1.6vw,2.4rem)] font-extrabold leading-tight">
          {words.pre}
        </p>
      )}
      <p className="rise-mask">
        <span data-rise className="why-giant block" style={{ fontSize: size }}>
          {words.figure}
        </span>
      </p>
      <p data-up className={`mt-3 max-w-[30ch] font-extrabold leading-[1.12] tracking-[-0.02em] ${restClass}`}>
        {words.rest}
      </p>
      <div data-up>
        <Source fact={fact} field={tone} className="mt-3" />
      </div>
    </div>
  );
}

/** A short muted clip that plays only while its chapter is showing (the pinned story keeps every chapter in view). */
function ChapterClip({ src, poster, label, load, play, className = "", position }: { src: string; poster: string; label: string; load: boolean; play: boolean; className?: string; position?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (play) v.play().catch(() => {});
    else v.pause();
  }, [play, load]);
  return (
    <video
      ref={ref}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
      style={position ? { objectPosition: position } : undefined}
      src={load ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      disablePictureInPicture
    />
  );
}

const S = "/home/story/";

function NycLink({ c, className = "" }: { c: HomeCopy["why"]; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!NYC_VIDEO_URL) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={`group inline-flex min-h-[48px] items-center gap-3 rounded-[3px] bg-pkf-magenta px-5 py-3 text-start text-white shadow-[0_18px_30px_-20px_rgba(14,35,75,0.7)] transition-transform duration-300 hover:-translate-y-0.5 ${className}`}
        >
          <Play size={22} className="shrink-0 fill-current" aria-hidden="true" />
          <span className="text-lg font-extrabold leading-tight">{c.nyc}</span>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <Instagram size={16} aria-hidden="true" />
            {c.nycMeta}
          </span>
        </button>
      </DialogTrigger>
      <DialogContent
        data-lenis-prevent
        overlayClassName="bg-[#e6f5fc]/85 backdrop-blur-sm"
        className="max-h-[92svh] w-[min(94vw,600px)] max-w-none gap-0 overflow-y-auto rounded-[4px] border-0 bg-white p-0 shadow-[0_40px_80px_-40px_rgba(14,35,75,0.55)]"
      >
        <div className="flex items-center gap-3 px-6 pb-4 pt-5 pe-14">
          <DialogTitle className="text-xl font-extrabold leading-tight text-pkf-navy">{c.nycTitle}</DialogTitle>
        </div>
        <DialogDescription className="sr-only">{c.nycMeta}</DialogDescription>
        <div className="px-3 pb-3 sm:px-6">{open && <InstagramEmbed url={NYC_VIDEO_URL} fallback={c.nycOpen} />}</div>
        <p className="px-6 pb-5 pt-1 text-end">
          <a
            href={NYC_VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 text-base font-extrabold text-pkf-navy underline decoration-2 underline-offset-4 hover:text-pkf-magenta"
          >
            {c.nycOpen}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}

function PartnerLogos({ logos, label, className = "", itemClass = "", pop = false }: { logos: PartnerEntry[]; label: string; className?: string; itemClass?: string; pop?: boolean }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const shown = logos.filter((p) => !hidden.has(p.id));
  if (!shown.length) return null;
  return (
    <ul className={className} aria-label={label}>
      {shown.map((p) => (
        <li key={p.id} className={`flex items-center justify-center ${itemClass}`} {...(pop ? { "data-pop": "" } : {})}>
          <img
            src={p.logoUrl!}
            alt={p.name}
            loading="lazy"
            decoding="async"
            onError={() => setHidden((s) => new Set(s).add(p.id))}
            className="h-12 w-auto max-w-[130px] object-contain md:h-14 md:max-w-[150px]"
          />
        </li>
      ))}
    </ul>
  );
}

function useCountriesLive(enabled: boolean) {
  const { data: rows } = useCountryCounts(enabled);
  return useMemo(() => (rows ? new Set(rows.map((r) => normalizeCountry(r.country))).size : undefined), [rows]);
}

function PartnersMore() {
  const { lang } = useLanguage();
  return <>{lang === "es" ? "Y muchos más" : "And many more"}</>;
}

/** The 6.3 billion online: a small line above the opening sentence, with its source. */
function ConnectedFact({ className = "" }: { className?: string }) {
  const { words } = useFact(WHY_FACTS.connected);
  if (!words.figure) return null;
  return (
    <div className={className}>
      <p className="text-[clamp(1.1rem,0.8rem+0.9vw,1.5rem)] font-bold leading-snug">
        {words.pre ? `${words.pre} ` : ""}
        <span className="tag-bar tag-bar--sky font-black">{words.figure}</span> {words.rest}
      </p>
      <Source fact={WHY_FACTS.connected} className="mt-1.5" />
    </div>
  );
}

/* ================================================================ the pinned story (computer) */

// timeline positions (in timeline seconds) where each chapter takes over; the scroll length follows the total
const AT = { lone: 1.6, wars: 3.0, pov: 4.4, turn: 5.8, pr: 7.9, world: 9.7, end: 12.2 };
const CHAPTER_STARTS = [0, AT.lone - 0.2, AT.wars - 0.2, AT.pov - 0.2, AT.turn - 0.2, AT.pr - 0.2, AT.world - 0.2];
// screen heights of scrolling per timeline second (less on a touch screen, such as a tablet held sideways, so the pinned
// story never holds the thumb for long)
const vhPerUnit = () => (window.matchMedia?.("(pointer: coarse)").matches ? 0.42 : 0.6);

/*
 * The ribbon's path on the pinned stage (fractions of the screen). It comes in low from the left edge, under the words,
 * rises into one open loop round the four frames on the right, and leaves low on the right edge.
 * Keys: 0 start (off screen), 1 low left, 2 loop starts, 3 loop ends, 4 off the right edge, 5 the far end.
 */
const LOOP_X = 0.72;
const LOOP_Y = 0.46;
const LOOP_R = 0.33; // of the screen height (less on a narrow laptop); the loop starts and ends near LOOP_Y + LOOP_R
// 10 Dec 2026: the ribbon is now always whole (Simone: a ribbon never visibly ends), so it keeps to the low run the
// words were laid out to clear, under every chapter, and no longer loops round the frames (a loop that stays put would
// sit behind the reasons' big numbers). Keys 0..4, both ends off the screen.
const DESK_PATH: StoryAnchor[] = [
  { x: -0.24, y: 0.84 },
  { x: 0.28, y: 0.87 },
  { x: 0.7, y: 0.835 },
  { x: 1.24, y: 0.86 },
  { x: 1.9, y: 0.84 },
];
const deskPx = (w: number) => Math.round(Math.min(88, Math.max(56, w * 0.05)));
const deskLoop = (w: number, h: number) => Math.round(Math.min(h * LOOP_R, w * 0.21));

// how wide the reasons' numbers may grow (they stay clear of the frames drifting at the right edge)
const BIG_W = "min(100vw, 1440px) * 0.74";
const MID_W = "min(100vw, 1440px) * 0.36";

// the four frames: [x, y, rotation]. NEAR and TOGETHER are in card widths/heights from the loop's centre; APART and
// EDGE are fractions of the screen.
const NEAR = [
  [-0.56, -0.58, -4],
  [0.58, -0.55, 3],
  [-0.6, 0.6, 2],
  [0.57, 0.62, -3],
];
const APART = [
  [0.56, 0.04, -9],
  [1.0, 0.16, 8],
  [0.64, 0.98, 6],
  [1.04, 0.76, -7],
];
// during the reasons the frames drift at the right edge, half off the screen, a little further each beat
const EDGE = [
  [
    [0.97, 0.1, 9],
    [1.06, 0.42, -6],
    [0.99, 0.75, 7],
    [0.8, 1.03, -9],
  ],
  [
    [0.955, 0.07, 11],
    [1.045, 0.39, -4],
    [0.975, 0.72, 9],
    [0.775, 1.0, -11],
  ],
  [
    [0.94, 0.04, 13],
    [1.03, 0.36, -2],
    [0.96, 0.69, 11],
    [0.75, 0.97, -13],
  ],
];
const TOGETHER = [
  [-0.48, -0.47, -3],
  [0.49, -0.5, 2.5],
  [-0.47, 0.49, 2],
  [0.5, 0.46, -2.5],
];

function PinnedStory() {
  const { lang } = useLanguage();
  const c = useHomeCopy().why;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ribbonRef = useRef<StoryRibbonHandle>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const [chapter, setChapter] = useState(0);
  const [reached, setReached] = useState(0);
  const near = useInView(sectionRef, { once: true, margin: "400px 0px" });
  const countries = useCountriesLive(near);
  const { data: partners } = usePartnerDirectory();
  const logos = useMemo(() => majorPartnerLogos(partners, 8), [partners]);

  useEffect(() => setReached((r) => Math.max(r, chapter)), [chapter]);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(stage);
      const layer = (name: string) => q(`[data-beat="${name}"]`)[0] as HTMLElement;
      const b1 = layer("b1");
      const later = ["lone", "wars", "pov", "turn", "pr", "world"].map(layer);
      gsap.set(later, { autoAlpha: 0 });
      const cards = q("[data-card]") as HTMLElement[];
      const togethers = q("[data-card] [data-together]");

      // where a frame sits, worked out from the screen and the frame's own size each time the layout is measured
      const W = () => stage.clientWidth;
      const H = () => stage.clientHeight;
      const rel = (set: number[][]) => ({
        x: (i: number, el: HTMLElement) => LOOP_X * W() + set[i][0] * el.offsetWidth,
        y: (i: number, el: HTMLElement) => LOOP_Y * H() + set[i][1] * el.offsetHeight,
        rotation: (i: number) => set[i][2],
      });
      const abs = (set: number[][]) => ({
        x: (i: number) => set[i][0] * W(),
        y: (i: number) => set[i][1] * H(),
        rotation: (i: number) => set[i][2],
      });

      // the ribbon is drawn by key positions (see DESK_PATH): t is where its tail is, h where its head is
      // (one ribbon from start to end: it draws in, loops, and has its tail pulled through, never faded or swapped)
      const rib = { t: 0, h: 0 };
      // 10 Dec 2026 (Simone: a ribbon never visibly ends): always the whole ribbon, both ends off the screen's edges,
      // so no head or tail is ever on screen; the timeline still tweens rib, which no longer moves it
      const drawRib = () => ribbonRef.current?.setKeys(0, 4);

      // the ribbon is redrawn whenever the timeline renders, and after every refresh (which renders it silently)
      const tl = gsap.timeline({ defaults: { ease: "power2.out", duration: 0.4 }, onUpdate: drawRib });
      const inn = (el: HTMLElement, at: number) => {
        at -= 0.1;
        tl.set(el, { autoAlpha: 1, y: 0 }, at);
        const bars = el.querySelectorAll("[data-bar]");
        if (bars.length) tl.fromTo(bars, { scaleX: 0 }, { scaleX: 1, duration: 0.42, ease: "power3.inOut", stagger: 0.18 }, at);
        const rises = el.querySelectorAll("[data-rise]");
        if (rises.length) tl.fromTo(rises, { yPercent: 112 }, { yPercent: 0, duration: 0.45, stagger: 0.05 }, at + 0.14);
        const ups = el.querySelectorAll("[data-up]");
        if (ups.length) tl.fromTo(ups, UP_FROM, { ...UP_TO, duration: 0.4, stagger: 0.07 }, at + 0.22);
        const clips = el.querySelectorAll("[data-clip]");
        if (clips.length)
          tl.fromTo(clips, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power3.inOut", stagger: 0.12 }, at + 0.05);
        const slides = el.querySelectorAll("[data-slide]");
        // colour blocks wipe in (a fading brand colour reads as pastel)
        if (slides.length)
          tl.fromTo(slides, { x: 120, clipPath: "inset(0% 0% 0% 100%)" }, { x: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power3.out", stagger: 0.1 }, at + 0.05);
        const pops = el.querySelectorAll("[data-pop]");
        if (pops.length) tl.fromTo(pops, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2)", stagger: 0.05 }, at + 0.45);
      };
      // a chapter leaves by wiping up and away (never a fade, so its colours never go pale on the way out)
      const out = (el: HTMLElement, at: number) => {
        tl.fromTo(el, { clipPath: "inset(0% 0% 0% 0%)", y: 0 }, { clipPath: "inset(0% 0% 100% 0%)", y: -60, duration: 0.3, ease: "power2.in", immediateRender: false }, at);
        tl.set(el, { autoAlpha: 0 }, at + 0.3);
      };

      // 1. connected, then disconnected: the second line rises in as the story comes up the screen, so the first beat
      // is whole when the pin starts; then the frames drift apart and the tip peeks
      gsap.set(cards, { xPercent: -50, yPercent: -50, transformOrigin: "50% 50%" });
      gsap.fromTo(
        q(".why-l2 [data-rise]"),
        { yPercent: 112 },
        { yPercent: 0, ease: "power2.out", stagger: 0.06, scrollTrigger: { trigger: section, start: "top 60%", end: "top 6%", scrub: 0.6, invalidateOnRefresh: true } },
      );
      tl.fromTo(cards, { ...rel(NEAR) }, { ...abs(APART), duration: 1.05, ease: "power1.inOut", stagger: 0.04 }, 0.2);
      tl.fromTo(rib, { t: 0, h: 0 }, { t: 0, h: 0.85, duration: 0.7, ease: "power1.out", immediateRender: false }, 0.75);
      out(b1, AT.lone - 0.3);
      // 2-4. the reasons: each wipes in on its own full-bleed colour field (sky from the left, orange from below,
      // magenta from the right), the frames drift at the right edge, and the ribbon's tip reaches a little further
      const [fLone, fWars, fPov] = ["lone", "wars", "pov"].map((n) => q(`[data-field="${n}"]`)[0]);
      const wipe = { duration: 0.42, ease: "power3.inOut" };
      const full = "inset(0% 0% 0% 0%)";
      tl.fromTo(fLone, { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: full, ...wipe }, AT.lone - 0.38);
      tl.fromTo(fWars, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: full, ...wipe }, AT.wars - 0.32);
      tl.set(fLone, { autoAlpha: 0 }, AT.wars + 0.15);
      tl.fromTo(fPov, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: full, ...wipe }, AT.pov - 0.32);
      tl.set(fWars, { autoAlpha: 0 }, AT.pov + 0.15);
      // and the last field lifts away, back to the white page, as the turn begins
      tl.fromTo(fPov, { clipPath: full }, { clipPath: "inset(0% 0% 100% 0%)", ...wipe, immediateRender: false }, AT.turn - 0.36);
      [AT.lone, AT.wars, AT.pov].forEach((at, i) => {
        tl.to(cards, { ...abs(EDGE[i]), duration: i ? 0.9 : 0.55, ease: i ? "sine.inOut" : "power2.inOut", stagger: 0.03 }, at - 0.4);
        tl.fromTo(rib, { t: 0, h: 0.85 + i * 0.3 }, { t: 0, h: 1.15 + i * 0.3, duration: 0.45, ease: "power2.out", immediateRender: false }, at - 0.3);
      });
      inn(later[0], AT.lone);
      out(later[0], AT.wars - 0.3);
      inn(later[1], AT.wars);
      out(later[1], AT.pov - 0.3);
      inn(later[2], AT.pov);
      out(later[2], AT.turn - 0.3);
      // 5. kindness: the ribbon sweeps in and loops, the frames come together, and each moves on to its kind moment
      tl.fromTo(rib, { t: 0, h: 1.75 }, { t: 0, h: 4.3, duration: 1.5, ease: "power1.inOut", immediateRender: false }, AT.turn - 0.25);
      tl.to(cards, { ...rel(TOGETHER), duration: 0.9, ease: "power3.out", stagger: 0.07 }, AT.turn + 0.15);
      tl.fromTo(togethers, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: "none", stagger: 0.12 }, AT.turn + 0.95);
      inn(later[3], AT.turn + 0.05);
      out(later[3], AT.pr - 0.3);
      // the background ribbon swaps with the chapters: the opening chapters' one leaves with the kindness chapter, the
      // one for Puerto Rico and the world comes in with Puerto Rico (thread.tsx, pieces 1 and 13)
      const ribA = q(".story-rib-a");
      const ribB = q(".story-rib-b");
      const ribC = q(".story-rib-c");
      gsap.set([ribB, ribC], { autoAlpha: 0 });
      tl.fromTo(ribA, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, ease: "power2.in", immediateRender: false }, AT.pr - 0.3);
      tl.fromTo(ribB, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, AT.pr - 0.05);
      // 6. Puerto Rico: the frames make way for the island's clips, the ribbon carries on behind them
      tl.to(cards, { x: (i: number, el: HTMLElement) => LOOP_X * W() + TOGETHER[i][0] * el.offsetWidth + W() * 0.55, rotation: 8, duration: 0.5, ease: "power2.in", stagger: 0.05 }, AT.pr - 0.5);
      tl.fromTo(rib, { t: 0, h: 4.3 }, { t: 1.75, h: 4.7, duration: 0.7, ease: "power1.in", immediateRender: false }, AT.pr - 0.55);
      inn(later[4], AT.pr);
      out(later[4], AT.world - 0.3);
      // 7. the world: the loop closes round the live country count and the goal, then the ribbon is pulled through
      // its loop and away to the right as the story hands over to the next section
      inn(later[5], AT.world);
      // (11 Dec) and the world chapter gets its own (piece 17), swapped in the same way, so no ribbon end is left showing
      // where a Puerto Rico clip used to hide it
      tl.fromTo(ribB, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, ease: "power2.in", immediateRender: false }, AT.world - 0.3);
      tl.fromTo(ribC, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, AT.world - 0.05);
      // the tail waits just left of the loop (clear of the words), then the whole ribbon is pulled through and away
      tl.fromTo(rib, { t: 1.75, h: 4.7 }, { t: 1.75, h: 4.75, duration: 0.6, ease: "power1.inOut", immediateRender: false }, AT.world - 0.3);
      tl.fromTo(rib, { t: 1.75, h: 4.75 }, { t: 3.6, h: 5, duration: 1.1, ease: "power1.in", immediateRender: false }, AT.end - 1.1);

      const total = tl.duration();
      stRef.current = ScrollTrigger.create({
        animation: tl,
        trigger: section,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * total * vhPerUnit())}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: drawRib,
        onUpdate: (self) => {
          const t = self.progress * total;
          let idx = 0;
          CHAPTER_STARTS.forEach((s, i) => {
            if (t >= s) idx = i;
          });
          setChapter((p) => (p === idx ? p : idx));
          if (barRef.current) barRef.current.style.transform = `scaleX(${self.progress})`;
        },
      });
    }, stage);
    return () => {
      stRef.current = null;
      ctx.revert();
    };
  }, []);

  const goTo = (i: number) => {
    const st = stRef.current;
    if (!st) return;
    const total = AT.end;
    const t = i === 0 ? 0 : CHAPTER_STARTS[i] + 0.85;
    window.scrollTo({ top: st.start + (st.end - st.start) * Math.min(1, t / total), behavior: "smooth" });
  };

  const container = "relative mx-auto flex h-full max-w-[1440px] items-center px-10 pb-[96px] pt-[96px] xl:px-14";
  // the opening and the kindness chapter sit high on the left, over the ribbon's low run
  const high = "relative mx-auto flex h-full max-w-[1440px] items-start px-10 pb-[96px] pt-[15svh] xl:px-14";
  const reason = "text-[clamp(1.5rem,min(2.3vw,4.2svh),2.6rem)]";
  // the reasons sit high on their fields: clear of the ribbon's low run on the left and the frames at the right edge
  const field = "relative mx-auto flex h-full max-w-[1440px] items-start px-10 pb-[96px] pt-[13svh] xl:px-14";

  return (
    <section ref={sectionRef} aria-label={c.label} className="relative bg-white text-pkf-navy">
      <div ref={stageRef} className="why-stage relative overflow-hidden">
        {/* the reasons' colour fields: full bleed, wiped in one over the other, under the ribbon and the frames */}
        <div className="absolute inset-0 z-0" aria-hidden="true">
          <div data-field="lone" className="absolute inset-0 bg-pkf-sky" />
          <div data-field="wars" className="absolute inset-0 bg-pkf-orange" />
          <div data-field="pov" className="absolute inset-0 bg-pkf-magenta" />
        </div>

        {/* (no background ribbon piece here: the story's own ribbon is this section's ribbon, and its words change under
            it as the story plays) */}

        {/* the page's background ribbon on the pinned story (thread.tsx, piece 1), whole and still, both ends off the
            screen. 10 Dec 2026, round 5: it lies OVER the reasons' colour fields (it used to lie under them, and each
            field cut it off as it wiped in; Simone: "a ribbon that's cut off"), so the fields now wipe in under it. It
            keeps clear of the words of every chapter, white or coloured, and of the chapter rail, and passes behind the
            people's photos. Gold, so it shows on white, sky, orange and magenta alike. */}
        {/* (two pieces: the first for the opening chapters, the second for Puerto Rico and the world, each kept clear of
            its own chapters' words, so each has room to swirl; the story swaps them as Puerto Rico comes in) */}
        <ThreadPiece k={1} className="story-rib-a z-[1]" scope='[data-beat="b1"],[data-beat="lone"],[data-beat="wars"],[data-beat="pov"],[data-beat="turn"],nav' all />
        <ThreadPiece k={13} className="story-rib-b z-[1]" scope='[data-beat="pr"],[data-beat="world"],nav' all />
        <ThreadPiece k={17} className="story-rib-c z-[1]" scope='[data-beat="world"],nav' all />

        {/* the four people, over the ribbon */}
        <div className="absolute inset-0 z-[2]">
          {PEOPLE.map((id, i) => (
            <PersonCard key={id} id={id} i={i} show="apart" sizes="300px" className="absolute left-0 top-0 w-[clamp(200px,19vw,300px)] will-change-transform" />
          ))}
        </div>

        <div className="absolute inset-0 z-[3]">
          {/* 1. connected */}
          <div data-beat="b1" className="why-layer">
            <div className={high}>
              <div className="max-w-[min(640px,44vw)]">
                <ConnectedFact />
                <h2 className="mt-7 text-[clamp(2.2rem,min(3.7vw,6.6svh),4.3rem)] leading-[1.04] tracking-[-0.035em]">
                  <span className="hl-light block">{c.line1}</span>
                  <span className="why-l2 hl-heavy block">
                    {c.line2.split(" ").map((w, i, all) => (
                      <span key={i}>
                        <span className="rise-mask">
                          <span data-rise className="rise-word">
                            {w}
                          </span>
                        </span>
                        {i < all.length - 1 ? " " : null}
                      </span>
                    ))}
                  </span>
                </h2>
              </div>
            </div>
          </div>

          {/* 2-4. the reasons, each on its own colour field (the fields sit under the ribbon and the frames, below) */}
          <div data-beat="lone" className="why-layer">
            <div className={field}>
              <div className="w-full">
                <p data-up className="tag-bar tag-bar--white tag-tilt-l text-2xl font-extrabold">{c.loneliness}</p>
                <FieldFigure fact={WHY_FACTS.loneliness} tone="sky" width={BIG_W} cap="34svh" restClass={reason} className="mt-5" />
              </div>
            </div>
          </div>

          {/* 3. war, and the people forced from their homes */}
          <div data-beat="wars" className="why-layer">
            <div className={field}>
              <div className="grid w-full grid-cols-12 gap-10">
                <div className="col-span-5">
                  <p data-up className="tag-bar tag-bar--white tag-tilt-r text-2xl font-extrabold">{c.wars}</p>
                  <FieldFigure fact={WHY_FACTS.wars} tone="orange" width={BIG_W} cap="34svh" restClass={reason} className="mt-5" />
                </div>
                <div className="col-span-5 col-start-7 self-center pt-[6svh]">
                  <FieldFigure fact={WHY_FACTS.displaced} tone="orange" width={MID_W} cap="17svh" restClass="text-[clamp(1.3rem,min(1.9vw,3.4svh),2.1rem)]" />
                </div>
              </div>
            </div>
          </div>

          {/* 4. poverty */}
          <div data-beat="pov" className="why-layer">
            <div className={field}>
              <div className="w-full">
                <p data-up className="tag-bar tag-bar--white tag-tilt-l text-2xl font-extrabold">{c.poverty}</p>
                <FieldFigure fact={WHY_FACTS.poverty} tone="magenta" width={BIG_W} cap="34svh" restClass={reason} className="mt-5" />
              </div>
            </div>
          </div>

          {/* 5. kindness */}
          <div data-beat="turn" className="why-layer">
            <div className={high}>
              <div className="max-w-[min(620px,43vw)]">
                <h2 className="text-[clamp(2.4rem,min(4.4vw,8svh),5.2rem)] leading-[1.02] tracking-[-0.04em]">
                  <span className="rise-mask block">
                    <span data-rise className="hl-light block">
                      {c.turn1}
                    </span>
                  </span>
                  <span className="rise-mask block">
                    <span data-rise className="hl-heavy block">
                      {c.turn2}
                    </span>
                  </span>
                </h2>
                <p data-up className="mt-7 max-w-[36ch] text-[clamp(1.15rem,min(1.6vw,2.9svh),1.65rem)] font-semibold leading-snug">
                  {c.turnBody}
                </p>
              </div>
            </div>
          </div>

          {/* 6. Puerto Rico: the words sit high, clear of the ribbon's low run */}
          <div data-beat="pr" className="why-layer">
            <div className={high.replace("pt-[15svh]", "pt-[12svh]")}>
              <div className="grid w-full grid-cols-12 items-center gap-10">
                <div className="relative z-[2] col-span-5">
                  <p data-up className="tag-bar tag-bar--gold tag-tilt-l text-xl font-extrabold">{c.prTag}</p>
                  <p data-up className="mt-6 text-[clamp(1.6rem,min(2.3vw,4svh),2.5rem)] font-semibold leading-[1.12] tracking-[-0.02em]">
                    {c.pr1}
                  </p>
                  <p data-up className="mt-5 text-[clamp(1.05rem,min(1.3vw,2.4svh),1.35rem)] font-semibold leading-snug">{c.pr2}</p>
                  <p className="mt-3">
                    <span className="relative inline-block">
                      <span data-bar className="absolute inset-x-[-0.1em] inset-y-[0.06em] origin-left bg-pkf-gold" aria-hidden="true" />
                      <span className="rise-mask relative block">
                        <span data-rise className="block text-[clamp(2rem,min(3.3vw,5.8svh),3.6rem)] font-black leading-[1.02] tracking-[-0.04em]">
                          {c.prBig}
                        </span>
                      </span>
                    </span>
                    <span data-up className="hl-heavy mt-2 block text-[clamp(1.3rem,min(1.9vw,3.4svh),2.1rem)] leading-tight tracking-[-0.02em]">
                      {c.prRecord}
                    </span>
                  </p>
                </div>
                <div className="relative col-span-7 h-[min(64svh,620px)]">
                  <figure data-clip className="absolute end-0 top-0 aspect-video w-[66%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
                    <ChapterClip src={`${S}pr-aerial.mp4`} poster={`${S}pr-aerial.webp`} label={c.prAerial} load={reached >= 4} play={chapter === 5} />
                    <figcaption className="tag-bar tag-bar--white absolute bottom-3 start-3 text-sm font-extrabold">Puerto Rico</figcaption>
                  </figure>
                  <figure data-clip className="absolute start-[2%] top-[30%] aspect-video w-[44%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
                    <ChapterClip src={`${S}pr-group.mp4`} poster={`${S}pr-group.webp`} label={c.prGroup} load={reached >= 4} play={chapter === 5} />
                  </figure>
                  <figure data-clip className="absolute bottom-[4%] end-[8%] aspect-[16/10] w-[40%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
                    <ChapterClip src={`${S}pr-shirts.mp4`} poster={`${S}pr-shirts.webp`} label={c.prShirts} load={reached >= 4} play={chapter === 5} position="50% 40%" />
                    <figcaption className="tag-bar tag-bar--magenta absolute bottom-3 start-3 text-sm font-extrabold">Pásalo Pa'lante, 2025</figcaption>
                  </figure>
                </div>
              </div>
            </div>
          </div>

          {/* 7. the world: the words, the video and some partners on the left; the live count inside the ribbon's loop */}
          <div data-beat="world" className="why-layer">
            <div className={container}>
              <div className="max-w-[min(600px,40vw)]">
                <p data-up className="tag-bar tag-bar--magenta tag-tilt-r text-xl font-extrabold">{c.worldTag}</p>
                <h2 className="mt-5 text-[clamp(2.1rem,min(3.4vw,6svh),4rem)] leading-[1.03] tracking-[-0.04em]">
                  <span className="rise-mask block">
                    <span data-rise className="hl-light block [text-wrap:balance]">
                      {c.world1}
                    </span>
                  </span>
                  <span className="rise-mask block">
                    <span data-rise className="hl-heavy block">
                      {c.world2}
                    </span>
                  </span>
                </h2>
                <p data-up className="mt-5 max-w-[44ch] text-[clamp(1rem,min(1.2vw,2.2svh),1.3rem)] font-semibold leading-snug">
                  {c.worldBody}
                </p>
                <div data-up className="mt-6">
                  <NycLink c={c} />
                </div>
                {logos.length > 0 && (
                  <div className="mt-6">
                    <PartnerLogos logos={logos} label={c.partnersAlt} pop className="grid grid-cols-4 items-center gap-x-6 gap-y-3" itemClass="h-[clamp(2rem,5svh,2.75rem)]" />
                    <p data-up className="mt-2">
                      <Link to="/partners" className="inline-flex min-h-[44px] items-center gap-2 text-base font-extrabold underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
                        <PartnersMore />
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${LOOP_X * 100}%`, top: `${LOOP_Y * 100}%`, width: "min(31vw, 52svh, 500px)" }}
            >
              <div data-slide className="bg-pkf-sky px-7 py-6 xl:px-8 xl:py-7">
                <p className="flex flex-wrap items-end gap-x-4 gap-y-1">
                  {reached >= 6 ? (
                    <RollingNumber value={countries} locale={locale} placeholder="00" className="giant text-[clamp(4.5rem,min(7.4vw,14svh),9rem)] leading-[0.9]" />
                  ) : (
                    <span className="giant text-[clamp(4.5rem,min(7.4vw,14svh),9rem)] leading-[0.9]" aria-hidden="true">
                      00
                    </span>
                  )}
                  <span className="max-w-[13ch] pb-2 text-lg font-extrabold leading-tight xl:text-xl">{c.countries}</span>
                </p>
                <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t-[3px] border-pkf-navy pt-3">
                  <span className="tag-bar tag-bar--gold text-[clamp(1.5rem,min(2.2vw,4svh),2.4rem)] font-black tracking-[-0.03em]">{c.goal}</span>
                  <span className="text-base font-extrabold xl:text-lg">{c.goalLabel}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* the chapter rail */}
        <nav aria-label={c.chaptersLabel} className="why-rail absolute inset-x-0 bottom-0 z-[4]">
          <div className="mx-auto max-w-[1440px] px-10 pb-6 xl:px-14">
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-1">
              {c.chapters.map((label, i) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={chapter === i ? "step" : undefined}
                    className={`min-h-[44px] rounded-[2px] px-2.5 py-1 text-sm font-bold ${
                      chapter === i ? "bg-pkf-magenta text-white" : "bg-white/90 text-pkf-navy hover:bg-pkf-sky-wash"
                    }`}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ol>
            <span className="mt-2 block h-[4px] w-full bg-pkf-hair" aria-hidden="true">
              <span ref={barRef} className="why-rail__bar block h-full w-full bg-pkf-sky" style={{ transform: "scaleX(0)" }} />
            </span>
          </div>
        </nav>
      </div>
    </section>
  );
}

/* ================================================================ the scroll-linked column (phones, small screens) */

function Chapter({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[760px] px-5 md:px-10 ${className}`}>{children}</div>;
}

// the frames on a phone: [x, y, rotation], as fractions of the frames box
const M_NEAR = [
  [0.27, 0.27, -4],
  [0.73, 0.25, 3],
  [0.27, 0.74, 2],
  [0.73, 0.76, -3],
];
const M_APART = [
  [0.06, 0.12, -10],
  [0.95, 0.06, 9],
  [0.1, 0.94, 7],
  [0.93, 0.9, -8],
];
const M_TOGETHER = [
  [0.31, 0.32, -3],
  [0.69, 0.31, 2.5],
  [0.31, 0.69, 2],
  [0.69, 0.68, -2.5],
];
const M_FROM = [
  [-0.5, -0.1, -14],
  [1.5, 0.0, 12],
  [-0.5, 1.1, 10],
  [1.5, 1.0, -12],
];

// the ribbon on a phone, one stretch per chapter, each running from one edge of the screen to the other
const M_TIP: StoryAnchor[] = [
  { x: -0.9, y: 0.5 },
  { x: 0.35, y: 0.42 },
  { x: 1.4, y: 0.55 },
];
// the kindness loop on a phone is taller than the four frames, so it shows above and below them as it wraps round
const M_LOOP_R = 0.44; // of the frames box height
const M_LOOP: StoryAnchor[] = [
  { x: -0.4, y: 0.92 },
  { x: 0.5, y: 0.5, loop: true },
  { x: 1.4, y: 0.9 },
];
const M_PR: StoryAnchor[] = [
  { x: -0.25, y: 0.82 },
  { x: 0.42, y: 0.5 },
  { x: 1.25, y: 0.14 },
];
const M_WORLD: StoryAnchor[] = [
  { x: -0.25, y: 0.94 },
  { x: 0.5, y: 0.7 },
  { x: 1.25, y: 0.12 },
];
const mPx = (w: number) => Math.round(Math.min(40, Math.max(24, w * 0.068)));

/**
 * Move the frames from their resting place (`base`, where CSS puts them, so reduced motion and the first paint already
 * look right) to a set of poses, all as fractions of their box.
 */
function poseVars(set: number[][], base: number[][], box: () => HTMLElement) {
  return {
    x: (i: number) => (set[i][0] - base[i][0]) * box().clientWidth,
    y: (i: number) => (set[i][1] - base[i][1]) * box().clientHeight,
    rotation: (i: number) => set[i][2],
  };
}

/** A frame resting at a pose; GSAP moves the outer box, the card itself stays centred on it. */
function PlacedCard({ id, i, at, show, width }: { id: (typeof PEOPLE)[number]; i: number; at: number[]; show: "apart" | "together"; width: string }) {
  return (
    <div data-pos className="absolute" style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%`, transform: `rotate(${at[2]}deg)` }}>
      <div className="-translate-x-1/2 -translate-y-1/2">
        <PersonCard id={id} i={i} show={show} sizes={width} className={width === "36vw" ? "w-[36vw] max-w-[270px]" : "w-[40vw] max-w-[300px]"} />
      </div>
    </div>
  );
}

function ScrollStory() {
  const { lang } = useLanguage();
  const c = useHomeCopy().why;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "400px 0px" });
  const countries = useCountriesLive(near);
  const { data: partners } = usePartnerDirectory();
  const logos = useMemo(() => majorPartnerLogos(partners, 8), [partners]);

  // 1. connected: the frames drift apart and the second line lands as the chapter passes; the ribbon's tip peeks in
  const openRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<StoryRibbonHandle>(null);
  useScrub(
    openRef,
    (tl, q) => {
      const box = () => q("[data-frames]")[0] as HTMLElement;
      const cards = q("[data-pos]");
      tl.fromTo(cards, { ...poseVars(M_NEAR, M_NEAR, box) }, { ...poseVars(M_APART, M_NEAR, box), duration: 1, ease: "power1.inOut", stagger: 0.04 }, 0.15);
      const rib = { h: 0 };
      tl.fromTo(rib, { h: 0 }, { h: 1.2, duration: 0.6, ease: "power1.out", immediateRender: false }, 0.7);
      return () => tipRef.current?.setKeys(0, 2); // always whole: both ends off the screen (never a visible end)
    },
    { start: "top 70%", end: "bottom 45%" },
  );

  // the opening's second line rises as the heading comes up the screen, and is up once the heading is all on screen
  const lineRef = useRef<HTMLHeadingElement>(null);
  useScrub(
    lineRef,
    (tl, q) => {
      tl.fromTo(q("[data-rise]"), { yPercent: 112 }, { yPercent: 0, duration: 0.5, stagger: 0.05, ease: "power2.out" }, 0);
    },
    { start: "top bottom", end: "bottom 96%" },
  );

  // 5. kindness: the frames fly in together, the ribbon loops round them, each frame moves on to its kind moment
  const turnRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<StoryRibbonHandle>(null);
  useScrub(
    turnRef,
    (tl, q) => {
      const box = () => q("[data-frames]")[0] as HTMLElement;
      const cards = q("[data-pos]");
      const rib = { h: 0 };
      tl.fromTo(q("[data-rise]"), { yPercent: 112 }, { yPercent: 0, duration: 0.4, stagger: 0.06, ease: "power2.out" }, 0);
      tl.fromTo(q("[data-up]"), UP_FROM, { ...UP_TO, duration: 0.35, ease: "power2.out" }, 0.15);
      tl.fromTo(rib, { h: 0 }, { h: 3, duration: 1.3, ease: "power1.inOut", immediateRender: false }, 0.3);
      tl.fromTo(cards, { ...poseVars(M_FROM, M_TOGETHER, box) }, { ...poseVars(M_TOGETHER, M_TOGETHER, box), duration: 0.9, ease: "power3.out", stagger: 0.07 }, 0.45);
      tl.fromTo(q("[data-together]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.1 }, 1.3);
      return () => loopRef.current?.setKeys(0, 3); // always whole: both ends off the screen
    },
    { start: "top 75%", end: "bottom 70%" },
  );

  // 6. Puerto Rico and 7. the world: words and numbers come up, the ribbon is drawn through behind the pictures
  const prRef = useRef<HTMLDivElement>(null);
  const prRib = useRef<StoryRibbonHandle>(null);
  useScrub(
    prRef,
    (tl, q) => {
      const rib = { h: 0 };
      tl.fromTo(q("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: "power3.inOut" }, 0.1);
      tl.fromTo(q("[data-rise]"), { yPercent: 112 }, { yPercent: 0, duration: 0.4, ease: "power2.out" }, 0.2);
      tl.fromTo(q("[data-clip]"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power3.inOut", stagger: 0.15 }, 0.45);
      tl.fromTo(rib, { h: 0 }, { h: 2, duration: 1, ease: "power1.inOut", immediateRender: false }, 0.5);
      return () => prRib.current?.setKeys(0, 2); // always whole: both ends off the screen
    },
    { start: "top 80%", end: "bottom 75%" },
  );
  const worldRef = useRef<HTMLDivElement>(null);
  const worldRib = useRef<StoryRibbonHandle>(null);
  useScrub(
    worldRef,
    (tl, q) => {
      const rib = { t: 0, h: 0 };
      tl.fromTo(q("[data-rise]"), { yPercent: 112 }, { yPercent: 0, duration: 0.35, stagger: 0.06, ease: "power2.out" }, 0);
      tl.fromTo(q("[data-slide]"), { x: 80, clipPath: "inset(0% 0% 0% 100%)" }, { x: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, ease: "power3.out" }, 0.25);
      tl.fromTo(rib, { h: 0 }, { h: 2, duration: 0.9, ease: "power1.inOut", immediateRender: false }, 0.35);
      tl.fromTo(q("[data-pop]"), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2)", stagger: 0.04 }, 0.8);
      return () => worldRib.current?.setKeys(0, 2); // always whole: both ends off the screen
    },
    { start: "top 80%", end: "bottom 80%", deps: [logos.length] },
  );

  // reduced motion: everything in its finished place, ribbons whole
  const whole = reduce ? 1 : undefined;

  return (
    <section ref={ref} aria-label={c.label} className="relative isolate overflow-hidden bg-white pb-16 text-pkf-navy md:pb-24">
      {/* the page's long ribbon (thread.tsx, piece 1) */}
      <ThreadPiece k={1} />
      {/* 1. connected */}
      <div ref={openRef} className="relative pt-4">
        {/* a little shorter on a short phone, so the opening line is whole on the first screen */}
        <div data-frames className="relative mx-auto h-[min(66vw,500px,34svh)] w-full max-w-[760px]">
          {PEOPLE.map((id, i) => (
            <PlacedCard key={id} id={id} i={i} at={M_NEAR[i]} show="apart" width="40vw" />
          ))}
        </div>
        <StoryRibbon ref={tipRef} anchors={M_TIP} px={mPx} pxSmall={mPx} tone="sun" progress={whole} className="relative mt-2 h-[64px] w-full" />
        <Chapter className="mt-2">
          <ConnectedFact />
          <h2 ref={lineRef} className="mt-6 text-[clamp(1.9rem,1rem+3.6vw,3.4rem)] leading-[1.06] tracking-[-0.03em]">
            <span className="hl-light block">{c.line1}</span>
            <span className="hl-heavy mt-1 block">
              {c.line2.split(" ").map((w, i, all) => (
                <span key={i}>
                  <span className="rise-mask">
                    <span data-rise className="rise-word">
                      {w}
                    </span>
                  </span>
                  {i < all.length - 1 ? " " : null}
                </span>
              ))}
            </span>
          </h2>
        </Chapter>
      </div>

      {/* 2-4. the reasons, each on its own full-bleed colour field that wipes in with the scroll (as on a computer) */}
      <div className="mt-16 md:mt-24">
        <ReasonPanel tone="sky" tag={c.loneliness} tilt="tag-tilt-l" from="inset(0% 100% 0% 0%)">
          <FieldFigure fact={WHY_FACTS.loneliness} tone="sky" width={PHONE_W} cap="40vw" restClass={phoneRest} className="mt-5" />
        </ReasonPanel>
        <ReasonPanel tone="orange" tag={c.wars} tilt="tag-tilt-r" from="inset(100% 0% 0% 0%)">
          <FieldFigure fact={WHY_FACTS.wars} tone="orange" width={PHONE_W} cap="40vw" restClass={phoneRest} className="mt-5" />
          <FieldFigure fact={WHY_FACTS.displaced} tone="orange" width={PHONE_W} cap="21vw" restClass="text-[clamp(1.2rem,0.9rem+1.4vw,1.7rem)]" className="mt-12" />
        </ReasonPanel>
        <ReasonPanel tone="magenta" tag={c.poverty} tilt="tag-tilt-l" from="inset(0% 0% 0% 100%)">
          <FieldFigure fact={WHY_FACTS.poverty} tone="magenta" width={PHONE_W} cap="40vw" restClass={phoneRest} className="mt-5" />
        </ReasonPanel>
      </div>

      {/* 5. kindness */}
      <div ref={turnRef} className="relative mt-20 md:mt-28">
        <Chapter>
          <h2 className="text-[clamp(2.3rem,1rem+5vw,4.4rem)] leading-[1.02] tracking-[-0.04em]">
            <span className="rise-mask block">
              <span data-rise className="hl-light block">
                {c.turn1}
              </span>
            </span>
            <span className="rise-mask block">
              <span data-rise className="hl-heavy block">
                {c.turn2}
              </span>
            </span>
          </h2>
          <p data-up className="mt-5 max-w-[40ch] text-lg font-semibold leading-snug md:text-xl">
            {c.turnBody}
          </p>
        </Chapter>
        <div className="relative mt-6">
          <StoryRibbon
            ref={loopRef}
            anchors={M_LOOP}
            px={mPx}
            pxSmall={mPx}
            loopR={(_w, h) => h * M_LOOP_R}
            loopRSmall={(_w, h) => h * M_LOOP_R}
            tone="sun"
            progress={whole}
            className="absolute inset-0 z-0"
          />
          <div data-frames className="relative z-[1] mx-auto h-[min(104vw,660px)] w-full max-w-[760px]">
            {PEOPLE.map((id, i) => (
              <PlacedCard key={id} id={id} i={i} at={M_TOGETHER[i]} show="together" width="36vw" />
            ))}
          </div>
        </div>
      </div>

      {/* 6. Puerto Rico */}
      <div ref={prRef} className="mt-16 md:mt-24">
        <Chapter>
          <p className="tag-bar tag-bar--gold tag-tilt-l text-lg font-extrabold">{c.prTag}</p>
          <p className="mt-5 text-[clamp(1.5rem,1rem+2vw,2.2rem)] font-semibold leading-[1.15] tracking-[-0.02em]">{c.pr1}</p>
          <p className="mt-4 text-lg font-semibold leading-snug">{c.pr2}</p>
          <p className="mt-2">
            <span className="relative inline-block">
              <span data-bar className="absolute inset-x-[-0.1em] inset-y-[0.06em] origin-left bg-pkf-gold" aria-hidden="true" />
              <span className="rise-mask relative block">
                <span data-rise className="block text-[clamp(1.8rem,1rem+3.4vw,3rem)] font-black leading-[1.05] tracking-[-0.04em]">
                  {c.prBig}
                </span>
              </span>
            </span>
            <span className="hl-heavy mt-2 block text-[clamp(1.25rem,1rem+1.2vw,1.7rem)] leading-tight">{c.prRecord}</span>
          </p>
        </Chapter>
        <div className="relative mt-8">
          <StoryRibbon ref={prRib} anchors={M_PR} px={mPx} pxSmall={mPx} tone="sun" progress={whole} className="absolute inset-0 z-0" />
          <Chapter className="relative z-[1] pb-[22%] pt-4">
            <figure data-clip className="relative aspect-video w-[86%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
              <LoopVideo src={`${S}pr-aerial.mp4`} poster={`${S}pr-aerial.webp`} label={c.prAerial} className="absolute inset-0 h-full w-full object-cover" />
              <figcaption className="tag-bar tag-bar--white absolute bottom-2 start-2 text-sm font-extrabold">Puerto Rico</figcaption>
            </figure>
            <figure data-clip className="absolute bottom-[6%] end-5 aspect-[16/10] w-[54%] overflow-hidden shadow-[0_30px_60px_-30px_rgba(14,35,75,0.7)] md:end-10">
              <LoopVideo src={`${S}pr-shirts.mp4`} poster={`${S}pr-shirts.webp`} label={c.prShirts} position="50% 40%" className="absolute inset-0 h-full w-full object-cover" />
            </figure>
          </Chapter>
        </div>
      </div>

      {/* 7. the world */}
      <div ref={worldRef} className="mt-16 md:mt-24">
        <Chapter>
          <p className="tag-bar tag-bar--magenta tag-tilt-r text-lg font-extrabold">{c.worldTag}</p>
          <h2 className="mt-5 text-[clamp(2.1rem,1rem+4.4vw,4rem)] leading-[1.03] tracking-[-0.04em]">
            <span className="rise-mask block">
              <span data-rise className="hl-light block [text-wrap:balance]">
                {c.world1}
              </span>
            </span>
            <span className="rise-mask block">
              <span data-rise className="hl-heavy block">
                {c.world2}
              </span>
            </span>
          </h2>
          <p className="mt-5 max-w-[44ch] text-lg font-semibold leading-snug">{c.worldBody}</p>
        </Chapter>
        <div className="relative mt-4 py-10">
          <StoryRibbon ref={worldRib} anchors={M_WORLD} px={mPx} pxSmall={mPx} tone="sun" progress={whole} className="absolute inset-0 z-0" />
          <Chapter className="relative z-[1]">
            <div data-slide className="bg-pkf-sky px-6 py-6 md:px-8">
              <p className="flex flex-wrap items-end gap-x-4 gap-y-1">
                <RollingNumber value={countries} locale={locale} placeholder="00" className="giant text-[clamp(4.5rem,2rem+9vw,8rem)] leading-[0.9]" />
                <span className="max-w-[13ch] pb-1 text-lg font-extrabold leading-tight">{c.countries}</span>
              </p>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t-[3px] border-pkf-navy pt-3">
                <span className="tag-bar tag-bar--gold text-[clamp(1.5rem,1rem+2vw,2.2rem)] font-black tracking-[-0.03em]">{c.goal}</span>
                <span className="text-base font-extrabold">{c.goalLabel}</span>
              </p>
            </div>
          </Chapter>
        </div>
        <Chapter>
          {logos.length > 0 && (
            <div className="mt-2">
              <PartnerLogos logos={logos} label={c.partnersAlt} pop className="grid grid-cols-3 items-center gap-x-5 gap-y-5 sm:grid-cols-4" itemClass="h-14" />
              <p className="mt-4">
                <Link to="/partners" className="inline-flex min-h-[44px] items-center gap-2 text-base font-extrabold underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
                  <PartnersMore />
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </p>
            </div>
          )}
          <NycLink c={c} className="mt-8" />
        </Chapter>
      </div>
    </section>
  );
}

const PHONE_W = "(min(100vw, 760px) - 3rem)";
const phoneRest = "text-[clamp(1.45rem,1rem+2vw,2.2rem)]";

/**
 * One reason on a phone: a full-bleed colour field that wipes in from `from` (a clip-path inset) as it comes up the
 * screen, its number rising and its words following (all with the scroll; finished at once for reduced motion).
 */
function ReasonPanel({ tone, tag, tilt, from, children }: { tone: Tone; tag: string; tilt: string; from: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // the field wipes in as it comes up the screen
  useScrub(
    ref,
    (tl) => {
      tl.fromTo(ref.current, { clipPath: from }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power3.inOut" }, 0);
    },
    { start: "top 96%", end: "top 48%" },
  );
  // and each number and line comes up on its own as it reaches the screen (a tall panel on a short phone never
  // finishes its words below the fold)
  useScrubEach(ref, "[data-rise]", { yPercent: 112 }, { yPercent: 0 }, { start: "top 100%", end: "top 76%" });
  useScrubEach(ref, "[data-up]", UP_FROM, UP_TO, { start: "top 100%", end: "top 84%" });
  return (
    <div ref={ref} className={`${FIELD[tone]} py-14 md:py-20`}>
      <Chapter>
        <p className={`tag-bar tag-bar--white ${tilt} text-xl font-extrabold`}>{tag}</p>
        {children}
      </Chapter>
    </div>
  );
}
