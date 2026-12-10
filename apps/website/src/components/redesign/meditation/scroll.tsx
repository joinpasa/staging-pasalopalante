import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, type CSSProperties, type ImgHTMLAttributes, type ReactNode } from "react";

/*
 * Scroll-linked helpers for /meditation-day. Every one of them reads the native scroll (Lenis drives it smoothly),
 * moves only transforms, and stands still for people who prefer reduced motion, so the page shows its end state.
 */

/** How far an element has travelled through the viewport: 0 as its top enters at the bottom, 1 as its bottom leaves. */
export function useThrough(ref: React.RefObject<HTMLElement>, offset: ["start end", "end start"] | [string, string] = ["start end", "end start"]): MotionValue<number> {
  // framer's offset type is a template-literal union; our two strings are always valid edges
  const { scrollYProgress } = useScroll({ target: ref, offset: offset as never });
  return scrollYProgress;
}

/** A block that drifts from `from` to `to` pixels as it passes through the viewport (parallax depth). */
export function Parallax({
  children,
  from = 60,
  to = -60,
  className = "",
  style,
}: {
  children: ReactNode;
  from?: number;
  to?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const p = useThrough(ref);
  const y = useTransform(p, [0, 1], [from, to]);
  return (
    <motion.div ref={ref} className={className} style={{ ...style, y: reduce ? 0 : y }}>
      {children}
    </motion.div>
  );
}

/**
 * A photo that settles as it scrolls through its frame: it starts a little zoomed in and lower, and eases to rest.
 * Put it inside a positioned frame with overflow hidden (a .photo-card).
 */
export function DriftImg({
  zoom = 1.18,
  shift = 5,
  className = "",
  style,
  ...img
}: ImgHTMLAttributes<HTMLImageElement> & { zoom?: number; shift?: number }) {
  const ref = useRef<HTMLImageElement>(null);
  const reduce = useReducedMotion();
  const p = useThrough(ref);
  // the zoom always leaves more overflow than the drift uses, so no edge ever shows: 9% spare against 5% at the start,
  // 4% against 3% at the end
  const scale = useTransform(p, [0, 1], [zoom, 1.08]);
  const y = useTransform(p, [0, 1], [`${shift}%`, `${-shift * 0.6}%`]);
  return (
    <motion.img
      ref={ref}
      {...(img as object)}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
      style={{ ...style, scale: reduce ? 1 : scale, y: reduce ? 0 : y, willChange: "transform" }}
    />
  );
}

/**
 * Runs `paint` whenever the page scrolls, resizes or changes height (at most once a frame), and once on mount. For
 * scroll-linked parts that must always match where the page is: `paint` reads the element's box straight from the
 * layout every time, so nothing can go stale after a fast fling, a reload part-way down or a phone's address bar
 * changing the screen height.
 */
export function useScrollPaint(paint: () => void) {
  const ref = useRef(paint);
  ref.current = paint;
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      ref.current();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(document.body);
    const t = window.setTimeout(schedule, 400);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
    };
  }, []);
}
