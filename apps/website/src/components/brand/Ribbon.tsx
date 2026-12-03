import { useId, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RIBBON_GRADIENTS, ribbonGeometry, type Anchor, type RibbonOptions, type RibbonTone } from "@/lib/ribbon";

/**
 * A brand ribbon (see lib/ribbon.ts for the rules). Draws itself on when it scrolls into view, by revealing the
 * filled ribbon through a mask whose centre-line stroke grows from tip to tip, then lets one soft glint run along it
 * once (the "a bit glossy" finish; the ribbon itself stays flat, full-strength colour).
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
  /** only show this copy inside these viewBox rectangles (for the in-front half of a wrap) */
  frontRects?: { x: number; y: number; w: number; h: number }[];
  className?: string;
  style?: React.CSSProperties;
  preserveAspectRatio?: string;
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
  frontRects,
  className = "",
  style,
  preserveAspectRatio = "xMidYMid slice",
  ...geo
}: RibbonProps) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const { outline, centre } = useMemo(
    () => ribbonGeometry(anchors, geo),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(anchors), geo.wmin, geo.wmax, geo.tip, geo.loopA, geo.loopB],
  );
  const [c0, c1] = RIBBON_GRADIENTS[tone];
  const animate = draw && !reduce;
  const maskStroke = (geo.wmax ?? 80) * 2.2;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none ${className}`}
      style={style}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={preserveAspectRatio}
    >
      <defs>
        <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1={reverse ? width : 0} y1="0" x2={reverse ? 0 : width} y2="0">
          <stop offset="0" stopColor={c0} />
          <stop offset="1" stopColor={c1} />
        </linearGradient>
        <mask id={`m${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          {animate ? (
            <motion.path
              d={centre}
              fill="none"
              stroke="#fff"
              strokeWidth={maskStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration, delay, ease: [0.65, 0, 0.35, 1] }}
            />
          ) : (
            <rect x="0" y="0" width={width} height={height} fill="#fff" />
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
          <motion.linearGradient
            id={`s${uid}`}
            gradientUnits="userSpaceOnUse"
            y1="0"
            y2="0"
            initial={{ x1: -width, x2: 0 }}
            whileInView={{ x1: width, x2: width * 2 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.3, delay: delay + duration * 0.8, ease: "easeInOut" }}
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.46" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="0.54" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </motion.linearGradient>
        )}
      </defs>
      <g mask={`url(#m${uid})`} clipPath={frontRects ? `url(#c${uid})` : undefined}>
        <path d={outline} fill={`url(#g${uid})`} />
        {glint && animate && <path d={outline} fill={`url(#s${uid})`} />}
      </g>
    </svg>
  );
}
