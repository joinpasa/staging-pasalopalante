import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { EASE, gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

/**
 * Small motion pieces for the homepage. Everything animates transform or opacity (or a clip-path on a few photos),
 * and everything is skipped for people who ask for reduced motion.
 */

/* ---------------------------------------------------------------- headline */

export type HeadSeg = { text: string; className?: string; whole?: boolean };
export type HeadLine = { segs: HeadSeg[]; className?: string };

/**
 * A two-weight headline whose words rise out of a mask, one after another. A segment marked `whole` (a tag bar)
 * rises as one piece. `play="load"` runs on mount (the hero); otherwise it runs when scrolled into view.
 */
export function RiseHeadline({
  lines,
  as: Tag = "h2",
  className = "",
  delay = 0,
  stagger = 0.06,
  play = "view",
}: {
  lines: HeadLine[];
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  delay?: number;
  stagger?: number;
  play?: "load" | "view";
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const reduce = useReducedMotion();
  const go = play === "load" || inView;
  let i = 0;
  const unit = (key: string, content: ReactNode, cls?: string) => {
    const n = i++;
    return (
      <span key={key} className="rise-mask">
        <motion.span
          className={`rise-word ${cls ?? ""}`}
          initial={reduce ? false : { y: "112%" }}
          animate={go || reduce ? { y: "0%" } : undefined}
          transition={{ duration: 0.85, ease: EASE, delay: delay + n * stagger }}
        >
          {content}
        </motion.span>
      </span>
    );
  };
  return (
    <Tag ref={ref} className={className}>
      {lines.map((line, li) => (
        <span key={li} className={`block ${line.className ?? ""}`}>
          {line.segs.map((seg, si) => {
            if (seg.whole) return [unit(`${li}-${si}`, seg.text, seg.className), " "];
            const words = seg.text.split(" ").filter(Boolean);
            return words.map((w, wi) => [unit(`${li}-${si}-${wi}`, w, seg.className), wi < words.length - 1 || si < line.segs.length - 1 ? " " : null]);
          })}
        </span>
      ))}
    </Tag>
  );
}

/* ---------------------------------------------------------------- fade up */

export function FadeUp({
  children,
  delay = 0,
  className = "",
  y = 28,
  as = "div",
  id,
}: {
  id?: string;
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
  as?: "div" | "li" | "p" | "section";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      id={id}
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </Comp>
  );
}

/* ---------------------------------------------------------------- count up */

function format(n: number, locale: string, decimals: number) {
  try {
    return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
  } catch {
    return n.toFixed(decimals);
  }
}

/**
 * Counts up to `value` once it is in view (ease-out, about 1.8 s). Numbers use tabular figures so the width does not
 * jump while counting. Shows `placeholder` until a value arrives.
 */
export function CountUp({
  value,
  locale = "en-US",
  decimals = 0,
  duration = 1.8,
  from = 0,
  className = "",
  placeholder = " ",
  suffix = "",
}: {
  value: number | null | undefined;
  locale?: string;
  decimals?: number;
  duration?: number;
  from?: number;
  className?: string;
  placeholder?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (value == null || !inView) return;
    if (prefersReducedMotion()) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      const e = 1 - Math.pow(1 - t, 4);
      setShown(from + (value - from) * e);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, inView, duration, from]);

  return (
    <span ref={ref} className={`tabular ${className}`}>
      {shown == null ? placeholder : format(decimals ? shown : Math.round(shown), locale, decimals) + suffix}
    </span>
  );
}

/* ---------------------------------------------------------------- photos */

/**
 * A photo that wipes in (clip-path) when it scrolls into view, while the image inside settles from a slight zoom.
 * With `parallax`, the image also drifts a little against the scroll (GSAP ScrollTrigger, scrubbed).
 */
export function PhotoReveal({
  src,
  alt,
  className = "",
  imgClassName = "",
  from = "left",
  delay = 0,
  parallax = 0,
  eager = false,
  objectPosition,
  style,
  children,
}: {
  style?: CSSProperties;
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  from?: "left" | "right" | "bottom" | "top";
  delay?: number;
  /** drift in percent of the frame height (0 = none) */
  parallax?: number;
  eager?: boolean;
  objectPosition?: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const imgRef = useRef<HTMLImageElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const hidden = {
    left: "inset(0% 100% 0% 0%)",
    right: "inset(0% 0% 0% 100%)",
    bottom: "inset(100% 0% 0% 0%)",
    top: "inset(0% 0% 100% 0%)",
  }[from];

  useEffect(() => {
    if (!parallax || prefersReducedMotion() || !imgRef.current || !frameRef.current) return;
    const tween = gsap.fromTo(
      imgRef.current,
      { yPercent: -parallax },
      {
        yPercent: parallax,
        ease: "none",
        scrollTrigger: { trigger: frameRef.current, start: "top bottom", end: "bottom top", scrub: true },
      },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [parallax]);

  return (
    <motion.div
      ref={frameRef}
      className={`photo-card ${className}`}
      style={style}
      initial={reduce ? false : { clipPath: hidden }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay }}
    >
      <motion.img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover ${parallax ? "scale-[1.16]" : ""} ${imgClassName}`}
        style={objectPosition ? { objectPosition } : undefined}
        initial={reduce ? false : { scale: parallax ? 1.3 : 1.14 }}
        whileInView={{ scale: parallax ? 1.16 : 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.5, ease: EASE, delay }}
      />
      {children}
    </motion.div>
  );
}

/* ---------------------------------------------------------------- buttons */

/**
 * Magnetic press feedback: on a fine pointer the child leans a few pixels towards the cursor and springs back;
 * a press squeezes it slightly. Pass the button or link as the only child.
 */
export function Magnetic({ children, strength = 0.22, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 260, damping: 18, mass: 0.4 });
  const [fine, setFine] = useState(false);

  useEffect(() => {
    setFine(typeof window !== "undefined" && !!window.matchMedia?.("(pointer: fine)").matches);
  }, []);

  if (reduce) return <span className={`inline-flex ${className}`}>{children}</span>;

  return (
    <motion.span
      ref={ref}
      className={`inline-flex ${className}`}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.96 }}
      onPointerMove={(e) => {
        if (!fine || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/** Refresh ScrollTrigger once fonts and late images have settled, so pinned and scrubbed parts measure right. */
export function useScrollTriggerRefresh() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const refresh = () => ScrollTrigger.refresh();
    const id = window.setTimeout(refresh, 600);
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => {});
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("load", refresh);
    };
  }, []);
}

/**
 * Keeps every scroll-linked part of the homepage placed right, on every screen (Simone, 9 Dec: "it scrolled before
 * being in that view"). ScrollTrigger works out once where each part starts and ends. When something above it changes
 * height afterwards (the pledge box's big-pledge chips arriving, the live numbers, a lazy section mounting, a late
 * image), the page moves but those marks don't, so a pin started early and played while its section was still half
 * down the screen. This watches every block of the page and re-measures, top to bottom, whenever one changes height
 * (ScrollTrigger waits for the scroll to rest first, so it never jumps under a thumb).
 *
 * It also takes a #link, and a reload, to the right place once the page exists (ScrollTrigger switches the browser's
 * own scroll memory off, and the lazy sections arrive after the browser would have jumped), and keeps it there while
 * late parts land, until the visitor scrolls themselves. Positions are kept by block and offset, not raw pixels, so
 * they survive pins and late content.
 */
export function useHomeScrollSync() {
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main || typeof ResizeObserver === "undefined") return;
    const blocks = () => Array.from(main.children) as HTMLElement[];
    const top = (el: Element) => el.getBoundingClientRect().top + window.scrollY;

    // 1. re-measure whenever a block changes height or a block arrives
    let timer = 0;
    const remeasure = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        ScrollTrigger.sort();
        ScrollTrigger.refresh(true);
      }, 120);
    };
    const heights = new Map<Element, number>();
    const ro = new ResizeObserver((entries) => {
      let moved = false;
      for (const e of entries) {
        const h = Math.round(e.contentRect.height);
        const was = heights.get(e.target);
        heights.set(e.target, h);
        if (was !== undefined && was >= 0 && Math.abs(h - was) > 1) moved = true;
      }
      if (moved) remeasure();
    });
    const watch = () => {
      let added = false;
      for (const el of blocks()) {
        if (heights.has(el)) continue;
        heights.set(el, -1);
        ro.observe(el);
        added = true;
      }
      return added;
    };
    watch();
    // a new block (a lazy section replacing its placeholder); a pin's own wrapper coming and going is not one
    const mo = new MutationObserver(() => watch() && remeasure());
    mo.observe(main, { childList: true });
    // and the whole page moving without any block changing size: the "Get the app" ribbon on a phone pads the top of
    // the body (it arrives a couple of seconds in, and leaves when dismissed), which shows as the body's full height
    let bodyH = -1;
    const bodyRo = new ResizeObserver(([e]) => {
      const h = Math.round(e.borderBoxSize?.[0]?.blockSize ?? document.body.offsetHeight);
      if (bodyH >= 0 && Math.abs(h - bodyH) > 1) remeasure();
      bodyH = h;
    });
    bodyRo.observe(document.body, { box: "border-box" });
    document.fonts?.ready.then(remeasure).catch(() => {});
    if (document.readyState !== "complete") window.addEventListener("load", remeasure, { once: true });

    // 2. where to keep the page until the visitor takes over: a #link's part, or where a reload left off
    const KEY = "home-scroll";
    let hold: (() => number | null) | null = null;
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) {
      hold = () => {
        const el = document.getElementById(id);
        if (!el) return null;
        // a pinned part starts where its pin starts; anything else as a normal #link would put it (its scroll margin;
        // the navbar tucks itself away on the way down, so the top of the screen is clear)
        const spacer = el.closest(".pin-spacer");
        if (spacer) return top(spacer);
        return top(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
      };
    } else {
      const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
      let saved: { i: number; id: string; off: number } | null = null;
      try {
        saved = nav?.type === "reload" ? JSON.parse(sessionStorage.getItem(KEY) || "null") : null;
      } catch {
        saved = null;
      }
      if (saved && saved.off >= 0) {
        const s = saved;
        hold = () => {
          const list = blocks();
          const el = (s.id && list.find((b) => b.id === s.id || b.querySelector(`:scope > [id="${s.id}"], :scope > .pin-spacer > [id="${s.id}"]`))) || list[s.i];
          return el ? top(el) + s.off : null;
        };
      }
    }
    const go = () => {
      const y = hold?.();
      if (y != null && Math.abs(window.scrollY - y) > 1) window.scrollTo(0, Math.max(0, Math.round(y)));
    };
    // let go once the visitor scrolls themselves (a wheel, a swipe, a key, a press on the scrollbar); a tap, such as
    // closing the "Get the app" ribbon, keeps the part in place while the page moves under it
    const release = (e: Event) => {
      if (e.type === "pointerdown" && e.target !== document.documentElement) return;
      hold = null;
    };
    const handsOn = ["wheel", "touchmove", "keydown", "pointerdown"] as const;
    handsOn.forEach((t) => window.addEventListener(t, release, { passive: true }));
    // try until the target exists, then again after every re-measure, for a few seconds
    const tries: number[] = [0, 150, 400, 800, 1500, 2500, 4000].map((ms) => window.setTimeout(go, ms));
    const giveUp = window.setTimeout(() => (hold = null), 9000);
    ScrollTrigger.addEventListener("refresh", go);

    // 3. remember where we are, by block and offset, for a reload
    let saveTimer = 0;
    const save = () => {
      const y = window.scrollY;
      const list = blocks();
      let i = 0;
      for (let k = 0; k < list.length; k++) if (top(list[k]) <= y + 1) i = k;
      const el = list[i];
      const inner = el?.classList.contains("pin-spacer") ? el.firstElementChild : el;
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ i, id: (el && (el.id || inner?.id)) || "", off: el ? Math.round(y - top(el)) : 0 }));
      } catch {
        /* private mode: no memory, no harm */
      }
    };
    const onScroll = () => {
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(save, 250);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", save);

    return () => {
      ro.disconnect();
      mo.disconnect();
      bodyRo.disconnect();
      window.clearTimeout(timer);
      window.clearTimeout(saveTimer);
      window.clearTimeout(giveUp);
      tries.forEach((t) => window.clearTimeout(t));
      handsOn.forEach((t) => window.removeEventListener(t, release));
      ScrollTrigger.removeEventListener("refresh", go);
      window.removeEventListener("load", remeasure);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", save);
    };
  }, []);
}

/**
 * Refresh ScrollTrigger when this element changes height (a lazy section arriving, a live strip appearing), so the
 * pinned sections further down still start and end in the right place. Debounced; ignores the first measurement.
 */
export function useRefreshOnResize(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let last = -1;
    let id = 0;
    const ro = new ResizeObserver(([entry]) => {
      const h = Math.round(entry.contentRect.height);
      if (last >= 0 && Math.abs(h - last) > 2) {
        window.clearTimeout(id);
        id = window.setTimeout(() => ScrollTrigger.refresh(), 200);
      }
      last = h;
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      window.clearTimeout(id);
    };
  }, [ref]);
}

/* ---------------------------------------------------------------- scroll-linked entrances */

export type ScrubTimeline = ReturnType<typeof gsap.timeline>;

/**
 * A timeline that follows the scroll (GSAP ScrollTrigger, scrubbed) while `ref` crosses the screen, from `start` to
 * `end` (ScrollTrigger positions on the element). `build` adds the tweens; `q` finds elements inside `ref`. If `build`
 * returns a function, it runs whenever the timeline moves and after every refresh (for things drawn from tweened
 * values, like a ribbon). Nothing runs for people who ask for reduced motion, so the page shows its finished state.
 * It never pins, so it never holds the page back from the thumb.
 */
export function useScrub(
  ref: RefObject<HTMLElement>,
  build: (tl: ScrubTimeline, q: (selector: string) => Element[]) => void | (() => void),
  { start = "top 88%", end = "top 35%", scrub = 0.6, enabled = true, deps = [] as unknown[] } = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      // filled in once the timeline is built; a refresh can fire while it is being created
      const hook: { redraw?: () => void } = {};
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: el, start, end, scrub, invalidateOnRefresh: true, onRefresh: () => hook.redraw?.() },
      });
      hook.redraw = build(tl, gsap.utils.selector(el)) || undefined;
      if (hook.redraw) {
        tl.eventCallback("onUpdate", hook.redraw);
        hook.redraw();
      }
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, start, end, ...deps]);
}

type TweenVars = GSAPTweenVars;

/**
 * Each element matching `selector` inside `ref` moves from `from` to `to` as it scrolls up the screen, on its own
 * trigger (so a tall grid on a phone reveals tile by tile). Scrubbed by the scroll, never pinned; skipped for reduced
 * motion, where everything is simply in place. `media` limits it to a media query.
 */
export function useScrubEach(
  ref: RefObject<HTMLElement>,
  selector: string,
  from: TweenVars,
  to: TweenVars,
  { start = "top 96%", end = "top 62%", scrub = 0.5, media = "all", deps = [] as unknown[] } = {},
) {
  useEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const mm = gsap.matchMedia();
    mm.add(media, () => {
      gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector)).forEach((el) => {
        gsap.fromTo(el, { ...from }, { ...to, ease: "none", scrollTrigger: { trigger: el, start, end, scrub, invalidateOnRefresh: true } });
      });
    });
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selector, media, start, end, ...deps]);
}

/**
 * A full-bleed colour field that wipes across its section as the section comes up the screen, so one part hands over
 * to the next instead of a hard colour edge scrolling into view. Put it first inside a `relative isolate bg-white`
 * section whose text reads on white and on the colour (navy on sky, orange or gold). Reduced motion: the field is
 * simply there.
 */
export function FieldWipe({ tone, from = "left" }: { tone: string; from?: "left" | "right" }) {
  const ref = useRef<HTMLSpanElement>(null);
  useScrub(
    ref,
    (tl) => {
      tl.fromTo(ref.current, { clipPath: from === "left" ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut" }, 0);
    },
    { start: "top 100%", end: "top 45%" },
  );
  return <span ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 ${tone}`} />;
}
