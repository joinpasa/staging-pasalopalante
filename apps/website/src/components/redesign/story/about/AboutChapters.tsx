import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Play } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useStoryCopy } from "../copy";
import { FIELD, LoopVideo, Pop, Wipe, useNavTucked } from "../ui";

/*
 * Four chapters after Walton Family Foundation's chapter pages: a fixed 01 to 04 index on the left fills as you read,
 * the photos in each chapter are layered front and back and drift at two speeds, and chapter three ends on a stacked
 * pull quote. Phones get the index as a slim bar under the navigation.
 * Mostly white (Simone, 3 Dec: "make it dominantly white still"): chapters 1, 2 and 4 are white with their colour as a
 * block behind the photos; only chapter 3, the record, is a full-bleed field of colour.
 */

type Tone = { bg: string; ink: string; soft: string; accent: string; field?: boolean };
const TONES: Tone[] = [
  { bg: FIELD.sky, ink: FIELD.navy, soft: "#0e234bcc", accent: FIELD.gold },
  { bg: FIELD.gold, ink: FIELD.navy, soft: "#0e234bcc", accent: FIELD.magenta },
  { bg: FIELD.magenta, ink: "#ffffff", soft: "#ffffffe6", accent: FIELD.gold, field: true },
  { bg: FIELD.green, ink: FIELD.navy, soft: "#0e234bd9", accent: "#ffffff" },
];
/** what the reading index and text sit on in each chapter */
const ground = (t: Tone) => (t.field ? t.bg : "#ffffff");

function useParallax(target: React.RefObject<HTMLElement>, range: [string, string]) {
  const { scrollYProgress } = useScroll({ target, offset: ["start end", "end start"] });
  return useTransform(scrollYProgress, [0, 1], range);
}

/** A framed photo or loop with a caption bar; frames are square-ish, never pills. */
function Frame({
  children,
  className = "",
  y,
  from = "bottom",
  delay = 0,
  ring,
}: {
  children: ReactNode;
  className?: string;
  y?: MotionValue<string>;
  from?: "left" | "right" | "bottom" | "top";
  delay?: number;
  ring?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={`absolute ${className}`} style={reduce || !y ? undefined : { y }}>
      <Wipe from={from} delay={delay} className="photo-card h-full w-full" style={ring ? { boxShadow: `0 0 0 6px ${ring}, 0 28px 56px -28px rgba(14,35,75,0.5)` } : undefined}>
        {children}
      </Wipe>
    </motion.div>
  );
}

function Img({ src, alt, pos }: { src: string; alt: string; pos?: string }) {
  return <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={pos ? { objectPosition: pos } : undefined} />;
}

function Caption({ children, tone }: { children: ReactNode; tone: Tone }) {
  return (
    <p className="mt-6 flex items-center gap-2 text-sm font-semibold" style={{ color: tone.field ? tone.soft : "#0e234bcc" }}>
      <span className="inline-block h-[3px] w-6" style={{ background: tone.field ? tone.ink : tone.bg }} aria-hidden="true" />
      {children}
    </p>
  );
}

/* --------------------------------------------------------------------------- the four picture sets */

function RootsPictures({ alt }: { alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const back = useParallax(ref, ["6%", "-6%"]);
  const front = useParallax(ref, ["26%", "-26%"]);
  const third = useParallax(ref, ["40%", "-30%"]);
  return (
    <div ref={ref} className="relative mx-auto aspect-[5/6] w-full max-w-[560px]">
      <Frame className="right-0 top-0 h-[82%] w-[62%]" y={back} from="top">
        <Img src="/story/acts/roof.webp" alt={alt} pos="50% 40%" />
      </Frame>
      <Frame className="bottom-[2%] left-0 z-[2] h-[44%] w-[56%]" y={front} from="left" delay={0.2} ring={FIELD.sky}>
        <Img src="/story/acts/water.webp" alt="" />
      </Frame>
      <Frame className="left-[8%] top-[6%] z-[1] h-[34%] w-[30%]" y={third} from="bottom" delay={0.35} ring={FIELD.sky}>
        <Img src="/story/acts/garden.webp" alt="" pos="50% 60%" />
      </Frame>
    </div>
  );
}

function AnthemPictures({ alt }: { alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const back = useParallax(ref, ["5%", "-5%"]);
  const front = useParallax(ref, ["30%", "-24%"]);
  return (
    <div ref={ref} className="relative mx-auto aspect-[6/5] w-full max-w-[640px]">
      <Frame className="left-0 top-[4%] h-[70%] w-[84%]" y={back} from="left">
        <LoopVideo name="guitar" label={alt} objectPosition="40% 50%" />
      </Frame>
      <Frame className="bottom-0 right-0 z-[2] h-[48%] w-[46%]" y={front} from="right" delay={0.25} ring={FIELD.gold}>
        <LoopVideo name="driver" objectPosition="40% 40%" />
      </Frame>
      <div className="absolute -top-3 right-[6%] z-[3]">
        <Pop rotate={3} delay={0.4}>
          <span className="tag-bar tag-bar--magenta text-lg font-extrabold md:text-xl">Sie7e · Latin Grammy</span>
        </Pop>
      </div>
    </div>
  );
}

const STORY_FAN = ["alcalde", "adamonzon", "gary", "reporter", "mayor"];

function FiveDaysPictures({ alt }: { alt: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // the stack is still closed when it first sits whole on the screen, and fans out as it rises to just above the
  // middle (it used to start opening as soon as its top edge appeared, so it arrived half open).
  // Phones (10 Dec 2026): the box is two thirds of a small phone's screen, so "whole on the screen" to "centre at 40%"
  // was under 200 px of scroll and the fan was mostly open before it could be watched. There it starts as soon as the
  // cards themselves (the middle of the box) are whole on the screen and opens over the rest of the way to 40%, with a
  // quicker spring so it keeps up with a flick. Wider screens are unchanged.
  const { scrollY } = useScroll();
  const open = useTransform(scrollY, () => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return 0;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const centre = r.top + r.height / 2;
    const from = window.innerWidth < 640 ? vh - Math.min(150, r.height * 0.36) : vh - r.height / 2;
    const to = vh * 0.4;
    return Math.max(0, Math.min(1, (from - centre) / Math.max(1, from - to)));
  });
  const phone = typeof window !== "undefined" && window.innerWidth < 640;
  const spring = useSpring(open, phone ? { stiffness: 150, damping: 24 } : { stiffness: 80, damping: 20 });
  const settled = useMotionValue(1);
  const spread = reduce ? settled : spring;
  return (
    <div ref={ref} className="relative mx-auto flex h-[420px] w-full max-w-[620px] items-center justify-center md:h-[520px]" role="img" aria-label={alt}>
      {STORY_FAN.map((name, i) => {
        const k = i - 2;
        return (
          <FanCard key={name} k={k} spread={spread} src={`/story/people/${name}.webp`} />
        );
      })}
    </div>
  );
}

function FanCard({ k, spread, src }: { k: number; spread: MotionValue<number>; src: string }) {
  const x = useTransform(spread, (v: number) => `${k * 62 * v}%`);
  const rotate = useTransform(spread, (v: number) => k * 7 * v);
  const y = useTransform(spread, (v: number) => `${Math.abs(k) * 6 * v}%`);
  return (
    <motion.div
      className="absolute aspect-[9/16] w-[34%] max-w-[200px] overflow-hidden rounded-[6px] bg-white p-[5px] shadow-[0_30px_50px_-26px_rgba(14,35,75,0.7)]"
      style={{ x, rotate, y, zIndex: 10 - Math.abs(k) }}
    >
      <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full rounded-[3px] object-cover" />
    </motion.div>
  );
}

const FACES = ["anja", "braxton", "carmen", "g01", "g02", "g03", "g04", "g05", "g06", "g07", "g08", "g10", "g11", "g14", "g15", "jill"];

function WorldPictures({ alt }: { alt: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const back = useParallax(ref, ["4%", "-4%"]);
  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[640px]">
      <motion.div style={reduce ? undefined : { y: back }}>
        <Wipe from="top" className="photo-card aspect-video w-full">
          <LoopVideo name="hall" label={alt} />
        </Wipe>
      </motion.div>
      <ul className="relative z-[2] -mt-10 grid grid-cols-8 gap-1.5 px-3 md:-mt-14 md:gap-2 md:px-6" aria-label={alt}>
        {FACES.map((f, i) => (
          <motion.li
            key={f}
            className="aspect-square overflow-hidden rounded-[4px] bg-white p-[3px] shadow-[0_14px_24px_-16px_rgba(14,35,75,0.7)]"
            initial={reduce ? false : { opacity: 0, scale: 0.3, rotate: (i % 2 ? 1 : -1) * 10 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.25 + ((i * 7) % 16) * 0.04 }}
          >
            <img src={`/story/faces/${f}.webp`} alt="" loading="lazy" decoding="async" className="h-full w-full rounded-[2px] object-cover" />
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------------------------------------------------- one chapter */

function Chapter({
  index,
  tone,
  when,
  h1,
  h2,
  body,
  cap,
  pictures,
  flip,
  extra,
  setRef,
}: {
  index: number;
  tone: Tone;
  when: string;
  h1: string;
  h2: string;
  body: string;
  cap: string;
  pictures: ReactNode;
  flip?: boolean;
  extra?: ReactNode;
  setRef: (el: HTMLElement | null) => void;
}) {
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -12% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });
  return (
    <section
      ref={setRef}
      id={`chapter-${index + 1}`}
      data-chapter={index}
      className={`relative flex scroll-mt-0 items-center overflow-hidden ${tone.field ? "py-16 md:min-h-[100svh] md:py-28" : "py-12 md:py-28"}`}
      style={{ background: ground(tone), color: tone.field ? tone.ink : FIELD.navy }}
    >
      {/* the chapter number, huge and cropped, as part of the field */}
      {tone.field && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[0.2em] select-none text-[38vw] font-extrabold leading-none tracking-[-0.06em] md:text-[26vw]"
          style={{ color: "#ffffff", opacity: 0.16, [flip ? "left" : "right"]: "-0.04em" } as React.CSSProperties}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
      )}
      <div className="relative mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-10 px-5 md:gap-12 md:px-10 lg:grid-cols-12 lg:gap-10 lg:pe-14 lg:ps-[200px]">
        <div className={`lg:col-span-5 ${flip ? "lg:order-2" : ""}`}>
          <motion.p {...fade(0)} className="text-sm font-extrabold md:text-base">
            <span className="tabular me-3">{String(index + 1).padStart(2, "0")}</span>
            <span style={{ color: tone.field ? tone.soft : "#0e234bcc" }}>{when}</span>
          </motion.p>
          <motion.h2 {...fade(0.08)} className="display-lg mt-4" style={{ fontSize: "clamp(1.75rem, 1rem + 3.4vw, 4rem)" }}>
            <span className="hl-light block text-[0.6em] leading-[1.15]">{h1}</span>
            <span className="hl-heavy block">{h2}</span>
          </motion.h2>
          <motion.p {...fade(0.18)} className="mt-6 max-w-[34rem] text-[1.06rem] font-medium leading-[1.7] md:text-lg">
            {body}
          </motion.p>
          {extra}
          <motion.div {...fade(0.3)}>
            <Caption tone={tone}>{cap}</Caption>
          </motion.div>
        </div>
        <div className={`relative lg:col-span-7 ${flip ? "lg:order-1" : ""}`}>
          {!tone.field && (
            // the chapter's colour as one block behind its photos, with the number cropped in its corner
            <motion.span
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-6 -top-6 overflow-hidden md:-bottom-10 md:-top-10 ${flip ? "-left-5 right-[12%] md:-left-10" : "-right-5 left-[12%] md:-right-10"}`}
              style={{ background: tone.bg, borderRadius: 6 }}
              initial={reduce ? false : { clipPath: flip ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" }}
              whileInView={{ clipPath: "inset(0 0% 0 0%)" }}
              viewport={{ once: true, margin: "0px 0px -15% 0px" }}
              transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1] }}
            >
              <span
                className={`absolute -bottom-[0.18em] select-none text-[9rem] font-extrabold leading-none tracking-[-0.06em] text-white md:text-[15rem] ${flip ? "left-4" : "right-4"}`}
                style={{ opacity: 0.35 }}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            </motion.span>
          )}
          <div className="relative">{pictures}</div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------- the stacked pull quote */

function StackedQuote({ lines, note }: { lines: string[]; note: string }) {
  const bars = ["tag-bar--gold", "tag-bar--white", "tag-bar--sky"];
  const tilt = [-2, 1.5, -1];
  return (
    <figure className="mt-9">
      <blockquote lang="es" className="flex flex-col items-start gap-1.5">
        {lines.map((l, i) => (
          <Pop key={l} rotate={tilt[i]} delay={0.15 + i * 0.14}>
            <span className={`tag-bar ${bars[i]} text-[1.7rem] font-extrabold leading-tight md:text-[2.2rem]`}>{l}</span>
          </Pop>
        ))}
      </blockquote>
      <figcaption className="mt-4 text-sm font-semibold text-white/90">{note}</figcaption>
    </figure>
  );
}

/* --------------------------------------------------------------------------- the index */

export default function AboutChapters() {
  const t = useStoryCopy();
  const a = t.about;
  const ch = a.chapters;
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  useEffect(() => {
    // the chapter crossing the middle of the screen. Looked up afresh whenever a chapter crosses the band and when the
    // screen changes height (a phone's address bar), so the index cannot be left showing the chapter before.
    const pick = () => {
      const mid = window.innerHeight / 2;
      for (const el of refs.current) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) return setActive(Number(el.dataset.chapter));
      }
    };
    const io = new IntersectionObserver(pick, { rootMargin: "-45% 0px -50% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    window.addEventListener("resize", pick);
    return () => {
      io.disconnect();
      window.removeEventListener("resize", pick);
    };
  }, []);

  const tone = TONES[active];
  const navTucked = useNavTucked();
  const railInk = tone.field ? tone.ink : FIELD.navy;
  const pictures = [
    <RootsPictures key="r" alt={ch[0].cap} />,
    <AnthemPictures key="a" alt={ch[1].cap} />,
    <FiveDaysPictures key="f" alt={ch[2].cap} />,
    <WorldPictures key="w" alt={ch[3].cap} />,
  ];

  return (
    <div id="chapters" ref={wrap} className="relative scroll-mt-[72px]">
      <h2 className="sr-only">{a.chaptersLabel}</h2>

      {/* desktop: the fixed index on the left */}
      <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block" aria-hidden="false">
        <nav aria-label={a.chaptersLabel} className="pointer-events-auto sticky top-0 flex h-screen w-[170px] flex-col justify-center ps-10" style={{ color: railInk }}>
          <div className="relative flex gap-4">
            <span className="relative w-[3px] shrink-0 overflow-hidden" style={{ background: `${railInk}33` }}>
              <motion.span className="absolute inset-x-0 top-0 h-full origin-top" style={{ scaleY: fill, background: tone.field ? railInk : tone.bg }} />
            </span>
            <ol className="flex flex-col gap-5 py-1">
              {ch.map((c, i) => (
                <li key={c.short}>
                  <a href={`#chapter-${i + 1}`} className="group block transition-opacity duration-300" style={{ opacity: i === active ? 1 : 0.55 }}>
                    <span className="tabular block text-2xl font-extrabold leading-none">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`mt-1 block text-sm font-bold transition-transform duration-300 ${i === active ? "translate-x-1" : ""}`}>{c.short}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>
      </div>

      {/* phones and tablets: a slim bar under the navigation */}
      <div className="pointer-events-none absolute inset-0 z-20 lg:hidden">
        <motion.div
          className="pointer-events-auto sticky top-0 flex items-center gap-3 px-5 py-2.5 text-sm font-extrabold shadow-[0_8px_20px_-16px_rgba(14,35,75,0.6)] md:px-10"
          // below the phone's "Get the app" ribbon while that is up
          style={{ background: tone.bg, color: tone.ink, top: "var(--install-ribbon-h, 0px)" }}
          initial={false}
          animate={{ y: navTucked ? 0 : 72 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          <span className="tabular">{String(active + 1).padStart(2, "0")} / 04</span>
          <span className="truncate">{ch[active].short}</span>
          <span className="relative ms-auto h-[3px] w-24 overflow-hidden" style={{ background: `${tone.ink}33` }}>
            <motion.span className="absolute inset-0 origin-left" style={{ scaleX: fill, background: tone.ink }} />
          </span>
        </motion.div>
      </div>

      {ch.map((c, i) => (
        <Chapter
          key={c.short}
          index={i}
          tone={TONES[i]}
          when={c.when}
          h1={c.h1}
          h2={c.h2}
          body={c.body}
          cap={c.cap}
          flip={i % 2 === 1}
          pictures={pictures[i]}
          extra={
            i === 2 && "quote" in c ? (
              <StackedQuote lines={c.quote as string[]} note={c.quoteNote as string} />
            ) : i === 1 ? (
              // the anthem itself, on YouTube (the old homepage's link); a plain link, never an autoplaying embed
              <a
                href="https://www.youtube.com/watch?v=7QYC6u6xH0o"
                target="_blank"
                rel="noopener noreferrer"
                className="link-draw mt-5 inline-flex min-h-[44px] items-center gap-2 text-base"
              >
                <Play size={18} aria-hidden="true" />
                {a.anthemLink}
              </a>
            ) : undefined
          }
          setRef={(el) => (refs.current[i] = el)}
        />
      ))}
    </div>
  );
}
