import { ArrowDown, ArrowRight, ExternalLink } from "lucide-react";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { loop, pt, type Anchor } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { EVENT_START, HEARTFULNESS_LOGO, HEARTFULNESS_REGISTER_URL, PHOTOS, SOURCES } from "./config";
import { useMeditationCopy } from "./copy";
import { countdown, pad2, phaseAt, useNow, useTimeFormat, useVisitorZone } from "./time";

/*
 * The opening, pinned while you scroll (Simone, 9 Dec: "make it look amazing").
 *
 * First screen: the World Meditation Day name beside the Heartfulness logo, the call to pre-register, the date set
 * huge with a sun rising behind it and a ribbon running behind the letters, and a wide window onto a real photo of
 * people meditating outdoors at dawn. Scrolling opens that window until the photo fills the screen, then the headline
 * rises in on tag bars over the bare rock at the bottom left, clear of every face. After the pin: the countdown and the
 * calls to action.
 *
 * The stage is CSS sticky (smooth with Lenis, no scroll hijacking); everything moves by transform and one clip-path.
 * Reduced motion: no pin, the opening shows its end state as a still (the photo in its window with the headline on it).
 */

// the ribbon in the space above the photo window (fractions of that space). On wide screens that space starts under the
// fixed site header (RIBBON_TOP), and the loop is fitted to it, so the loop and the ends are never cut by the header's
// edge (9 Dec: the loop's top and the tail used to run straight under it).
const RIBBON_TOP = 72;
/**
 * Wide screens. With room between the lockup and the call to action (1200 px and up), the ribbon comes out from behind
 * the window at the left, rises into one loop between them (flattened into a tilted ring if the space is short) and
 * goes back behind the window on the right, a ribbon wrapped round the photo. Narrower, the loop sinks behind the date
 * and peeks over the photo, and the ribbon leaves through the right edge under the call to action, as on phones.
 */
function dateRibbon(geo: Geo): Anchor[] {
  const hBox = Math.max(120, geo.top - RIBBON_TOP);
  // the ribbon's width and loop radius here: SectionRibbon px 64 held to the thickness rule, and openLoop's radius
  const w = geo.w >= 1100 ? 64 : 60;
  const b = Math.max(120 * Math.min(1.25, Math.max(0.42, geo.w / 1440)), 2.6 * w);
  if (geo.w >= 1200) {
    const k = Math.min(1, Math.max(0.45, (hBox + 4 - w) / (2 * b)));
    const cy = 12 + w / 2 + b * k;
    // the tail goes back in well inside the window's right edge (wide screens have a broad margin beside it)
    const end = 1 - (geo.side + 150) / geo.w;
    return [pt(-0.06, 1.16), pt(0.2, 0.92), loop(0.47, cy / hBox, k), pt(end - 0.13, 0.7), pt(end, 1.32)];
  }
  // the loop's top clears the lockup row (it ends about 82 px under the header)
  const k = 0.55;
  const cy = 90 + w / 2 + b * k;
  return [pt(-0.08, 1.12), pt(0.2, 0.97), loop(0.5, cy / hBox, k), pt(0.76, 0.7), pt(1.08, 0.62)];
}
// phones: the lockup takes the top of this space, so the loop sinks to peek over the photo behind the giant date, and
// the ribbon leaves through the free band between the lockup and "December"
const DATE_RIBBON_PHONE = [pt(-0.08, 1.1), pt(0.2, 0.97), loop(0.5, 0.9), pt(0.76, 0.69), pt(1.1, 0.64)];

type Geo = { w: number; h: number; side: number; top: number; bottom: number };

/** Live size of the stage and where the photo window starts (just under the date). */
function useStageGeometry(stageRef: React.RefObject<HTMLDivElement>, topRef: React.RefObject<HTMLDivElement>): Geo {
  const [geo, setGeo] = useState<Geo>({ w: 1440, h: 900, side: 116, top: 340, bottom: 24 });
  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const top = topRef.current;
      if (!stage || !top) return;
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const side = w >= 1024 ? Math.max((w - 1320) / 2, 0) + 56 : w >= 768 ? 40 : 20;
      const topEdge = Math.round(top.offsetTop + top.offsetHeight + (w >= 768 ? 26 : 18));
      setGeo({ w, h, side, top: Math.min(topEdge, Math.round(h * 0.62)), bottom: w >= 768 ? 24 : 16 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    if (topRef.current) ro.observe(topRef.current);
    return () => ro.disconnect();
  }, [stageRef, topRef]);
  return geo;
}

function Countdown() {
  const m = useMeditationCopy();
  const now = useNow();
  const cd = countdown(EVENT_START - now);
  const tiles: Array<[number, string, string]> = [
    [cd.days, m.hero.days, "#00a3e0"],
    [cd.hours, m.hero.hours, "#fdb813"],
    [cd.mins, m.hero.minutes, "#f37023"],
    [cd.secs, m.hero.seconds, "#d81b60"],
  ];
  return (
    <div role="timer" aria-label={m.hero.timerLabel} className="flex w-full max-w-[560px] gap-2 sm:gap-2.5">
      {tiles.map(([n, label, bar]) => (
        <div key={label} className="md-tile min-w-0 flex-1 px-1.5 pb-3.5 pt-5 text-center md:pb-4 md:pt-6" style={{ ["--md-bar" as string]: bar }}>
          <div className="tabular text-[2.1rem] font-extrabold leading-none tracking-[-0.04em] text-pkf-navy sm:text-[2.6rem] md:text-[3.3rem]">{pad2(n)}</div>
          <div className="mt-1.5 text-[0.8rem] font-bold text-pkf-navy/80 sm:text-sm">{label}</div>
        </div>
      ))}
    </div>
  );
}

/** One headline line rising out of its mask, driven by the scroll (or standing still). */
function ScrollLine({ p, range, still, children, className = "" }: { p: MotionValue<number>; range: [number, number]; still: boolean; children: React.ReactNode; className?: string }) {
  const y = useTransform(p, range, ["118%", "0%"]);
  return (
    <span className={`block ${className}`}>
      <span className="rise-mask" style={{ padding: "0.12em 0.3em 0.2em", margin: "-0.12em -0.3em -0.2em" }}>
        <motion.span className="rise-word" style={{ y: still ? "0%" : y }}>
          {children}
        </motion.span>
      </span>
    </span>
  );
}

function Opening() {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = !!useReducedMotion();
  const now = useNow(30_000);
  const phase = phaseAt(now);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const geo = useStageGeometry(stageRef, topRef);
  const small = geo.w < 768;

  const { scrollYProgress: p } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  // 0 to 0.5: the window opens to the full screen; 0.42 to 0.8: the headline rises; then a short hold
  const open = useTransform(p, [0, 0.5], [0, 1], { clamp: true });
  const insetTop = useTransform(open, (v) => geo.top * (1 - v));
  const insetSide = useTransform(open, (v) => geo.side * (1 - v));
  const insetBottom = useTransform(open, (v) => geo.bottom * (1 - v));
  const radius = useTransform(open, (v) => 6 * (1 - v));
  const clip = useMotionTemplate`inset(${insetTop}px ${insetSide}px ${insetBottom}px ${insetSide}px round ${radius}px)`;
  // at first the photo sits low in its window, so the faces are inside it; it rises into place as the window opens
  const imgScale = useTransform(open, [0, 1], [1.1, 1]);
  const imgY = useTransform(open, [0, 1], [geo.top * 0.62, 0]);
  const topY = useTransform(p, [0, 0.4], [0, -(geo.top + 60)]);
  // opacity from plain functions: framer can hand ranged opacity to the browser's scroll timeline, which got the
  // phone CTA's fade wrong in testing (it came back while scrolling)
  const topFade = useTransform(p, (v) => Math.min(1, Math.max(0, (0.34 - v) / 0.26)));
  const sunY = useTransform(p, [0, 0.4], [0, geo.h * 0.18]);
  const hintFade = useTransform(p, (v) => Math.max(0, 1 - v / 0.06));
  // once the phone CTA has faded it stops taking taps, so nothing invisible sits over the headline
  const hintTaps = useTransform(hintFade, (v) => (v < 0.1 ? "none" : "auto"));

  const still = reduce;
  // the date: on a phone the month goes on its own line (in Spanish, "21 de" above "diciembre")
  const monthWords = m.hero.dateMonth.split(" ");
  const dateParts: Array<{ text: string; heavy: boolean; br: boolean }> = small
    ? [
        { text: m.hero.dateDay, heavy: true, br: false },
        ...(monthWords.length > 1 ? [{ text: monthWords.slice(0, -1).join(" "), heavy: false, br: false }] : []),
        { text: monthWords[monthWords.length - 1], heavy: false, br: true },
      ]
    : [
        { text: m.hero.dateDay, heavy: true, br: false },
        { text: m.hero.dateMonth, heavy: false, br: false },
      ];
  const sun = small ? Math.round(geo.w * 0.56) : Math.round(Math.min(geo.w * 0.24, 360));
  const dateSize = lang === "es" ? (small ? "clamp(2.9rem, 17vw, 5rem)" : "clamp(4rem, 8.6vw, 9.6rem)") : small ? "clamp(3rem, 17.5vw, 5.2rem)" : "clamp(4.4rem, 10.6vw, 11.8rem)";

  return (
    <div ref={trackRef} className="relative" style={{ height: still ? "auto" : small ? "200svh" : "260svh" }}>
      <div
        ref={stageRef}
        className={`${still ? "relative" : "sticky top-0"} h-[100svh] min-h-[560px] overflow-hidden bg-white`}
        // phones: while the "Get the app" ribbon is up, the stage pins below it instead of under it
        style={still ? undefined : { top: "var(--install-ribbon-h, 0px)", height: "calc(100svh - var(--install-ribbon-h, 0px))" }}
      >
        {/* the sun, half behind the photo window */}
        <motion.span
          aria-hidden="true"
          className="md-sun md-sun--breathe absolute block"
          style={{ width: sun, height: sun, right: small ? -sun * 0.18 : geo.side + 24, top: geo.top - sun * (small ? 0.62 : 0.58), y: still ? 0 : sunY }}
          initial={reduce ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
        />

        {/* the ribbon, behind the date's letters and behind the photo window, leaving with the date */}
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-x-0" style={{ top: small ? 0 : RIBBON_TOP, height: small ? geo.top : geo.top - RIBBON_TOP, y: still ? 0 : topY, opacity: still ? 1 : topFade }}>
          <SectionRibbon key={small ? "phone" : "wide"} anchors={small ? DATE_RIBBON_PHONE : dateRibbon(geo)} tone="sun" px={64} pxSmall={30} wmin={56} wmax={70} tip={220} duration={2.2} delay={0.7} viewAmount={0} />
        </motion.div>

        {/* the top: lockup, call to action, the date */}
        <motion.div className="absolute inset-x-0 top-0 z-[2]" style={{ y: still ? 0 : topY, opacity: still ? 1 : topFade }}>
          <div ref={topRef} className="relative mx-auto max-w-[1320px] px-5 pt-[88px] md:px-10 md:pt-[104px] lg:px-14">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <motion.div
                className="flex min-w-0 items-center gap-3 sm:gap-4"
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.05 }}
              >
                {/* the World Meditation Day name next to the Heartfulness logo (Chin, 8 Dec) */}
                <img src={HEARTFULNESS_LOGO} alt="Heartfulness" width={158} height={43} className="h-7 w-auto sm:h-9 md:h-10" />
                <span className="md-lockup-rule" aria-hidden="true" />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="md-label text-[0.95rem] font-extrabold text-pkf-navy sm:text-base md:text-lg">{m.hero.dayName}</span>
                  <span className="md-label text-[0.82rem] font-semibold text-pkf-navy/80 [text-wrap:balance] sm:whitespace-nowrap sm:text-sm">{m.hero.date}</span>
                </span>
              </motion.div>
              {phase === "before" && !small && (
                <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}>
                  <Magnetic>
                    <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "opening" })} className="btn-pkf text-base md:text-[1.05rem]">
                      {m.hero.cta}
                      <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                    </a>
                  </Magnetic>
                </motion.div>
              )}
            </div>

            <p className="relative mt-4 font-extrabold text-pkf-navy md:mt-6" aria-hidden="true" style={{ fontSize: dateSize, lineHeight: 0.9, letterSpacing: "-0.055em" }}>
              {dateParts.map((part, i) => (
                <span key={i}>
                  {i > 0 && (part.br ? <br /> : " ")}
                  <span className="rise-mask" style={{ padding: "0.06em 0.06em 0.12em", margin: "-0.06em -0.06em -0.12em" }}>
                    <motion.span
                      className={`rise-word ${part.heavy ? "hl-heavy" : "hl-light"}`}
                      initial={reduce ? false : { y: "105%" }}
                      animate={{ y: "0%" }}
                      transition={{ duration: 1, ease: EASE, delay: 0.15 + i * 0.12 }}
                    >
                      {part.text}
                    </motion.span>
                  </span>
                </span>
              ))}
            </p>
          </div>
        </motion.div>

        {/* the photo window, opening to the full screen */}
        <motion.div className="absolute inset-0 z-[1]" style={{ clipPath: still ? `inset(${geo.top}px ${geo.side}px ${geo.bottom}px ${geo.side}px round 6px)` : clip }}>
          <motion.img
            src={PHOTOS.hero.src}
            srcSet={`${PHOTOS.hero.small} 900w, ${PHOTOS.hero.src} 1600w`}
            sizes="100vw"
            alt={m.hero.photoAlt}
            width={PHOTOS.hero.w}
            height={PHOTOS.hero.h}
            {...{ fetchpriority: "high" }}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: small ? "80% 30%" : "50% 32%", scale: still ? 1 : imgScale, y: still ? geo.top * 0.62 : imgY, willChange: "transform" }}
          />
        </motion.div>

        {/* phones: the call to action sits on the photo's bare rock until the headline arrives */}
        {phase === "before" && small && (
          <motion.div className="absolute z-[4]" style={{ left: geo.side + 16, bottom: geo.bottom + 18, opacity: still ? 0 : hintFade, pointerEvents: still ? "none" : hintTaps }}>
            <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "opening" })} className="btn-pkf text-base">
              {m.hero.cta}
              <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
            </a>
          </motion.div>
        )}
        {!small && !still && (
          <motion.span aria-hidden="true" className="absolute z-[3] flex h-11 w-11 items-center justify-center rounded-[4px] bg-white text-pkf-navy shadow-[0_12px_24px_-14px_rgba(14,35,75,0.7)]" style={{ right: geo.side + 20, bottom: geo.bottom + 20, opacity: hintFade }}>
            <ArrowDown size={20} className="md-nudge" />
          </motion.span>
        )}

        {/* the headline, rising in over the rock at the bottom left (never over a face); its hidden lines must not
            catch the taps meant for the button above */}
        <h1
          className="pointer-events-none absolute z-[3] text-pkf-navy"
          style={{
            left: geo.side + (small ? 14 : 28),
            right: geo.side + 14,
            bottom: geo.bottom + (small ? 22 : 34),
            fontSize: small ? "clamp(1.9rem, 9vw, 2.5rem)" : "clamp(2.6rem, 1rem + 3.4vw, 4.8rem)",
            lineHeight: 1.08,
            letterSpacing: "-0.035em",
          }}
        >
          <ScrollLine p={p} range={[0.42, 0.6]} still={still} className="text-[0.6em]">
            <span className="tag-bar tag-bar--white hl-light">{m.hero.h1a}</span>
          </ScrollLine>
          <ScrollLine p={p} range={[0.5, 0.68]} still={still}>
            <span className="tag-bar tag-bar--white hl-heavy">{m.hero.h1b}</span>
          </ScrollLine>
          <ScrollLine p={p} range={[0.58, 0.78]} still={still} className="mt-1">
            <span className="tag-bar tag-bar--sky hl-heavy inline-block -rotate-[1.4deg]">{m.hero.h1c}</span>
          </ScrollLine>
        </h1>
      </div>
    </div>
  );
}

/** After the pin: the plain facts, the countdown and the calls to action, in the page's order. */
function Intro() {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = useReducedMotion();
  const now = useNow(30_000);
  const phase = phaseAt(now);
  const tz = useVisitorZone();
  const tf = useTimeFormat(lang);
  const yourTime = `${tf.time(EVENT_START, tz)} ${tf.zoneName(EVENT_START, tz)}, ${tf.day(EVENT_START, tz)}`;
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-10 px-5 pb-16 pt-14 md:px-10 md:pb-24 md:pt-20 lg:grid-cols-12 lg:gap-12 lg:px-14">
      <div className="lg:col-span-7">
        <motion.p {...fade(0)} className="font-semibold text-pkf-navy" style={{ fontSize: "clamp(1.25rem, 0.95rem + 0.9vw, 1.75rem)", lineHeight: 1.45, letterSpacing: "-0.01em" }}>
          {phase === "before" ? m.hero.lede : phase === "live" ? m.hero.liveNow : phase === "after" ? m.hero.after : m.hero.ended}
        </motion.p>

        <motion.div {...fade(0.1)} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          {phase === "before" && (
            <Magnetic>
              <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "hero" })} className="btn-pkf btn-pkf--xl">
                {m.hero.cta}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </a>
            </Magnetic>
          )}
          {phase !== "ended" && (
            <a
              href={HEARTFULNESS_REGISTER_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("heartfulness_register_click", { placement: "hero" })}
              className={phase === "before" ? "inline-block py-[9px] text-base font-bold leading-relaxed text-pkf-navy underline decoration-pkf-sky decoration-2 underline-offset-4 hover:text-pkf-magenta" : "btn-pkf text-base"}
            >
              {m.hero.ctaHeartfulness}
              <ExternalLink size={16} aria-hidden="true" className={phase === "before" ? "ms-1.5 inline-block align-[-0.1em]" : undefined} />
            </a>
          )}
          {phase === "ended" && (
            <a href="#pause" className="group inline-flex items-center gap-2 text-base font-bold text-pkf-navy">
              <span className="flex h-10 w-10 items-center justify-center rounded-[4px] bg-pkf-sky text-white transition-transform duration-300 group-hover:translate-y-1">
                <ArrowDown size={18} aria-hidden="true" />
              </span>
              {m.pause.h2a}
            </a>
          )}
        </motion.div>

        <motion.p {...fade(0.2)} className="mt-8 max-w-[36rem] text-sm font-medium leading-relaxed text-pkf-navy/80">
          {m.hero.unNote}{" "}
          <a href={SOURCES.un} target="_blank" rel="noopener noreferrer" className="font-bold text-pkf-navy underline underline-offset-2 hover:text-pkf-magenta">
            {m.hero.source}
          </a>
        </motion.p>
      </div>

      {phase === "before" && (
        <motion.div {...fade(0.15)} className="lg:col-span-5 lg:pt-2">
          <Countdown />
          <p className="mt-3 text-sm font-semibold text-pkf-navy md:text-[0.95rem]">
            {m.hero.yourTime} <strong className="font-extrabold">{yourTime}</strong>
            <span aria-hidden="true"> · </span>
            <a href="#when" className="font-bold text-pkf-magenta underline underline-offset-2 hover:text-pkf-navy">
              {m.hero.otherZones}
            </a>
          </p>
        </motion.div>
      )}
    </div>
  );
}

export default function MeditationHero() {
  return (
    <section id="top" className="relative bg-white">
      <Opening />
      <Intro />
    </section>
  );
}
