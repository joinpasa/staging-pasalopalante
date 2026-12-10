import { ExternalLink } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { Wipe } from "@/components/redesign/story/ui";
import { trackEvent } from "@/lib/analytics";
import { HEARTMATH, PR_COHERENCE_MAP } from "./config";
import { useMeditationCopy } from "./copy";
import { useScrollPaint } from "./scroll";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 6. Why a shared pause matters: global coherence, in HeartMath's own framing (an idea still being studied), in one
 * paragraph (v2, shorter), with links to their pages. The section's motion moment is an illustration, clearly labelled as one: points of light
 * across the world map pulse out of step, and fall into one shared rhythm as the visitor scrolls through.
 *
 * Below it, a panel for "the HeartMath map of what we did in Puerto Rico last year" (Chin). We don't have it yet, so
 * it only appears once PR_COHERENCE_MAP in config.ts holds an image path.
 */

// The map's own viewBox (public/world-map.svg), so the points line up with it.
const VB = { x: 30.767, y: 241.591, w: 784.077, h: 458.627 };

// Rough country centres in the map's coordinates (measured from the SVG; a few nudged onto the mainland).
const POINTS: Array<[number, number]> = [
  [247.2, 482.6], // Puerto Rico
  [178, 424], // United States
  [190, 372], // Canada
  [166.7, 462.1], // Mexico
  [238.4, 481], // Dominican Republic
  [228, 520.7], // Colombia
  [224.3, 558], // Peru
  [275, 569.3], // Brazil
  [261.6, 642], // Argentina
  [251.2, 630], // Chile
  [400.6, 382], // United Kingdom
  [389.1, 384.8], // Ireland
  [393, 425], // Spain
  [408, 404], // France
  [429.8, 392.7], // Germany
  [435.3, 420.7], // Italy
  [447.9, 388.7], // Poland
  [440.9, 354], // Sweden
  [384.6, 458.7], // Morocco
  [427.6, 508.8], // Nigeria
  [403.4, 511.7], // Ghana
  [478.6, 461.9], // Egypt
  [505.9, 508.5], // Ethiopia
  [499.6, 530], // Kenya
  [464.8, 605.6], // South Africa
  [485.5, 428.4], // Turkey
  [534.4, 467.2], // United Arab Emirates
  [569, 447.7], // Pakistan
  [601.9, 472.6], // India
  [621.1, 465.3], // Bangladesh
  [650.2, 493.7], // Thailand
  [673.5, 519.7], // Malaysia
  [635.1, 419.2], // China
  [698.2, 417.4], // South Korea
  [723.1, 403.7], // Japan
  [704.2, 494.1], // Philippines
  [695.3, 537.9], // Indonesia
  [718.5, 623.6], // Australia
  [782, 668], // New Zealand
  [490, 372], // Russia (west)
];
const COLOURS = ["#d81b60", "#f37023", "#00a3e0", "#fdb813"];
// a fixed scatter of starting phases, so the "out of step" picture is the same on every visit
const OFFSETS = POINTS.map((_, i) => (((i * 0.6180339887) % 1) + (i % 3) * 0.17) % 1);
const PERIOD = 2.6; // seconds per pulse

function PulseMap() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const rings = useRef<Array<SVGCircleElement | null>>([]);
  // 0 = every heart on its own beat, 1 = all in one rhythm. Read from the map's own box on every scroll and every frame
  // (10 Dec: it only reached about 0.85 when centred, and could lag after a fast fling): it starts when a quarter of
  // the map is on screen and is complete when the map is centred (or near the top, on a short screen).
  const meter = useRef<HTMLSpanElement>(null);
  const svgBox = useRef<HTMLDivElement>(null);
  const syncNow = () => {
    const el = svgBox.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const from = vh - r.height * 0.25;
    const to = Math.max(vh * 0.08, (vh - r.height) / 2);
    return Math.min(1, Math.max(0, (from - r.top) / Math.max(1, from - to)));
  };
  useScrollPaint(() => {
    if (meter.current && !reduce) meter.current.style.transform = `scaleX(${syncNow().toFixed(3)})`;
  });

  useEffect(() => {
    if (reduce) return;
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    let visible = false;
    const t0 = performance.now();
    const tick = (now: number) => {
      const sync = syncNow();
      const t = (now - t0) / 1000 / PERIOD;
      for (let i = 0; i < POINTS.length; i++) {
        const ring = rings.current[i];
        if (!ring) continue;
        const ph = (t + OFFSETS[i] * (1 - sync)) % 1;
        ring.setAttribute("r", (3 + ph * 15).toFixed(2));
        ring.setAttribute("opacity", ((1 - ph) * 0.9).toFixed(3));
      }
      if (meter.current) meter.current.style.transform = `scaleX(${sync.toFixed(3)})`;
      if (visible) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible) raf = requestAnimationFrame(tick);
      },
      { rootMargin: "100px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduce]);

  return (
    <figure ref={wrap} className="relative">
      <div ref={svgBox} className="relative w-full" style={{ aspectRatio: `${VB.w} / ${VB.h}` }}>
        <div className="md-map absolute inset-0" aria-hidden="true" />
        <svg
          viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
          className="absolute inset-0 h-full w-full overflow-visible"
          role="img"
          aria-label={m.coherence.mapLabel}
        >
          {POINTS.map(([x, y], i) => (
            <g key={i}>
              <circle
                ref={(el) => (rings.current[i] = el)}
                cx={x}
                cy={y}
                r={reduce ? 11 : 3}
                fill="none"
                stroke={COLOURS[i % 4]}
                strokeWidth={2.2}
                opacity={reduce ? 0.5 : 0}
              />
              <circle cx={x} cy={y} r={3.6} fill={COLOURS[i % 4]} />
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold text-pkf-navy/80">
        <span className="flex items-center gap-2.5">
          <span className="md-progress block w-24" aria-hidden="true">
            <span ref={meter} style={{ transform: reduce ? "scaleX(1)" : "scaleX(0)" }} />
          </span>
          <span className="font-extrabold text-pkf-navy">{m.coherence.syncLabel}</span>
        </span>
        <span>{m.coherence.mapNote}</span>
      </figcaption>
    </figure>
  );
}

export default function Coherence() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });
  const links = [
    { href: HEARTMATH.gci, label: m.coherence.linkGci, key: "gci" },
    { href: HEARTMATH.global, label: m.coherence.linkGlobal, key: "global" },
    { href: HEARTMATH.app, label: m.coherence.linkApp, key: "app" },
  ];

  return (
    <section id="coherence" className="relative scroll-mt-24 md-sec bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <RiseHeadline
              className="display-lg text-pkf-navy"
              lines={[
                { segs: [{ text: m.coherence.h2a, className: "hl-light" }], className: "text-[0.62em] leading-[1.25]" },
                { segs: [{ text: m.coherence.h2b, className: "hl-heavy" }] },
              ]}
            />
            <motion.p {...fade(0.08)} className="lede mt-6 font-medium">
              {m.coherence.body}
            </motion.p>
            <motion.ul {...fade(0.2)} className="mt-6 flex flex-col gap-0.5" aria-label={m.coherence.linksNote}>
              {links.map((l) => (
                <li key={l.key}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent("heartmath_link_click", { link: l.key })}
                    className="group inline-flex min-h-11 items-center gap-2.5 py-1 text-base font-extrabold text-pkf-navy"
                  >
                    <span className="h-[3px] w-6 bg-pkf-magenta transition-all duration-300 group-hover:w-9" aria-hidden="true" />
                    <span className="underline decoration-pkf-sky decoration-2 underline-offset-4 group-hover:text-pkf-magenta">{l.label}</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </motion.ul>
            <p className="mt-3 text-sm font-semibold text-pkf-navy/70">{m.coherence.linksNote}</p>
          </div>
          <div className="lg:col-span-7">
            <PulseMap />
          </div>
        </div>

        {PR_COHERENCE_MAP && (
          <div className="mt-16 grid grid-cols-1 items-center gap-8 rounded-[6px] bg-white p-5 shadow-[0_0_0_2px_#fdb813] md:p-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-4">
              <h3 className="text-2xl font-extrabold leading-tight tracking-[-0.02em] text-pkf-navy md:text-3xl">{m.coherence.prTitle}</h3>
              <p className="mt-3 text-sm font-semibold leading-relaxed text-pkf-navy/80">{m.coherence.mapCaption}</p>
            </div>
            <Wipe from="left" className="photo-card lg:col-span-8">
              <img src={PR_COHERENCE_MAP} alt={m.coherence.mapAlt} loading="lazy" decoding="async" className="block h-auto w-full" />
            </Wipe>
          </div>
        )}
      </div>
      <div ref={band} className="md-band" />
      <Thread order={5} band={band} loopAt={0.66} />
    </section>
  );
}
