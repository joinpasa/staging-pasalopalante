import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RIBBON_GRADIENTS, ribbonGeometry, type Anchor, type RibbonOptions, type RibbonTone } from "@/lib/ribbon";
import { gsap, ScrollTrigger } from "@/lib/motion";

/**
 * A brand ribbon (see lib/ribbon.ts for the rules). Draws itself on when it scrolls into view, by revealing the
 * filled ribbon through a mask whose centre-line stroke grows from tip to tip, then lets one soft glint run along it
 * once (the "a bit glossy" finish; the ribbon itself stays flat, full-strength colour).
 *
 * `scrub`: instead of playing once, the drawing follows the scroll (GSAP ScrollTrigger), so the ribbon grows as the
 * visitor moves down the page and runs its glint when it is complete. `scrubStart`/`scrubEnd` are ScrollTrigger
 * positions measured on the ribbon's own box.
 *
 * Wrapping: render the same ribbon twice, one behind an element and one in front of it with `frontRects`, to make it
 * look as if the ribbon wraps round the element. `frontRects` are viewBox rectangles where this copy is visible.
 *
 * Place it absolutely inside a positioned parent; it is decorative (aria-hidden) and never takes pointer events.
 */
export interface RibbonProps extends RibbonOptions {
  anchors: Anchor[];
  /** viewBox width and height the anchors are drawn in */
  width: number;
  height: number;
  tone?: RibbonTone;
  /** gradient runs left to right by default; set to flip it */
  reverse?: boolean;
  /** draw on when in view (default true); false shows it complete */
  draw?: boolean;
  /** seconds for the draw */
  duration?: number;
  delay?: number;
  /** one glint along the ribbon after it is drawn */
  glint?: boolean;
  /** draw with the scroll instead of once */
  scrub?: boolean;
  scrubStart?: string;
  scrubEnd?: string;
  /** only show this copy inside these viewBox rectangles (for the in-front half of a wrap) */
  frontRects?: { x: number; y: number; w: number; h: number }[];
  className?: string;
  style?: React.CSSProperties;
  preserveAspectRatio?: string;
  /** how much of the ribbon must be on screen before it draws (0 to 1, default 0.2); use 0 for very long ribbons */
  viewAmount?: number;
  /**
   * Keep the widest part of the ribbon this many CSS pixels thick on screen, however the SVG is scaled (it measures
   * itself). wmin keeps its ratio to wmax (default 0.82) and the tips scale with it. Brief: 56 to 72 on desktop.
   */
  px?: number;
  /** the same for viewports under 640 px wide (default px x 0.62; brief: about 34 to 44) */
  pxSmall?: number;
}

export default function Ribbon({
  anchors,
  width,
  height,
  tone = "sun",
  reverse = false,
  draw = true,
  duration = 1.6,
  delay = 0,
  glint = true,
  scrub = false,
  scrubStart = "top 85%",
  scrubEnd = "bottom 40%",
  frontRects,
  className = "",
  style,
  preserveAspectRatio = "xMidYMid slice",
  viewAmount = 0.2,
  px,
  pxSmall,
  ...given
}: RibbonProps) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const maskPathRef = useRef<SVGPathElement>(null);
  const glintRef = useRef<SVGLinearGradientElement>(null);
  // `px`: measure how the SVG is scaled on screen and size the ribbon in viewBox units to match.
  const [fit, setFit] = useState<{ scale: number; small: boolean } | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!px || !svg) return;
    const measure = () => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width / width;
      const sy = r.height / height;
      const scale = preserveAspectRatio.includes("slice") ? Math.max(sx, sy) : preserveAspectRatio === "none" ? (sx + sy) / 2 : Math.min(sx, sy);
      const small = window.innerWidth < 640;
      setFit((f) => (f && Math.abs(f.scale - scale) < 0.002 && f.small === small ? f : { scale, small }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [px, width, height, preserveAspectRatio]);

  const geo = useMemo(() => {
    if (!px || !fit) return given;
    const target = fit.small ? (pxSmall ?? px * 0.62) : px;
    const wmax = target / fit.scale;
    const ratio = given.wmin != null && given.wmax ? given.wmin / given.wmax : 0.82;
    return { ...given, wmax, wmin: wmax * ratio, tip: ((given.tip ?? 220) * wmax) / (given.wmax ?? 80) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [px, pxSmall, fit, given.wmin, given.wmax, given.tip, given.loopA, given.loopB, given.capStart, given.capEnd]);
  const hidden = !!px && !fit;

  const { outline, centre } = useMemo(
    () => ribbonGeometry(anchors, geo),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(anchors), geo.wmin, geo.wmax, geo.tip, geo.loopA, geo.loopB, geo.capStart, geo.capEnd],
  );
  const [c0, c1] = RIBBON_GRADIENTS[tone];
  const animate = draw && !reduce;
  const scrubbing = animate && scrub;
  const maskStroke = (geo.wmax ?? 80) * 2.2;

  // Scroll-scrubbed drawing: the mask's stroke dash follows the scroll position.
  useEffect(() => {
    if (!scrubbing || !svgRef.current || !maskPathRef.current) return;
    const path = maskPathRef.current;
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len}`;
    path.style.strokeDashoffset = `${len}`;
    let glinted = false;
    const runGlint = () => {
      if (glinted || !glint || !glintRef.current) return;
      glinted = true;
      gsap.fromTo(
        glintRef.current,
        { attr: { x1: -width, x2: 0 } },
        { attr: { x1: width, x2: width * 2 }, duration: 1.3, ease: "power2.inOut" },
      );
    };
    const st = ScrollTrigger.create({
      trigger: svgRef.current,
      start: scrubStart,
      end: scrubEnd,
      scrub: 0.6,
      onUpdate: (self) => {
        path.style.strokeDashoffset = `${len * (1 - self.progress)}`;
        if (self.progress > 0.985) runGlint();
      },
    });
    return () => st.kill();
  }, [scrubbing, centre, scrubStart, scrubEnd, glint, width]);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none ${className}`}
      style={hidden ? { ...style, opacity: 0 } : style}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={preserveAspectRatio}
    >
      <defs>
        <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1={reverse ? width : 0} y1="0" x2={reverse ? 0 : width} y2="0">
          <stop offset="0" stopColor={c0} />
          <stop offset="1" stopColor={c1} />
        </linearGradient>
        <mask id={`m${uid}`} maskUnits="userSpaceOnUse" x={-width} y={-height} width={width * 3} height={height * 3}>
          {scrubbing ? (
            <path
              ref={maskPathRef}
              d={centre}
              fill="none"
              stroke="#fff"
              strokeWidth={maskStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : animate ? (
            <motion.path
              d={centre}
              fill="none"
              stroke="#fff"
              strokeWidth={maskStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: viewAmount }}
              transition={{ duration, delay, ease: [0.65, 0, 0.35, 1] }}
            />
          ) : (
            <rect x={-width} y={-height} width={width * 3} height={height * 3} fill="#fff" />
          )}
        </mask>
        {frontRects && (
          <clipPath id={`c${uid}`}>
            {frontRects.map((r, i) => (
              <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </clipPath>
        )}
        {glint && animate && (
          // a narrow white band (8% of the width) that slides across once, after the draw
          scrubbing ? (
            <linearGradient ref={glintRef} id={`s${uid}`} gradientUnits="userSpaceOnUse" x1={-width} x2={0} y1="0" y2="0">
              <GlintStops />
            </linearGradient>
          ) : (
            <motion.linearGradient
              id={`s${uid}`}
              gradientUnits="userSpaceOnUse"
              y1="0"
              y2="0"
              initial={{ x1: -width, x2: 0 }}
              whileInView={{ x1: width, x2: width * 2 }}
              viewport={{ once: true, amount: viewAmount }}
              transition={{ duration: 1.3, delay: delay + duration * 0.8, ease: "easeInOut" }}
            >
              <GlintStops />
            </motion.linearGradient>
          )
        )}
      </defs>
      <g mask={`url(#m${uid})`} clipPath={frontRects ? `url(#c${uid})` : undefined}>
        <path d={outline} fill={`url(#g${uid})`} />
        {glint && animate && <path d={outline} fill={`url(#s${uid})`} />}
      </g>
    </svg>
  );
}

function GlintStops() {
  return (
    <>
      <stop offset="0" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.46" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
      <stop offset="0.54" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#fff" stopOpacity="0" />
    </>
  );
}
