import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Instagram, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@shared/components/ui/dialog";
import { useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { pt } from "@/lib/ribbon";
import { normalizeCountry } from "@/lib/countryNames";
import { usePartnerDirectory, type PartnerEntry } from "@/hooks/usePartnerDirectory";
import LoopVideo from "@/components/brand/LoopVideo";
import RollingNumber from "@/components/brand/RollingNumber";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { useHomeCopy, type HomeCopy } from "./copy";
import { useCountryCounts } from "./data";
import { FadeUp, RiseHeadline } from "./motion";
import { majorPartnerLogos } from "./partners";
import { NYC_VIDEO_URL, WHY_FACTS, type WhyFact } from "./why-facts";
import InstagramEmbed from "./InstagramEmbed";
import "./home-golive.css";

/*
 * "Start with why" (Chin, 8 Dec 2026), told as a scroll story right after the hero (Simone, 9 Dec: "an interactive
 * scroll story, not a single section"). Seven chapters:
 *
 *   1. Connected: "We live in the most digitally connected age in history," over a network of phones joined by
 *      lines; as "yet we have never been more humanly disconnected." lands, the lines snap and the phones drift apart.
 *   2-4. The reasons, one per beat, each a checked figure set huge on a colour bar: loneliness, war (with the people
 *      forced from their homes), poverty. Figures and sources live in why-facts.ts.
 *   5. Kindness: "That's why we started a movement for kindness", and the phones come back together, joined this
 *      time by lines in the brand colours.
 *   6. Puerto Rico: after Hurricane Fiona, neighbours came together; Pásalo Pa'lante grew from it, and in November
 *      2025 it gathered more than 1.1 million pledges, recognised by Official World Record. Real footage from the
 *      island and the 2025 campaign, with a gold ribbon behind.
 *   7. The world: Kindness Forward takes it worldwide, the live count of countries taking part, the goal, and some
 *      of the partners (the New York City video link shows once its address is filled in).
 *
 * Then World Meditation Day, then "Now it's your turn": join, follow and share, pledge, amplify (JoinSteps).
 *
 * On a computer with room for it, the section pins and the chapters play as you scroll (GSAP ScrollTrigger, scrubbed),
 * with a chapter rail along the bottom you can also click. On phones, small screens and for reduced motion it is a
 * lighter column of the same chapters, each animating once as it comes into view (reduced motion: the end state).
 */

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
  return <div id="why">{pinned ? <PinnedStory /> : <StackedStory />}</div>;
}

/* ================================================================ the network of phones */

const COLORS = ["#00a3e0", "#d81b60", "#f37023", "#fdb813", "#0e234b"];
type Rect = { x: number; y: number; w: number; h: number };
type NetNode = { x: number; y: number; color: string; dx: number; dy: number; rot: number; tilt: number };
type NetEdge = { a: number; b: number; mx: number; my: number; color: string };
type Net = { w: number; h: number; nodes: NetNode[]; edges: NetEdge[]; scale: number };

function rng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inRect = (x: number, y: number, r: Rect, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

/** A fixed, seeded network: phones spread over the box (kept out of `avoid`), each joined to its nearest neighbours. */
function makeNet(w: number, h: number, opts: { n: number; minD: number; avoid: Rect[]; margin: number; seed: number; maxLen: number; scale: number }): Net {
  const rand = rng(opts.seed);
  const nodes: NetNode[] = [];
  for (let tries = 0; tries < 6000 && nodes.length < opts.n; tries++) {
    const x = opts.margin + rand() * (w - opts.margin * 2);
    const y = opts.margin + rand() * (h - opts.margin * 2);
    if (opts.avoid.some((r) => inRect(x, y, r, 26 * opts.scale))) continue;
    if (nodes.some((p) => Math.hypot(p.x - x, p.y - y) < opts.minD)) continue;
    const ang = rand() * Math.PI * 2;
    const dist = (34 + rand() * 60) * opts.scale;
    nodes.push({
      x,
      y,
      color: COLORS[nodes.length % COLORS.length],
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      rot: (rand() - 0.5) * 70,
      tilt: (rand() - 0.5) * 24,
    });
  }
  const crosses = (a: NetNode, b: NetNode) => {
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      if (opts.avoid.some((r) => inRect(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, r, 6))) return true;
    }
    return false;
  };
  const seen = new Set<string>();
  const edges: NetEdge[] = [];
  nodes.forEach((a, i) => {
    nodes
      .map((b, j) => ({ j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
      .filter((o) => o.j !== i && o.d < opts.maxLen)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3)
      .forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key) || crosses(a, nodes[j])) return;
        seen.add(key);
        edges.push({ a: i, b: j, mx: (a.x + nodes[j].x) / 2, my: (a.y + nodes[j].y) / 2, color: COLORS[(i + j) % 4] });
      });
  });
  return { w, h, nodes, edges, scale: opts.scale };
}

// computer: phones across the top and down the right of a 1440 x 900 screen, clear of the words (low on the left)
// and of the chapter rail (bottom)
const WIDE = makeNet(1440, 900, {
  n: 44,
  minD: 86,
  avoid: [
    { x: 0, y: 318, w: 1010, h: 470 },
    { x: 0, y: 790, w: 1440, h: 110 },
    { x: 0, y: 0, w: 1440, h: 96 },
  ],
  margin: 30,
  seed: 11,
  maxLen: 220,
  scale: 1,
});
// phone: a band of phones above the words
const TALL = makeNet(390, 300, { n: 17, minD: 64, avoid: [], margin: 22, seed: 7, maxLen: 150, scale: 0.82 });

function Network({ net, className = "", svgRef }: { net: Net; className?: string; svgRef: React.Ref<SVGSVGElement> }) {
  const pw = 22 * net.scale;
  const ph = 38 * net.scale;
  return (
    <svg ref={svgRef} viewBox={`0 0 ${net.w} ${net.h}`} preserveAspectRatio="xMidYMid slice" className={`why-net ${className}`} aria-hidden="true">
      {/* the plain connections that snap */}
      <g stroke="#0e234b" strokeWidth={1.8} strokeLinecap="round">
        {net.edges.map((e, i) => {
          const A = net.nodes[e.a];
          const B = net.nodes[e.b];
          return (
            <g key={i}>
              <line className="net-edge" x1={A.x} y1={A.y} x2={e.mx} y2={e.my} pathLength={1} strokeDasharray="1 1" strokeDashoffset={0} />
              <line className="net-edge" x1={B.x} y1={B.y} x2={e.mx} y2={e.my} pathLength={1} strokeDasharray="1 1" strokeDashoffset={0} />
            </g>
          );
        })}
      </g>
      {/* the kind connections that come back, in the brand colours */}
      <g strokeWidth={4} strokeLinecap="round">
        {net.edges.map((e, i) => {
          const A = net.nodes[e.a];
          const B = net.nodes[e.b];
          return (
            <g key={i} stroke={e.color}>
              <line className="net-mend" x1={A.x} y1={A.y} x2={e.mx} y2={e.my} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
              <line className="net-mend" x1={B.x} y1={B.y} x2={e.mx} y2={e.my} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
            </g>
          );
        })}
      </g>
      {/* the phones */}
      {net.nodes.map((n, i) => (
        <g key={i} transform={`translate(${n.x} ${n.y}) rotate(${n.tilt})`}>
          <g className="net-node" data-dx={n.dx} data-dy={n.dy} data-rot={n.rot}>
            <rect x={-pw / 2} y={-ph / 2} width={pw} height={ph} rx={3.5 * net.scale} fill={n.color} />
            <rect x={-pw / 2 + 2.6 * net.scale} y={-ph / 2 + 4 * net.scale} width={pw - 5.2 * net.scale} height={ph - 10.5 * net.scale} rx={1.2} fill="#fff" />
            <rect x={-3 * net.scale} y={ph / 2 - 4.4 * net.scale} width={6 * net.scale} height={1.6 * net.scale} rx={0.8} fill="#fff" />
          </g>
        </g>
      ))}
    </svg>
  );
}

const num = (el: Element, key: string) => Number((el as HTMLElement | SVGElement).dataset[key] ?? 0);

/** The lines snap (each half shrinks back to its phone) and the phones drift apart. */
function breakNet(svg: SVGSVGElement) {
  const tl = gsap.timeline();
  tl.to(svg.querySelectorAll(".net-edge"), { strokeDashoffset: 1, duration: 0.32, ease: "power2.in", stagger: { each: 0.003, from: "random" } }, 0);
  tl.to(
    svg.querySelectorAll(".net-node"),
    {
      x: (_i: number, el: Element) => num(el, "dx"),
      y: (_i: number, el: Element) => num(el, "dy"),
      rotation: (_i: number, el: Element) => num(el, "rot"),
      duration: 0.62,
      ease: "power2.out",
      stagger: { each: 0.004, from: "random" },
    },
    0.12,
  );
  return tl;
}

/** The phones come home and new lines draw between them, in colour. */
function mendNet(svg: SVGSVGElement) {
  const tl = gsap.timeline();
  tl.to(svg.querySelectorAll(".net-node"), { x: 0, y: 0, rotation: 0, duration: 0.5, ease: "power3.out", stagger: { each: 0.004, from: "random" } }, 0);
  tl.to(svg.querySelectorAll(".net-mend"), { strokeDashoffset: 0, duration: 0.42, ease: "power2.out", stagger: { each: 0.004, from: "random" } }, 0.3);
  return tl;
}

/* ================================================================ shared pieces */

function useFact(f: WhyFact) {
  const { lang } = useLanguage();
  const es = lang === "es";
  return { words: es ? f.es : f.en, source: (es && f.sourceEs) || f.source, url: f.url };
}

function Source({ fact, className = "" }: { fact: WhyFact; className?: string }) {
  const c = useHomeCopy().why;
  const { source, url } = useFact(fact);
  return (
    <p className={`text-sm font-semibold text-pkf-navy md:text-[0.95rem] ${className}`}>
      {c.source}{" "}
      <a href={url} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-[1.5px] underline-offset-[3px] hover:text-pkf-magenta">
        {source}
      </a>
    </p>
  );
}

type Tone = "sky" | "orange" | "magenta" | "gold";
const BAR: Record<Tone, string> = { sky: "bg-pkf-sky", orange: "bg-pkf-orange", magenta: "bg-pkf-magenta", gold: "bg-pkf-gold" };
const ON_BAR: Record<Tone, string> = { sky: "text-pkf-navy", orange: "text-pkf-navy", magenta: "text-white", gold: "text-pkf-navy" };

/** One checked figure: the number huge on a colour bar that wipes in, the rest of the sentence under it or beside it. */
function Figure({
  fact,
  tone,
  size = "lg",
  restClass = "",
  side = false,
  source = false,
}: {
  fact: WhyFact;
  tone: Tone;
  size?: "xl" | "lg" | "md";
  restClass?: string;
  /** the words beside the number (they drop under it when there is no room) */
  side?: boolean;
  /** the source note under the words */
  source?: boolean;
}) {
  const { words } = useFact(fact);
  if (!words.figure) return null;
  const sizeClass = size === "xl" ? "why-figure why-figure--xl" : size === "md" ? "why-figure why-figure--md" : "why-figure";
  const fig = (
    <p className="relative inline-block max-w-full">
      <span data-bar className={`absolute inset-x-[-0.14em] inset-y-[0.04em] origin-left ${BAR[tone]}`} aria-hidden="true" />
      <span className="rise-mask relative block">
        <span data-rise className={`block ${sizeClass} ${ON_BAR[tone]}`}>
          {words.figure}
        </span>
      </span>
    </p>
  );
  const rest = (
    <div className={side ? "min-w-0 pb-[0.3em]" : ""}>
      <p data-up className={`${side ? "max-w-[21ch]" : "mt-4 max-w-[26ch]"} font-extrabold leading-[1.12] tracking-[-0.02em] text-pkf-navy ${restClass}`}>
        {words.rest}
      </p>
      {source && (
        <div data-up>
          <Source fact={fact} className="mt-3" />
        </div>
      )}
    </div>
  );
  return (
    <div>
      {words.pre && (
        <p className="mb-2 text-[clamp(1.4rem,0.9rem+1.6vw,2.4rem)] font-extrabold leading-tight text-pkf-navy" data-up>
          {words.pre}
        </p>
      )}
      {side ? (
        <div className="flex flex-wrap items-end gap-x-12 gap-y-5">
          {fig}
          {rest}
        </div>
      ) : (
        <>
          {fig}
          {rest}
        </>
      )}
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
const PR_RIBBON = [pt(-0.08, 0.92), pt(0.42, 0.5), pt(1.06, 0.1)];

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

/* ================================================================ the pinned story (computer) */

// timeline positions (in timeline seconds) where each chapter takes over; the scroll length follows the total
const AT = { lone: 1.45, wars: 2.85, pov: 4.25, turn: 5.65, pr: 7.2, world: 8.95, end: 10.5 };
const CHAPTER_STARTS = [0, AT.lone - 0.2, AT.wars - 0.2, AT.pov - 0.2, AT.turn - 0.2, AT.pr - 0.2, AT.world - 0.2];
// screen heights of scrolling per timeline second
const VH_PER_UNIT = 0.62;

function PinnedStory() {
  const { lang } = useLanguage();
  const c = useHomeCopy().why;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const netRef = useRef<SVGSVGElement>(null);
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
    const svg = netRef.current;
    if (!section || !stage || !svg) return;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(stage);
      const layer = (name: string) => q(`[data-beat="${name}"]`)[0] as HTMLElement;
      const b1 = layer("b1");
      const later = ["lone", "wars", "pov", "turn", "pr", "world"].map(layer);
      gsap.set(later, { autoAlpha: 0 });
      gsap.set(svg.querySelectorAll(".net-node"), { transformOrigin: "50% 50%" });

      const tl = gsap.timeline({ defaults: { ease: "power2.out", duration: 0.4 } });
      const inn = (el: HTMLElement, at: number) => {
        at -= 0.1;
        tl.set(el, { autoAlpha: 1, y: 0 }, at);
        const bars = el.querySelectorAll("[data-bar]");
        if (bars.length) tl.fromTo(bars, { scaleX: 0 }, { scaleX: 1, duration: 0.42, ease: "power3.inOut", stagger: 0.18 }, at);
        const rises = el.querySelectorAll("[data-rise]");
        if (rises.length) tl.fromTo(rises, { yPercent: 112 }, { yPercent: 0, duration: 0.45, stagger: 0.05 }, at + 0.14);
        const ups = el.querySelectorAll("[data-up]");
        if (ups.length) tl.fromTo(ups, { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.07 }, at + 0.22);
        const clips = el.querySelectorAll("[data-clip]");
        if (clips.length)
          tl.fromTo(clips, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power3.inOut", stagger: 0.12 }, at + 0.05);
        const pops = el.querySelectorAll("[data-pop]");
        if (pops.length) tl.fromTo(pops, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "back.out(2)", stagger: 0.05 }, at + 0.45);
      };
      const out = (el: HTMLElement, at: number) => tl.to(el, { autoAlpha: 0, y: -70, duration: 0.26, ease: "power2.in" }, at);

      // 1. connected, then disconnected
      tl.fromTo(q(".why-l2 [data-rise]"), { yPercent: 112 }, { yPercent: 0, duration: 0.42, stagger: 0.035 }, 0.28);
      tl.add(breakNet(svg), 0.4);
      out(b1, AT.lone - 0.3);
      tl.to(svg, { autoAlpha: 0, scale: 1.06, duration: 0.3, ease: "power2.in", transformOrigin: "75% 50%" }, AT.lone - 0.3);
      // 2-4. the reasons
      inn(later[0], AT.lone);
      out(later[0], AT.wars - 0.3);
      inn(later[1], AT.wars);
      out(later[1], AT.pov - 0.3);
      inn(later[2], AT.pov);
      out(later[2], AT.turn - 0.3);
      // 5. kindness: the network comes back together
      tl.to(svg, { autoAlpha: 1, scale: 1, duration: 0.3 }, AT.turn - 0.1);
      tl.add(mendNet(svg), AT.turn);
      inn(later[3], AT.turn + 0.1);
      out(later[3], AT.pr - 0.3);
      tl.to(svg, { autoAlpha: 0, duration: 0.3, ease: "power2.in" }, AT.pr - 0.3);
      // 6. Puerto Rico
      inn(later[4], AT.pr);
      out(later[4], AT.world - 0.3);
      // 7. the world, held to the end
      inn(later[5], AT.world);
      tl.to({}, { duration: AT.end - tl.duration() });

      const total = tl.duration();
      stRef.current = ScrollTrigger.create({
        animation: tl,
        trigger: section,
        start: "top top",
        end: () => `+=${Math.round(window.innerHeight * total * VH_PER_UNIT)}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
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
    const t = i === 0 ? 0 : CHAPTER_STARTS[i] + 0.75;
    window.scrollTo({ top: st.start + (st.end - st.start) * Math.min(1, t / total), behavior: "smooth" });
  };

  const container = "relative mx-auto flex h-full max-w-[1440px] items-center px-10 pb-[96px] pt-[96px] xl:px-14";
  // the opening and the kindness chapter sit low on the left, under the phones
  const low = "relative mx-auto flex h-full max-w-[1440px] items-end px-10 pb-[112px] pt-[96px] xl:px-14";
  const reason = "text-[clamp(1.5rem,min(2.5vw,4.4svh),2.8rem)]";

  return (
    <section ref={sectionRef} aria-label={c.label} className="relative bg-white text-pkf-navy">
      <div ref={stageRef} className="why-stage relative overflow-hidden">
        <Network net={WIDE} svgRef={netRef} className="absolute inset-0 h-full w-full" />

        {/* 1. connected */}
        <div data-beat="b1" className="why-layer">
          <div className={low}>
            <div className="max-w-[min(980px,70vw)]">
              <ConnectedFact />
              <h2 className="mt-7 text-[clamp(2.3rem,min(4.2vw,7.4svh),4.8rem)] leading-[1.04] tracking-[-0.035em]">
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

        {/* 2. loneliness */}
        <div data-beat="lone" className="why-layer">
          <div className={container}>
            <div className="w-full">
              <p data-up className="tag-bar tag-bar--sky tag-tilt-l mb-8 text-2xl font-extrabold">{c.loneliness}</p>
              <Figure fact={WHY_FACTS.loneliness} tone="sky" size="xl" restClass={reason} side source />
            </div>
          </div>
        </div>

        {/* 3. war, and the people forced from their homes */}
        <div data-beat="wars" className="why-layer">
          <div className={container}>
            <div className="w-full">
              <p data-up className="tag-bar tag-bar--orange tag-tilt-r mb-8 text-2xl font-extrabold">{c.wars}</p>
              <Figure fact={WHY_FACTS.wars} tone="orange" size="xl" restClass={reason} side source />
              <div className="ms-[18%] mt-12">
                <Figure fact={WHY_FACTS.displaced} tone="gold" size="md" restClass="text-[clamp(1.3rem,min(1.9vw,3.4svh),2.1rem)]" side source />
              </div>
            </div>
          </div>
        </div>

        {/* 4. poverty */}
        <div data-beat="pov" className="why-layer">
          <div className={container}>
            <div className="ms-auto">
              <p data-up className="tag-bar tag-bar--magenta tag-tilt-l mb-8 text-2xl font-extrabold">{c.poverty}</p>
              <Figure fact={WHY_FACTS.poverty} tone="magenta" restClass={reason} side source />
            </div>
          </div>
        </div>

        {/* 5. kindness */}
        <div data-beat="turn" className="why-layer">
          <div className={low}>
            <div className="max-w-[min(960px,68vw)]">
              <h2 className="text-[clamp(2.6rem,min(5.4vw,9.4svh),6.2rem)] leading-[1] tracking-[-0.04em]">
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
              <p data-up className="mt-7 max-w-[40ch] text-[clamp(1.2rem,min(1.7vw,3svh),1.75rem)] font-semibold leading-snug">
                {c.turnBody}
              </p>
            </div>
          </div>
        </div>

        {/* 6. Puerto Rico */}
        <div data-beat="pr" className="why-layer">
          <div className={container}>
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
              <div className="relative col-span-7 h-[min(62svh,600px)]">
                <span className="absolute inset-[14%_10%_10%_16%] bg-pkf-gold" data-clip aria-hidden="true" />
                {reached >= 5 && (
                  <SectionRibbon anchors={PR_RIBBON} tone="sky" wmin={62} wmax={80} tip={200} px={64} pxSmall={40} base={900} minScale={0.6} viewAmount={0} duration={1.6} />
                )}
                <figure data-clip className="absolute end-0 top-0 aspect-video w-[68%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
                  <ChapterClip src={`${S}pr-aerial.mp4`} poster={`${S}pr-aerial.webp`} label={c.prAerial} load={reached >= 4} play={chapter === 5} />
                  <figcaption className="tag-bar tag-bar--white absolute bottom-3 start-3 text-sm font-extrabold">Puerto Rico</figcaption>
                </figure>
                <figure data-clip className="absolute start-0 top-[36%] aspect-video w-[44%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
                  <ChapterClip src={`${S}pr-group.mp4`} poster={`${S}pr-group.webp`} label={c.prGroup} load={reached >= 4} play={chapter === 5} />
                </figure>
                <figure data-clip className="absolute bottom-0 end-[6%] aspect-[16/10] w-[42%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
                  <ChapterClip src={`${S}pr-shirts.mp4`} poster={`${S}pr-shirts.webp`} label={c.prShirts} load={reached >= 4} play={chapter === 5} position="50% 40%" />
                  <figcaption className="tag-bar tag-bar--magenta absolute bottom-3 start-3 text-sm font-extrabold">Pásalo Pa'lante, 2025</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </div>

        {/* 7. the world */}
        <div data-beat="world" className="why-layer">
          <div className={container}>
            <div className="grid w-full grid-cols-12 items-center gap-10">
              <div className="col-span-6">
                <p data-up className="tag-bar tag-bar--magenta tag-tilt-r text-xl font-extrabold">{c.worldTag}</p>
                <h2 className="mt-6 text-[clamp(2.4rem,min(4.2vw,7.4svh),4.8rem)] leading-[1.02] tracking-[-0.04em]">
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
                <p data-up className="mt-6 max-w-[44ch] text-[clamp(1.05rem,min(1.35vw,2.5svh),1.4rem)] font-semibold leading-snug">
                  {c.worldBody}
                </p>
                <div data-up className="mt-7">
                  <NycLink c={c} />
                </div>
              </div>
              <div className="col-span-6">
                <div data-clip className="relative bg-pkf-sky px-8 py-7 xl:px-10 xl:py-8">
                  <p className="flex flex-wrap items-end gap-x-4 gap-y-1">
                    {reached >= 6 ? (
                      <RollingNumber value={countries} locale={locale} placeholder="00" className="giant text-[clamp(5rem,min(9vw,16svh),10rem)] leading-[0.9]" />
                    ) : (
                      <span className="giant text-[clamp(5rem,min(9vw,16svh),10rem)] leading-[0.9]" aria-hidden="true">
                        00
                      </span>
                    )}
                    <span className="max-w-[13ch] pb-2 text-xl font-extrabold leading-tight">{c.countries}</span>
                  </p>
                  <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t-[3px] border-pkf-navy pt-4">
                    <span className="tag-bar tag-bar--gold text-[clamp(1.6rem,min(2.4vw,4.2svh),2.6rem)] font-black tracking-[-0.03em]">{c.goal}</span>
                    <span className="text-lg font-extrabold">{c.goalLabel}</span>
                  </p>
                </div>
                {logos.length > 0 && (
                  <div className="mt-6">
                    <PartnerLogos logos={logos} label={c.partnersAlt} pop className="grid grid-cols-4 items-center gap-x-6 gap-y-4" itemClass="h-16" />
                    <p data-up className="mt-4 text-end">
                      <Link to="/partners" className="inline-flex min-h-[44px] items-center gap-2 text-base font-extrabold underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
                        <PartnersMore />
                        <ArrowRight size={18} aria-hidden="true" />
                      </Link>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* the chapter rail */}
        <nav aria-label={c.chaptersLabel} className="why-rail absolute inset-x-0 bottom-0 z-[3]">
          <div className="mx-auto max-w-[1440px] px-10 pb-6 xl:px-14">
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-1">
              {c.chapters.map((label, i) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={chapter === i ? "step" : undefined}
                    className={`min-h-[36px] rounded-[2px] px-2.5 py-1 text-sm font-bold transition-colors duration-300 ${
                      chapter === i ? "bg-pkf-magenta text-white" : "text-pkf-navy hover:bg-pkf-sky-wash"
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

/* ================================================================ the column (phones, small screens, reduced motion) */

function NetOnView({ mode, className = "" }: { mode: "break" | "mend"; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const inView = useInView(wrap, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const tlRef = useRef<ReturnType<typeof gsap.timeline> | null>(null);

  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const ctx = gsap.context(() => {
      gsap.set(svg.querySelectorAll(".net-node"), { transformOrigin: "50% 50%" });
      if (mode === "mend") breakNet(svg).progress(1);
      const tl = (mode === "break" ? breakNet(svg) : mendNet(svg)).pause();
      tlRef.current = tl;
      if (reduce) tl.progress(1);
    }, svg);
    return () => ctx.revert();
  }, [mode, reduce]);

  useEffect(() => {
    if (!inView || reduce) return;
    // the break waits a beat so the second line has landed
    const id = window.setTimeout(() => tlRef.current?.timeScale(0.8).play(), mode === "break" ? 900 : 200);
    return () => window.clearTimeout(id);
  }, [inView, reduce, mode]);

  return (
    <div ref={wrap} className={className}>
      <Network net={TALL} svgRef={ref} className="h-full w-full" />
    </div>
  );
}

function BarFigure({ fact, tone, size = "lg" }: { fact: WhyFact; tone: Tone; size?: "lg" | "md" }) {
  // the same figure, animated once in view
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const ctx = gsap.context(() => {
      gsap.set(el.querySelectorAll("[data-bar]"), { scaleX: 0 });
      gsap.set(el.querySelectorAll("[data-rise]"), { yPercent: 112 });
      gsap.set(el.querySelectorAll("[data-up]"), { y: 24, autoAlpha: 0 });
    }, el);
    return () => ctx.revert();
  }, [reduce]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduce) return;
    const tl = gsap.timeline();
    tl.to(el.querySelectorAll("[data-bar]"), { scaleX: 1, duration: 0.7, ease: "power3.inOut" }, 0);
    tl.to(el.querySelectorAll("[data-rise]"), { yPercent: 0, duration: 0.7, ease: "power3.out" }, 0.25);
    tl.to(el.querySelectorAll("[data-up]"), { y: 0, autoAlpha: 1, duration: 0.6, ease: "power2.out", stagger: 0.08 }, 0.4);
    return () => {
      tl.kill();
    };
  }, [inView, reduce]);
  return (
    <div ref={ref}>
      <Figure fact={fact} tone={tone} size={size} source restClass={size === "lg" ? "text-[clamp(1.45rem,1rem+2vw,2.2rem)]" : "text-[clamp(1.2rem,0.9rem+1.4vw,1.7rem)]"} />
    </div>
  );
}

function Chapter({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1440px] px-5 md:px-10 ${className}`}>{children}</div>;
}

function StackedStory() {
  const { lang } = useLanguage();
  const c = useHomeCopy().why;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "400px 0px" });
  const countries = useCountriesLive(near);
  const { data: partners } = usePartnerDirectory();
  const logos = useMemo(() => majorPartnerLogos(partners, 8), [partners]);

  return (
    <section ref={ref} aria-label={c.label} className="relative overflow-hidden bg-white pb-16 text-pkf-navy md:pb-24">
      {/* 1. connected */}
      <NetOnView mode="break" className="mx-auto mt-2 h-[240px] w-full max-w-[640px] md:h-[300px]" />
      <Chapter className="mt-2">
        <ConnectedFact />
        <RiseHeadline
          className="mt-6 text-[clamp(1.9rem,1rem+3.6vw,3.6rem)] leading-[1.06] tracking-[-0.03em]"
          lines={[
            { className: "hl-light", segs: [{ text: c.line1 }] },
            { className: "hl-heavy mt-1", segs: [{ text: c.line2 }] },
          ]}
          stagger={0.04}
        />
      </Chapter>

      {/* 2-4. the reasons */}
      <Chapter className="mt-20 md:mt-28">
        <FadeUp>
          <p className="tag-bar tag-bar--sky tag-tilt-l mb-6 text-xl font-extrabold">{c.loneliness}</p>
        </FadeUp>
        <BarFigure fact={WHY_FACTS.loneliness} tone="sky" />
      </Chapter>
      <Chapter className="mt-20 md:mt-28">
        <FadeUp>
          <p className="tag-bar tag-bar--orange tag-tilt-r mb-6 text-xl font-extrabold">{c.wars}</p>
        </FadeUp>
        <BarFigure fact={WHY_FACTS.wars} tone="orange" />
        <div className="mt-12 border-s-[4px] border-pkf-gold ps-5">
          <BarFigure fact={WHY_FACTS.displaced} tone="gold" size="md" />
          </div>
      </Chapter>
      <Chapter className="mt-20 md:mt-28">
        <FadeUp>
          <p className="tag-bar tag-bar--magenta tag-tilt-l mb-6 text-xl font-extrabold">{c.poverty}</p>
        </FadeUp>
        <BarFigure fact={WHY_FACTS.poverty} tone="magenta" />
      </Chapter>

      {/* 5. kindness */}
      <NetOnView mode="mend" className="mx-auto mt-20 h-[240px] w-full max-w-[640px] md:mt-28 md:h-[300px]" />
      <Chapter>
        <RiseHeadline
          className="text-[clamp(2.3rem,1rem+5vw,4.4rem)] leading-[1.02] tracking-[-0.04em]"
          lines={[
            { className: "hl-light", segs: [{ text: c.turn1 }] },
            { className: "hl-heavy", segs: [{ text: c.turn2 }] },
          ]}
        />
        <FadeUp delay={0.1}>
          <p className="mt-5 max-w-[40ch] text-lg font-semibold leading-snug md:text-xl">{c.turnBody}</p>
        </FadeUp>
      </Chapter>

      {/* 6. Puerto Rico */}
      <Chapter className="mt-20 md:mt-28">
        <FadeUp>
          <p className="tag-bar tag-bar--gold tag-tilt-l text-lg font-extrabold">{c.prTag}</p>
          <p className="mt-5 text-[clamp(1.5rem,1rem+2vw,2.2rem)] font-semibold leading-[1.15] tracking-[-0.02em]">{c.pr1}</p>
          <p className="mt-4 text-lg font-semibold leading-snug">{c.pr2}</p>
          <p className="mt-2">
            <span className="tag-bar tag-bar--gold text-[clamp(1.8rem,1rem+3.4vw,3rem)] font-black leading-[1.05] tracking-[-0.04em]">{c.prBig}</span>
            <span className="hl-heavy mt-2 block text-[clamp(1.25rem,1rem+1.2vw,1.7rem)] leading-tight">{c.prRecord}</span>
          </p>
        </FadeUp>
        <div className="relative mt-10 pb-[18%]">
          <span className="absolute inset-[12%_-5vw_4%_14%] bg-pkf-gold" aria-hidden="true" />
          <SectionRibbon anchors={PR_RIBBON} tone="sky" wmin={62} wmax={80} tip={200} px={64} pxSmall={40} base={900} minScale={0.6} viewAmount={0.3} duration={1.6} />
          <figure className="photo-card relative aspect-video w-[88%] overflow-hidden shadow-[0_30px_60px_-34px_rgba(14,35,75,0.6)]">
            <LoopVideo src={`${S}pr-aerial.mp4`} poster={`${S}pr-aerial.webp`} label={c.prAerial} className="absolute inset-0 h-full w-full object-cover" />
            <figcaption className="tag-bar tag-bar--white absolute bottom-2 start-2 text-sm font-extrabold">Puerto Rico</figcaption>
          </figure>
          <figure className="photo-card absolute bottom-0 end-0 aspect-[16/10] w-[56%] overflow-hidden shadow-[0_30px_60px_-30px_rgba(14,35,75,0.7)]">
            <LoopVideo src={`${S}pr-shirts.mp4`} poster={`${S}pr-shirts.webp`} label={c.prShirts} position="50% 40%" className="absolute inset-0 h-full w-full object-cover" />
          </figure>
        </div>
      </Chapter>

      {/* 7. the world */}
      <Chapter className="mt-20 md:mt-28">
        <FadeUp>
          <p className="tag-bar tag-bar--magenta tag-tilt-r text-lg font-extrabold">{c.worldTag}</p>
        </FadeUp>
        <RiseHeadline
          className="mt-5 text-[clamp(2.1rem,1rem+4.4vw,4rem)] leading-[1.03] tracking-[-0.04em]"
          lines={[
            { className: "hl-light", segs: [{ text: c.world1 }] },
            { className: "hl-heavy", segs: [{ text: c.world2 }] },
          ]}
        />
        <FadeUp delay={0.1}>
          <p className="mt-5 max-w-[44ch] text-lg font-semibold leading-snug">{c.worldBody}</p>
        </FadeUp>
        <FadeUp className="mt-8 bg-pkf-sky px-6 py-6 md:px-8" delay={0.1}>
          <p className="flex flex-wrap items-end gap-x-4 gap-y-1">
            <RollingNumber value={countries} locale={locale} placeholder="00" className="giant text-[clamp(4.5rem,2rem+9vw,8rem)] leading-[0.9]" />
            <span className="max-w-[13ch] pb-1 text-lg font-extrabold leading-tight">{c.countries}</span>
          </p>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t-[3px] border-pkf-navy pt-3">
            <span className="tag-bar tag-bar--gold text-[clamp(1.5rem,1rem+2vw,2.2rem)] font-black tracking-[-0.03em]">{c.goal}</span>
            <span className="text-base font-extrabold">{c.goalLabel}</span>
          </p>
        </FadeUp>
        {logos.length > 0 && (
          <FadeUp className="mt-8" delay={0.1}>
            <PartnerLogos logos={logos} label={c.partnersAlt} className="grid grid-cols-3 items-center gap-x-5 gap-y-5 sm:grid-cols-4" itemClass="h-14" />
            <p className="mt-4">
              <Link to="/partners" className="inline-flex min-h-[44px] items-center gap-2 text-base font-extrabold underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
                <PartnersMore />
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </p>
          </FadeUp>
        )}
        <NycLink c={c} className="mt-8" />
      </Chapter>
    </section>
  );
}
