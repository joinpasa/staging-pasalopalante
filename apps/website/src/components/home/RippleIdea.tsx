import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import centre from "@/assets/home/ripple-center.webp";
import { useHomeCopy } from "./copy";
import { ThreadPiece } from "./thread";

// Real acts of kindness from the movement (adults only: no children from our own shoots).
const tiles = import.meta.glob<string>("./img/ripple-*.webp", { eager: true, import: "default", query: "?url" });
const KEEP = ["01", "07", "21", "03", "15", "12", "02", "19", "10", "13", "24", "05", "22", "08", "11", "14", "18", "09", "00"];
const PHOTOS = KEEP.map((n) => tiles[`./img/ripple-${n}.webp`]).filter(Boolean);

const ROUNDS = 19;
// ring radius and item size, as % of the ripple box
const RINGS = [
  { n: 3, r: 21, d: 14, photo: true },
  { n: 9, r: 33.5, d: 9.5, photo: true },
  { n: 27, r: 45, d: 6.2, photo: true },
  { n: 81, r: 55, d: 2.1, photo: false },
  { n: 243, r: 63, d: 1.15, photo: false },
];
// the dot rounds, in colours that read on the magenta field
const DOTS = ["bg-pkf-gold", "bg-white", "bg-pkf-navy"];
const STEP_AT = [0, 1, 2, 3];

function roundAt(p: number) {
  if (p < 0.12) return 0;
  if (p < 0.32) return 1;
  if (p < 0.5) return 2;
  if (p < 0.64) return 3;
  return Math.min(ROUNDS, 4 + Math.floor(((p - 0.64) / 0.3) * (ROUNDS - 3)));
}

/**
 * The idea, on a full-bleed magenta field after the white videos: one real person in the middle, and rings of real people
 * spreading out as you scroll, 3, then 9, then 27, then dots for the rounds after, while the number rolls from 1
 * to 1,162,261,467 (3 to the 19th power), labelled as an illustration (it is maths, not a count). The stage stays on
 * screen while it plays: the section is made taller and the stage sticks to the top with CSS (position: sticky), not a
 * script pin, so on a phone it never jumps or lags behind a flick, and a changing address bar can't move it. Everything
 * is visible at every scroll position, and reduced motion shows the finished picture.
 */
export default function RippleIdea() {
  const { lang } = useLanguage();
  const c = useHomeCopy().ripple;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const sectionRef = useRef<HTMLElement>(null);
  const vizRef = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  // the stage sticks while the rounds play; `pinned` is how many screens of scroll that takes (0: not playing)
  // (worked out on the first render too, so the section is its full height from the start, not a frame later)
  const [pinned, setPinned] = useState(() => (prefersReducedMotion() ? 0 : window.matchMedia("(min-width: 1024px)").matches ? 1.7 : 1.35));

  const rings = useMemo(() => {
    let k = 0;
    return RINGS.map((ring, ri) =>
      Array.from({ length: ring.n }, (_, i) => {
        const a = (i / ring.n) * Math.PI * 2 - Math.PI / 2 + ri * 0.35;
        return {
          x: 50 + ring.r * Math.cos(a),
          y: 50 + ring.r * Math.sin(a),
          src: ring.photo ? PHOTOS[k++ % PHOTOS.length] : undefined,
          dot: DOTS[(i + ri) % DOTS.length],
        };
      }),
    );
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const viz = vizRef.current;
    if (!section || !viz) return;
    const mm = gsap.matchMedia();
    mm.add(
      { desktop: "(min-width: 1024px)", motion: "(prefers-reduced-motion: no-preference)" },
      (ctx) => {
        const { desktop, motion } = ctx.conditions as { desktop: boolean; motion: boolean };
        if (!motion) {
          setRound(ROUNDS);
          return;
        }
        // long enough to read each round, short enough not to stall the page (shorter still on a phone)
        setPinned(desktop ? 1.7 : 1.35);
        const q = gsap.utils.selector(viz);
        gsap.set(q("[data-ring] > *"), { scale: 0, opacity: 0 });
        gsap.set(q("[data-guide]"), { strokeDashoffset: 1 });
        const tl = gsap.timeline({
          defaults: { ease: "back.out(1.6)" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => setRound(roundAt(self.progress)),
          },
        });
        const ringAt = [0.1, 0.3, 0.48, 0.64, 0.78];
        ringAt.forEach((at, ri) => {
          tl.to(q(`[data-guide="${ri}"]`), { strokeDashoffset: 0, duration: 0.12, ease: "none" }, at - 0.02);
          tl.to(q(`[data-ring="${ri}"] > *`), { scale: 1, opacity: 1, duration: 0.12, stagger: { amount: 0.08, from: "start" } }, at);
        });
        tl.to(q("[data-zoom]"), { scale: desktop ? 0.74 : 0.7, duration: 0.3, ease: "power1.inOut" }, 0.62);
        tl.to({}, { duration: 0.06 }, 0.94);
        return () => {
          setPinned(0);
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      },
    );
    return () => mm.revert();
  }, []);

  const step = pinned ? Math.min(3, round) : 3;
  const shown = pinned ? round : ROUNDS;
  const value = Math.pow(3, shown);

  return (
    <section
      ref={sectionRef}
      id="idea"
      className="relative bg-pkf-magenta text-white"
      style={pinned ? { height: `${Math.round((1 + pinned) * 100)}svh` } : undefined}
    >
      {/* the stage: sticks to the top of the screen while the rounds play (the section's extra height is the scroll) */}
      <div data-sticky-stage={pinned ? "" : undefined} className={`isolate overflow-hidden ${pinned ? "sticky top-0 h-[100svh]" : ""}`}>
      {/* the page's long ribbon (thread.tsx, piece 9), in gold and orange on the magenta. It rides with the stage, so it
          meets the pieces above and below exactly when the stage sits at the section's top and bottom edges */}
      <ThreadPiece k={9} />
      <div className="mx-auto grid min-h-[100svh] max-w-[1440px] grid-cols-1 content-center gap-4 px-5 pb-8 pt-20 md:px-10 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-14 lg:py-16">
        {/* words */}
        <div className="relative z-[2] lg:col-span-5">
          <p className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
          <h2 className="display-xl mt-4 md:mt-6">
            <span className="hl-light block">{c.line1}</span>
            <span className="hl-heavy block">{c.line2}</span>
          </h2>

          <div className="relative mt-4 min-h-[3.4em] text-lg font-semibold leading-snug md:mt-8 md:min-h-[3em] md:text-2xl">
            {c.steps.map((s, i) => (
              <p
                key={i}
                aria-hidden={i !== step}
                className={`absolute inset-x-0 top-0 transition-[opacity,transform] ${
                  i === step ? "translate-y-0 opacity-100 delay-150 duration-500" : "translate-y-2 opacity-0 duration-200"
                }`}
              >
                {s}
              </p>
            ))}
          </div>

          <div className="mt-3 md:mt-8">
            <p className="giant tabular-nums leading-[0.9] text-white" style={{ fontSize: "clamp(2.4rem, 0.8rem + 3.6vw, 4.6rem)" }} aria-live="off">
              {value.toLocaleString(locale)}
            </p>
            <p className="mt-3 flex flex-wrap items-center gap-3">
              <span className="tag-bar tag-bar--gold text-base font-extrabold md:text-xl">{c.unit}</span>
              <span className="text-base font-bold md:text-lg">
                {c.round} {shown} / {ROUNDS}
              </span>
            </p>
            <p className="mt-3 max-w-md border-s-4 border-pkf-gold ps-3 text-base font-semibold leading-snug">{c.note}</p>
          </div>
          <div className="mt-5 hidden gap-2 md:flex" aria-hidden="true">
            {STEP_AT.map((_, i) => (
              <span key={i} className={`h-2 flex-1 border-2 border-white transition-colors duration-300 ${i <= step ? "bg-white" : "bg-transparent"}`} />
            ))}
          </div>
        </div>

        {/* the ripple */}
        <div className="relative z-[1] lg:col-span-7">
          <div
            ref={vizRef}
            role="img"
            aria-label={c.gridAlt}
            className="relative mx-auto aspect-square w-[min(80vw,46svh)] lg:w-[min(52vw,82vh,820px)]"
          >
            {/* 10 Dec 2026: the background ribbon keeps clear of the round picture as it ends up (the outer rings reach
                about 48% of the box from its centre once it has zoomed out), not just of what has grown so far */}
            <span data-thread-avoid aria-hidden="true" className="pointer-events-none absolute left-[2%] top-[20%] h-[60%] w-[96%]" />
            <span data-thread-avoid aria-hidden="true" className="pointer-events-none absolute left-[20%] top-[2%] h-[96%] w-[60%]" />
            <span data-thread-avoid aria-hidden="true" className="pointer-events-none absolute left-[9%] top-[9%] h-[82%] w-[82%]" />
            <div data-zoom className="absolute inset-0">
              {/* the rings of little photos and dots grow in as you scroll: the background ribbon plans round the
                  finished picture, not whatever has grown by the time it measures, so it ignores them (it stays
                  behind them either way) */}
              <div data-thread-skip className="absolute inset-0">
                <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
                  {RINGS.map((ring, ri) => (
                    <circle
                      key={ri}
                      data-guide={ri}
                      cx="50"
                      cy="50"
                      r={ring.r}
                      fill="none"
                      stroke={ri % 2 ? "#fdb813" : "#ffffff"}
                      strokeWidth={ri < 3 ? 0.35 : 0.2}
                      pathLength={1}
                      strokeDasharray="1 1"
                    />
                  ))}
                </svg>
                {rings.map((items, ri) => (
                  <div key={ri} data-ring={ri} className="absolute inset-0">
                    {items.map((it, i) =>
                      it.src ? (
                        <span
                          key={i}
                          className="absolute overflow-hidden rounded-full border-white bg-white shadow-[0_10px_24px_-10px_rgba(14,35,75,0.55)]"
                          style={{
                            left: `${it.x}%`,
                            top: `${it.y}%`,
                            width: `${RINGS[ri].d}%`,
                            height: `${RINGS[ri].d}%`,
                            translate: "-50% -50%",
                            borderWidth: ri === 0 ? 4 : ri === 1 ? 3 : 2,
                          }}
                        >
                          <img src={it.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                        </span>
                      ) : (
                        <span
                          key={i}
                          className={`absolute rounded-full ${it.dot}`}
                          style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${RINGS[ri].d}%`, height: `${RINGS[ri].d}%`, translate: "-50% -50%" }}
                        />
                      ),
                    )}
                  </div>
                ))}
              </div>
              {/* the one person it starts with */}
              <span className="absolute left-1/2 top-1/2 h-[25%] w-[25%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-[6px] border-white bg-white shadow-[0_18px_40px_-14px_rgba(14,35,75,0.6)]">
                <img src={centre} alt="" decoding="async" className="h-full w-full object-cover" />
              </span>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
