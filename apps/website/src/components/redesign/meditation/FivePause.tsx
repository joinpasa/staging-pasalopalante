import { Pause, Play, RotateCcw } from "lucide-react";
import { motion, useReducedMotion, useTransform } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { Parallax, useThrough } from "./scroll";
import { trackEvent } from "@/lib/analytics";
import { PHOTOS } from "./config";
import { useMeditationCopy } from "./copy";

/*
 * The five-minute pause (Chin: "love for oneself, love for all living beings, love for planet Earth"), as something
 * people can do right here. The page's one full-bleed colour field: sky. A gold sun rises as you breathe in (4 s) and
 * settles behind the white card as you breathe out (6 s); three parts of 100 seconds each, ten breaths per part.
 * For people who ask for reduced motion the sun stays still and the words lead each breath.
 */

const STAGE_MS = 100_000;
const TOTAL_MS = STAGE_MS * 3;
const IN_MS = 4000;
const OUT_MS = 6000;
const BREATH_MS = IN_MS + OUT_MS;

const ease = (t: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, t))) / 2;
/** 0 = sun down, 1 = sun up, for a moment in the breath cycle */
function breathLevel(ms: number) {
  const t = ms % BREATH_MS;
  return t < IN_MS ? ease(t / IN_MS) : 1 - ease((t - IN_MS) / OUT_MS);
}
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const STAGE_PHOTOS = [PHOTOS.self, PHOTOS.beings, PHOTOS.earth];
const STAGE_POS = ["50% 30%", "50% 45%", "40% 30%"];
const STAGE_COLOURS = ["#fdb813", "#f37023", "#d81b60"];

type Status = "idle" | "running" | "paused" | "done";

export default function FivePause() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("idle");
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const sunRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const sunBoxRef = useRef<HTMLDivElement>(null);
  // as the card comes up the screen, the sun climbs up behind it (scroll-linked); the breathing then moves the sun
  // inside it. Measured on the card's own box, not the section: on phones the headline sits above the card, and the
  // climb used to be nearly over before the card was even on screen.
  const arrive = useThrough(sunBoxRef, ["start 95%", "start 35%"]);
  const sunRise = useTransform(arrive, [0, 1], [150, 0]);
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const stage = Math.min(2, Math.max(0, Math.floor(elapsed / STAGE_MS)));
  const inBreath = status === "running" || status === "paused" ? elapsed % BREATH_MS < IN_MS : null;

  const paint = useCallback(
    (ms: number) => {
      // sun: up on the in-breath, down on the out-breath (still for reduced motion)
      if (sunRef.current && !reduce) {
        const lvl = breathLevel(ms);
        sunRef.current.style.transform = `translate3d(-50%, ${(1 - lvl) * 46}%, 0) scale(${0.94 + lvl * 0.1})`;
      }
      for (let i = 0; i < 3; i++) {
        const bar = barRefs.current[i];
        if (bar) bar.style.transform = `scaleX(${Math.min(1, Math.max(0, (ms - i * STAGE_MS) / STAGE_MS)).toFixed(4)})`;
      }
    },
    [reduce],
  );

  // the clock: one rAF loop while running; React state only every quarter second
  useEffect(() => {
    if (status !== "running") return;
    let raf = 0;
    let last = performance.now();
    let lastState = 0;
    const tick = (now: number) => {
      // a frame's timestamp can be a touch earlier than the performance.now() taken when the clock started: never count
      // backwards (a negative time once made the part -1 and crashed the page on the first tap)
      elapsedRef.current = Math.min(TOTAL_MS, elapsedRef.current + Math.max(0, now - last));
      last = now;
      paint(elapsedRef.current);
      if (now - lastState > 250 || elapsedRef.current >= TOTAL_MS) {
        lastState = now;
        setElapsed(elapsedRef.current);
      }
      if (elapsedRef.current >= TOTAL_MS) {
        setStatus("done");
        trackEvent("meditation_pause_complete");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, paint]);

  // while someone is breathing, the phone's sticky Pre-register button steps aside
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("md:pause", { detail: status === "running" }));
  }, [status]);

  // idle, paused or done: hold the sun where it should be
  useEffect(() => {
    if (status === "running") return;
    if (sunRef.current)
      sunRef.current.style.transform = status === "idle" || status === "done" ? "translate3d(-50%, 18%, 0) scale(1)" : sunRef.current.style.transform;
    paint(elapsedRef.current);
  }, [status, paint]);

  const start = () => {
    if (status === "done") {
      elapsedRef.current = 0;
      setElapsed(0);
    }
    if (status === "idle") trackEvent("meditation_pause_start");
    setStatus("running");
  };
  const restart = () => {
    elapsedRef.current = 0;
    setElapsed(0);
    setStatus("idle");
    paint(0);
  };
  const jump = (i: number) => {
    elapsedRef.current = i * STAGE_MS;
    setElapsed(elapsedRef.current);
    paint(elapsedRef.current);
    setStatus("running");
  };

  const cue = status === "done" ? m.pause.done : status === "idle" ? m.pause.ready : inBreath ? m.pause.inhale : m.pause.exhale;
  const s = m.pause.stages[stage] ?? m.pause.stages[0];

  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section ref={sectionRef} id="pause" className="md-pause-sky relative scroll-mt-20 overflow-hidden text-pkf-navy">
      <div className="mx-auto max-w-[1320px] px-5 pb-20 pt-20 md:px-10 md:pb-28 md:pt-24 lg:px-14">
        <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5 lg:pb-10">
            <RiseHeadline
              className="display-lg"
              lines={[
                { segs: [{ text: m.pause.h2a, className: "hl-light" }], className: "text-[0.62em] leading-[1.25]" },
                { segs: [{ text: m.pause.h2b, className: "hl-heavy" }] },
              ]}
            />
            <motion.p {...fade(0.08)} className="lede mt-6 font-semibold">
              {m.pause.intro}
            </motion.p>
            {reduce && <p className="mt-4 text-sm font-bold">{m.pause.reduced}</p>}
          </div>

          {/* the sun and the card it rises behind */}
          <div className="lg:col-span-7">
            <div ref={sunBoxRef} className="relative pt-[170px] sm:pt-[210px] md:pt-[230px]">
              <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ y: reduce ? 0 : sunRise }}>
                <div
                  ref={sunRef}
                  aria-hidden="true"
                  className="absolute left-1/2 top-0 w-[230px] sm:w-[280px] md:w-[320px]"
                  style={{ transform: "translate3d(-50%, 18%, 0)", willChange: "transform" }}
                >
                  <span className={`md-sun block aspect-square w-full ${status === "idle" && !reduce ? "md-sun--breathe" : ""}`} />
                </div>
              </motion.div>

              <div className="relative rounded-[6px] bg-white px-6 pb-6 pt-7 shadow-[0_40px_70px_-40px_rgba(14,35,75,0.75)] md:px-9 md:pb-8 md:pt-9">
                <p className="text-sm font-extrabold text-pkf-magenta md:text-base">
                  {m.pause.part.replace("{n}", String(stage + 1))} · {s.t}
                </p>
                <p
                  className="mt-2 min-h-[1.1em] font-extrabold leading-[1.02] tracking-[-0.035em]"
                  style={{ fontSize: status === "done" || status === "idle" ? "clamp(1.7rem, 1rem + 1.8vw, 2.6rem)" : "clamp(2.6rem, 1.2rem + 4vw, 4.6rem)" }}
                  aria-live="off"
                >
                  {cue}
                </p>
                <p className="mt-4 max-w-[36rem] text-base font-medium leading-relaxed md:text-lg">{s.g}</p>

                <div className="mt-7 grid grid-cols-3 gap-2" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="md-progress">
                      <span ref={(el) => (barRefs.current[i] = el)} style={{ transform: "scaleX(0)" }} />
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                  {status === "running" ? (
                    <button type="button" onClick={() => setStatus("paused")} className="btn-pkf text-base">
                      <Pause size={18} aria-hidden="true" /> {m.pause.pauseBtn}
                    </button>
                  ) : (
                    <button type="button" onClick={start} className="btn-pkf text-base">
                      <Play size={18} aria-hidden="true" /> {status === "paused" ? m.pause.resume : status === "done" ? m.pause.restart : m.pause.start}
                    </button>
                  )}
                  {(status === "paused" || status === "running") && (
                    <button
                      type="button"
                      onClick={restart}
                      className="inline-flex items-center gap-2 text-base font-bold text-pkf-navy underline underline-offset-4 hover:text-pkf-magenta"
                    >
                      <RotateCcw size={16} aria-hidden="true" /> {m.pause.restart}
                    </button>
                  )}
                  <span className="tabular ms-auto text-base font-extrabold" aria-live="off">
                    {mmss(TOTAL_MS - elapsed)} <span className="font-semibold text-pkf-navy/75">{m.pause.left}</span>
                  </span>
                </div>
                {/* announce the part, not every breath */}
                <p className="sr-only" aria-live="polite">
                  {status === "running" ? `${m.pause.part.replace("{n}", String(stage + 1))}: ${s.t}` : ""}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* the three parts, each with a real moment; click to go to one */}
        <ol className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3 md:mt-14 md:gap-6">
          {m.pause.stages.map((st, i) => {
            const active = stage === i && status !== "idle";
            return (
              <motion.li key={st.t} {...fade(0.06 * i)} className={i === 1 ? "sm:translate-y-6" : ""}>
                <Parallax from={[24, 64, 104][i]} to={[-12, -36, -60][i]}>
                  <button
                    type="button"
                    onClick={() => jump(i)}
                    aria-current={active ? "step" : undefined}
                    aria-label={`${m.pause.jump.replace("{n}", String(i + 1))}: ${st.t}`}
                    className="md-stage-btn group flex w-full flex-col overflow-hidden rounded-[6px] bg-white/0 text-left"
                  >
                    <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-[6px]">
                      <img
                        src={STAGE_PHOTOS[i].small}
                        srcSet={`${STAGE_PHOTOS[i].small} 700w, ${STAGE_PHOTOS[i].src} 1200w`}
                        sizes="(min-width: 640px) 32vw, 92vw"
                        alt={st.alt}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        style={{ objectPosition: STAGE_POS[i] }}
                      />
                      <span
                        className="absolute bottom-3 start-3 flex h-10 w-10 items-center justify-center rounded-[4px] text-lg font-extrabold"
                        style={{ background: STAGE_COLOURS[i], color: i === 2 ? "#fff" : "#0e234b" }}
                        aria-hidden="true"
                      >
                        {i + 1}
                      </span>
                    </span>
                    <span className="block px-1 pb-3 pt-4 md:px-2">
                      <span className="block text-xl font-extrabold leading-snug md:text-2xl">{st.t}</span>
                      <span className="mt-1.5 block text-[0.95rem] font-semibold leading-relaxed text-pkf-navy/90">{st.g}</span>
                    </span>
                  </button>
                </Parallax>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
