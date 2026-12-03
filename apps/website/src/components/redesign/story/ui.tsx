import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { EASE, prefersReducedMotion } from "@/lib/motion";

/*
 * Small shared pieces for the story pages (/about, /media, /live, /map, /wall, /ideas, /contact), Dec 2026 redesign.
 * Everything animates transform, opacity or clip-path, and shows its end state for people who ask for reduced motion.
 */

/* ---------------------------------------------------------------- the official handles */

export const HANDLES = [
  { handle: "@joinpasa", name: "Pásalo Pa'lante", href: "https://www.instagram.com/joinpasa/" },
  { handle: "@te.amo_pr", name: "Te Amo PR", href: "https://www.instagram.com/te.amo_pr/" },
  { handle: "@passkindnessforward", name: "Kindness Forward", href: "https://www.instagram.com/passkindnessforward/" },
] as const;

/** Brand colours, full strength, plus the extra bright fields Simone welcomed (Te Amo PR green and yellow, coral). */
export const FIELD = {
  sky: "#00a3e0",
  gold: "#fdb813",
  orange: "#f37023",
  magenta: "#d81b60",
  green: "#39b54a",
  yellow: "#f9d742",
  coral: "#ff6f61",
  cream: "#fff6e0",
  skyWash: "#e8f6fc",
  navy: "#0e234b",
} as const;

/* ---------------------------------------------------------------- looping footage */

/**
 * A short muted loop of real footage from public/story/video (mp4 + webm, webp poster). It only loads and plays while
 * it is on screen, pauses when it leaves, and never autoplays for people who ask for reduced motion (they get the still).
 */
export function LoopVideo({
  name,
  base = "/story/video",
  className = "",
  style,
  objectPosition,
  label,
}: {
  name: string;
  base?: string;
  className?: string;
  style?: CSSProperties;
  objectPosition?: string;
  /** describes the footage for screen readers */
  label?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (prefersReducedMotion()) return;
    if (!("IntersectionObserver" in window)) {
      setLoad(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLoad(true);
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (load) ref.current?.play().catch(() => {});
  }, [load]);
  return (
    <video
      ref={ref}
      className={`h-full w-full object-cover ${className}`}
      style={{ ...style, objectPosition }}
      poster={`${base}/${name}.webp`}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
    >
      {load && (
        <>
          {/* mp4 first: at these settings the h264 files come out smaller than the vp9 ones for most clips */}
          <source src={`${base}/${name}.mp4`} type="video/mp4" />
          <source src={`${base}/${name}.webm`} type="video/webm" />
        </>
      )}
    </video>
  );
}

/* ---------------------------------------------------------------- rolling counter */

function Digit({ d, go, delay }: { d: number; go: boolean; delay: number }) {
  const reduce = useReducedMotion();
  return (
    <span aria-hidden="true" className="relative inline-block overflow-hidden align-top" style={{ height: "1.08em", lineHeight: "1.08em" }}>
      <span className="invisible">0</span>
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={reduce ? { y: `-${d * 10}%` } : { y: "0%" }}
        animate={{ y: go || reduce ? `-${d * 10}%` : "0%" }}
        transition={{ type: "spring", stiffness: 48, damping: 14, mass: 0.9, delay }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="block text-center" style={{ height: "1.08em" }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/**
 * A number whose digits roll into place like a counter (not a fade), once it is in view. When the live value changes,
 * only the digits that changed roll again. Shows `placeholder` (kept invisible) until the value arrives.
 */
export function RollingNumber({
  value,
  locale = "en-US",
  className = "",
  placeholder = "00,000,000",
  prefix = "",
  suffix = "",
}: {
  value: number | null | undefined;
  locale?: string;
  className?: string;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -6% 0px" });
  const text = value == null ? "" : new Intl.NumberFormat(locale).format(Math.round(value));
  if (value == null) {
    return (
      <span ref={ref} className={`tabular invisible ${className}`} aria-hidden="true">
        {placeholder}
      </span>
    );
  }
  const chars = (prefix + text + suffix).split("");
  return (
    <span ref={ref} className={`tabular inline-flex whitespace-nowrap ${className}`} role="text" aria-label={prefix + text + suffix}>
      {chars.map((ch, i) => {
        const key = chars.length - i; // keyed from the right so digits keep their place when the number grows
        return /\d/.test(ch) ? (
          <Digit key={key} d={Number(ch)} go={inView} delay={0.05 * i} />
        ) : (
          <span key={`s${key}`} aria-hidden="true" style={{ lineHeight: "1.08em" }}>
            {ch}
          </span>
        );
      })}
    </span>
  );
}

/* ---------------------------------------------------------------- reveal */

/** Clip-path wipe for a block (a photo frame, a card) the first time it comes into view. */
export function Wipe({
  children,
  className = "",
  style,
  from = "bottom",
  delay = 0,
  duration = 1.05,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  from?: "left" | "right" | "bottom" | "top";
  delay?: number;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const hidden = {
    left: "inset(0% 100% 0% 0%)",
    right: "inset(0% 0% 0% 100%)",
    bottom: "inset(100% 0% 0% 0%)",
    top: "inset(0% 0% 100% 0%)",
  }[from];
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : { clipPath: hidden }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration, ease: [0.77, 0, 0.18, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

/** A label with the four-colour brand strip in front, used once per page at most, not above every heading. */
export function StripLabel({ children, className = "", tone = "navy" }: { children: ReactNode; className?: string; tone?: "navy" | "white" }) {
  return (
    <p className={`flex items-center gap-3 text-sm font-bold md:text-base ${tone === "white" ? "text-white" : "text-pkf-navy"} ${className}`}>
      <span className="brand-strip w-10 shrink-0" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      {children}
    </p>
  );
}

/** Pops in from a slight tilt and scale, once (for stickers, tag bars and pills). */
export function Pop({
  children,
  className = "",
  delay = 0,
  rotate = -2,
  style,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  rotate?: number;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={`inline-block ${className}`}
      style={{ ...style, rotate }}
      initial={reduce ? false : { scale: 0.4, opacity: 0, rotate: rotate - 8 }}
      whileInView={{ scale: 1, opacity: 1, rotate }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ type: "spring", stiffness: 260, damping: 16, delay }}
    >
      {children}
    </motion.span>
  );
}

/** A small photo (or loop) that grows from zero width between words of a headline. */
export function InlinePhoto({
  src,
  video,
  delay = 0,
  className = "",
  objectPosition = "50% 40%",
  play = "load",
  width = 1.7,
}: {
  src?: string;
  video?: string;
  delay?: number;
  className?: string;
  objectPosition?: string;
  play?: "load" | "view";
  /** final width in em */
  width?: number;
}) {
  const reduce = useReducedMotion();
  const target = { width: `${width}em`, opacity: 1 };
  return (
    <motion.span
      aria-hidden="true"
      className={`relative mx-[0.1em] inline-block h-[0.8em] overflow-hidden rounded-[4px] align-[-0.07em] ${className}`}
      initial={reduce ? { width: `${width}em`, opacity: 1 } : { width: "0em", opacity: 0 }}
      {...(play === "load" ? { animate: target } : { whileInView: target, viewport: { once: true } })}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {video ? (
        <LoopVideo name={video} className="absolute inset-0" objectPosition={objectPosition} />
      ) : (
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition }} />
      )}
    </motion.span>
  );
}

/**
 * Mirrors the site navigation's hide-on-scroll (Navbar: hides after 480 px when scrolling down, shows on the way up),
 * so a sticky bar of ours can sit under the navigation while it shows and move to the very top while it is tucked away.
 */
export function useNavTucked() {
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > last + 4 && y > 480) setTucked(true);
      else if (y < last - 4 || y <= 480) setTucked(false);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return tucked;
}
