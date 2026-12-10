import { useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { RIBBON_GRADIENTS, RIBBON_MIDS, progressRange, ribbonDepthOn, ribbonOriginal, type RibbonProgress, ribbonGeometry, type Anchor, type RibbonOptions, type RibbonTone } from "@/lib/ribbon";
import type { DepthOptions } from "@/lib/ribbonDepth";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { ribbonMid } from "@/lib/ribbon3d/geometry";
import RibbonDepthSvg from "./RibbonDepth";
import { Ribbon3DLayer, useRibbon3D, type Ribbon3DOptions } from "./Ribbon3DLayer";

/**
 * A brand ribbon (see lib/ribbon.ts for the rules). Draws itself on when it scrolls into view, by revealing the
 * filled ribbon through a mask whose centre-line stroke grows from tip to tip, then lets one soft glint run along it
 * once (the "a bit glossy" finish; the ribbon itself stays full-strength colour).
 *
 * 3D (9 Dec 2026): with RIBBON_3D on in lib/ribbon.ts, the ribbon is drawn with three.js as a real 3D ribbon
 * (Ribbon3DLayer.tsx, lib/ribbon3d/): same outline and thickness, soft light, both faces, and it can wrap round page
 * elements (`wraps`). Reduced motion, no WebGL or a low-powered device get this flat SVG ribbon. `engine="svg"` keeps
 * one ribbon flat. With RIBBON_3D off, RIBBON_DEPTH switches on the older SVG-only depth look (RibbonDepth.tsx).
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
export interface RibbonProps extends RibbonOptions, Ribbon3DOptions {
  /** "auto" follows RIBBON_3D; "webgl" always tries 3D; "svg" always draws the SVG ribbon */
  engine?: "auto" | "webgl" | "svg";
  /** told true once the 3D ribbon is on screen and false if it goes (e.g. given up on a phone); with `wraps`, use it to
   * hide the page's own flat pair of copies while the 3D one shows */
  onLive?: (live: boolean) => void;
  anchors: Anchor[];
  /** viewBox width and height the anchors are drawn in */
  width: number;
  height: number;
  tone?: RibbonTone;
  /**
   * 10 Dec 2026 (additive): the ribbon's own two colours, `[start, end]`, instead of `tone`. The first colour sits
   * exactly at the first anchor and the second exactly at the last, whichever way the ribbon runs (3D: along its
   * length; flat: from its first point to its last), so ribbons laid end to end can match colour at every join. Use
   * full brand colours (RIBBON_COLOURS); the middle is blended the engine's way (sky into magenta through violet).
   */
  colors?: readonly [string, string];
  /**
   * With `colors` (10 Dec 2026, additive): the two viewBox heights where the first and second colour sit; the colours
   * then run straight down the box between them (clamped beyond), in 3D and flat alike, instead of along the ribbon.
   */
  colorsY?: readonly [number, number];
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
  /** the same for viewports under 640 px wide (default px x 0.42); always held to 22 to 32 px on phones */
  pxSmall?: number;
  /**
   * Depth (lib/ribbonDepth.ts). Leave it out to follow the global RIBBON_DEPTH switch; false keeps this ribbon flat;
   * an object turns depth on for it with those options (e.g. `{ turn: "none" }` or `{ loopOver: "entry" }`).
   */
  depth?: boolean | DepthOptions;
}

export default function Ribbon({
  anchors,
  width,
  height,
  tone = "sun",
  colors,
  colorsY,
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
  depth,
  engine = "auto",
  onLive,
  wraps,
  twists,
  bank,
  progress,
  drift,
  sheen,
  satin,
  ring,
  ...given
}: RibbonProps) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  // Measure how the SVG is scaled on screen and size the ribbon in viewBox units to match: `px` / `pxSmall` when given,
  // and in every case held to Simone's thickness rule for the screen it is on (see THICKNESS below).
  const [fit, setFit] = useState<{ scale: number; vw: number } | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const sx = r.width / width;
      const sy = r.height / height;
      const scale = preserveAspectRatio.includes("slice") ? Math.max(sx, sy) : preserveAspectRatio === "none" ? (sx + sy) / 2 : Math.min(sx, sy);
      const vw = window.innerWidth;
      setFit((f) => (f && Math.abs(f.scale - scale) < 0.002 && f.vw === vw ? f : { scale, vw }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [width, height, preserveAspectRatio]);

  const [orig] = useState(ribbonOriginal);
  const geo = useMemo(() => {
    if (orig) {
      // dev `?ribbons=orig`: exactly as before 9 Dec, for before/after shots
      if (!px || !fit) return { ...given, tipCap: 1 };
      const w = (fit.vw < 640 ? (pxSmall ?? px * 0.62) : px) / fit.scale;
      const rt = given.wmin != null && given.wmax ? given.wmin / given.wmax : 0.82;
      return { ...given, wmax: w, wmin: w * rt, tip: ((given.tip ?? 220) * w) / (given.wmax ?? 80), tipCap: 1 };
    }
    if (!fit) return given;
    const wmax0 = given.wmax ?? 80;
    const small = fit.vw < 640;
    // the widest part on screen: as asked (px / pxSmall), or as drawn, then held inside the rule for this screen
    const asked = px ? (small ? (pxSmall ?? px * 0.42) : px) : wmax0 * fit.scale;
    const [lo, hi] = thickness(fit.vw);
    const target = Math.min(hi, Math.max(lo, asked));
    if (!px && Math.abs(target - asked) < 0.5) return given;
    const wmax = target / fit.scale;
    const ratio = given.wmin != null && given.wmax ? given.wmin / given.wmax : 0.82;
    return { ...given, wmax, wmin: wmax * ratio, tip: ((given.tip ?? 220) * wmax) / wmax0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orig, px, pxSmall, fit, given.wmin, given.wmax, given.tip, given.loopA, given.loopB, given.capStart, given.capEnd, given.swell?.[0], given.swell?.[1]]);
  const hidden = orig ? !!px && !fit : !fit;
  const shownStyle = hidden ? { ...style, opacity: 0 } : style;
  const animate = draw && !reduce;

  // 3D when the switch (or this ribbon) asks for it and the device can draw it
  const webgl = useRibbon3D(engine);
  const [ready3D, setReady3D] = useState(false);
  const onLiveRef = useRef(onLive);
  onLiveRef.current = onLive;
  useEffect(() => {
    onLiveRef.current?.(ready3D);
  }, [ready3D]);
  const [globalDepth] = useState(ribbonDepthOn);
  if (webgl) {
    // the in-front copy of an SVG wrap (`frontRects`) is not needed in 3D: the one 3D ribbon takes `wraps` instead,
    // and without them it stays whole behind what it was wrapping (never a seam)
    if (frontRects) return null;
    // the flat ghost stands in until the 3D ribbon is drawn. A wrapped ribbon's ghost never shows: drawn flat in one
    // piece above what it wraps it would cross faces, so the page draws its own flat pair underneath instead and hides
    // it when `onLive` says the 3D ribbon is up (see WrappedPhoto in involve/ui.tsx)
    const ghostStyle = ready3D || wraps?.length ? { ...shownStyle, visibility: "hidden" as const } : shownStyle;
    return (
      <>
        <FlatRibbonSvg
          svgRef={svgRef}
          uid={uid}
          anchors={anchors}
          geo={geo}
          width={width}
          height={height}
          tone={tone}
          colors={colors}
          colorsY={colorsY}
          reverse={reverse}
          animate={animate && progress == null}
          progress={progress}
          duration={duration}
          delay={delay}
          glint={false}
          scrub={scrub}
          scrubStart={scrubStart}
          scrubEnd={scrubEnd}
          className={className}
          style={ghostStyle}
          preserveAspectRatio={preserveAspectRatio}
          viewAmount={viewAmount}
        />
        {!hidden && (
          <Ribbon3DLayer
            svgRef={svgRef}
            anchors={anchors}
            geo={geo}
            width={width}
            height={height}
            tone={tone}
            colors={colors}
            colorsY={colorsY}
            reverse={reverse}
            preserveAspectRatio={preserveAspectRatio}
            animate={animate}
            duration={duration}
            delay={delay}
            scrub={scrub}
            scrubStart={scrubStart}
            scrubEnd={scrubEnd}
            viewAmount={viewAmount}
            wraps={wraps}
            twists={twists}
            bank={bank}
            progress={progress}
            drift={drift}
            sheen={sheen}
            satin={satin}
            ring={ring}
            onReady={setReady3D}
          />
        )}
      </>
    );
  }

  // the SVG ribbons: flat, or the older SVG depth look when RIBBON_DEPTH is on
  const withDepth = depth === undefined ? globalDepth : depth !== false;
  if (withDepth) {
    return (
      <RibbonDepthSvg
        svgRef={svgRef}
        uid={uid}
        anchors={anchors}
        geo={geo}
        depth={typeof depth === "object" ? depth : undefined}
        width={width}
        height={height}
        tone={tone}
        reverse={reverse}
        animate={animate}
        duration={duration}
        delay={delay}
        glint={glint}
        scrub={scrub}
        scrubStart={scrubStart}
        scrubEnd={scrubEnd}
        frontRects={frontRects}
        className={className}
        style={shownStyle}
        preserveAspectRatio={preserveAspectRatio}
        viewAmount={viewAmount}
      />
    );
  }
  return (
    <FlatRibbonSvg
      svgRef={svgRef}
      uid={uid}
      anchors={anchors}
      geo={geo}
      width={width}
      height={height}
      tone={tone}
      colors={colors}
      colorsY={colorsY}
      reverse={reverse}
      animate={animate && progress == null}
      progress={progress}
      duration={duration}
      delay={delay}
      glint={glint}
      scrub={scrub}
      scrubStart={scrubStart}
      scrubEnd={scrubEnd}
      frontRects={frontRects}
      className={className}
      style={shownStyle}
      preserveAspectRatio={preserveAspectRatio}
      viewAmount={viewAmount}
    />
  );
}

interface FlatRibbonSvgProps {
  svgRef: RefObject<SVGSVGElement>;
  /** controlled drawing: a number or a [tail, head] range (see RibbonProgress) */
  progress?: RibbonProgress;
  uid: string;
  anchors: Anchor[];
  geo: RibbonOptions;
  width: number;
  height: number;
  tone: RibbonTone;
  colors?: readonly [string, string];
  colorsY?: readonly [number, number];
  reverse: boolean;
  animate: boolean;
  duration: number;
  delay: number;
  glint: boolean;
  scrub: boolean;
  scrubStart: string;
  scrubEnd: string;
  frontRects?: { x: number; y: number; w: number; h: number }[];
  className: string;
  style?: React.CSSProperties;
  preserveAspectRatio: string;
  viewAmount: number;
}

/** The flat ribbon, exactly as before depth was added (RIBBON_DEPTH = false, or depth={false}). */
function FlatRibbonSvg({
  svgRef,
  uid,
  anchors,
  geo,
  width,
  height,
  tone,
  colors,
  colorsY,
  reverse,
  animate,
  progress,
  duration,
  delay,
  glint,
  scrub,
  scrubStart,
  scrubEnd,
  frontRects,
  className,
  style,
  preserveAspectRatio,
  viewAmount,
}: FlatRibbonSvgProps) {
  const maskPathRef = useRef<SVGPathElement>(null);
  const glintRef = useRef<SVGLinearGradientElement>(null);
  const { outline: fullOutline, centre, length, part } = useMemo(
    () => ribbonGeometry(anchors, geo),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(anchors), geo.wmin, geo.wmax, geo.tip, geo.loopA, geo.loopB, geo.capStart, geo.capEnd, geo.tipCap, geo.swell?.[0], geo.swell?.[1]],
  );
  // controlled progress: the drawn part, each moving end tapered (same maths as the 3D ribbon)
  const range = progress == null ? null : progressRange(progress);
  const outline = useMemo(
    () => (range && (range[0] > 0 || range[1] < 1) ? part(range[0], range[1]) : fullOutline),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fullOutline, part, range?.[0], range?.[1]],
  );
  const [c0, c1] = colors ?? RIBBON_GRADIENTS[tone];
  const cm = useMemo(() => (colors ? ribbonMid(colors[0], colors[1]) : RIBBON_MIDS[tone]), [colors?.[0], colors?.[1], tone]); // eslint-disable-line react-hooks/exhaustive-deps
  // The colours run left to right across the box, like the 3D ribbon's run along its length. A ribbon that mostly runs
  // up or down the page (steps in a column on a phone) would stay one colour that way, so its gradient runs from its
  // first point to its last instead.
  const a0 = anchors[0];
  const a1 = anchors[anchors.length - 1];
  const upright = !!a0 && !!a1 && Math.abs(a1.y - a0.y) > 1.5 * Math.abs(a1.x - a0.x);
  // own colours (`colors`): from the first point to the last, so each end has exactly its colour
  const gv = colors && colorsY
    ? { x1: 0, y1: colorsY[0], x2: 0, y2: colorsY[1] }
    : colors && a0 && a1
    ? { x1: a0.x, y1: a0.y, x2: a1.x + (a1.x === a0.x && a1.y === a0.y ? 1 : 0), y2: a1.y }
    : upright
    ? { x1: 0, y1: reverse ? a1.y : a0.y, x2: 0, y2: reverse ? a0.y : a1.y }
    : { x1: reverse ? width : 0, y1: 0, x2: reverse ? 0 : width, y2: 0 };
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
  }, [scrubbing, centre, scrubStart, scrubEnd, glint, width, svgRef]);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none ${className}`}
      style={style}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={preserveAspectRatio}
      data-ribbon="svg"
      data-wmax={Math.round((geo.wmax ?? 80) * 10) / 10}
      data-tip={Math.round(geo.tip ?? 220)}
      data-length={Math.round(length)}
      data-scrub={scrub ? "1" : undefined}
    >
      <defs>
        <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" {...gv}>
          <stop offset="0" stopColor={c0} />
          <stop offset="0.5" stopColor={cm} />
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
        <path d={outline} fill={`url(#g${uid})`} data-outline="" />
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

/**
 * THICKNESS: the widest part of a ribbon on screen, in CSS px, by viewport width (Simone, 24 Nov and 9 Dec 2026:
 * thick, never thin; "make sure mobile friendly"). Phones 22 to 32, tablets 30 to 60, desktops 50 to 92.
 */
export function thickness(vw: number): [number, number] {
  if (vw < 640) return [22, 32];
  if (vw < 1100) return [30, 60];
  return [50, 92];
}
