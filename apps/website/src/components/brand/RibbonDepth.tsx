import { useEffect, useMemo, useRef, type RefObject } from "react";
import { animate, useInView } from "framer-motion";
import { RIBBON_GRADIENTS, type Anchor, type RibbonOptions, type RibbonTone } from "@/lib/ribbon";
import { RIBBON_REVERSE, RIBBON_SHADE, ribbonDepthGeometry, type DepthOptions } from "@/lib/ribbonDepth";
import { gsap, ScrollTrigger } from "@/lib/motion";

/**
 * The brand ribbon with depth (lib/ribbonDepth.ts): the same outline as the flat ribbon, drawn as pieces that turn
 * over and pass in front of each other. Rendered by <Ribbon> when RIBBON_DEPTH is on; takes the same props.
 *
 * Draw-on: each piece has its own mask, a stroke along its own stretch of centre line, and one progress value (0 to 1
 * along the whole ribbon) sets every mask's dash, so the pieces draw on as one ribbon and the leg that passes in front
 * only appears when the drawing reaches it. The one-off draw and the scroll-scrubbed draw both drive that value.
 */
export interface RibbonDepthSvgProps {
  svgRef: RefObject<SVGSVGElement>;
  uid: string;
  anchors: Anchor[];
  geo: RibbonOptions;
  depth?: DepthOptions;
  width: number;
  height: number;
  tone: RibbonTone;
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

const EASE_DRAW: [number, number, number, number] = [0.65, 0, 0.35, 1];

export default function RibbonDepthSvg({
  svgRef,
  uid,
  anchors,
  geo,
  depth,
  width,
  height,
  tone,
  reverse,
  animate: animated,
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
}: RibbonDepthSvgProps) {
  const g = useMemo(
    () => ribbonDepthGeometry(anchors, geo, depth),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(anchors), geo.wmin, geo.wmax, geo.tip, geo.loopA, geo.loopB, geo.capStart, geo.capEnd, JSON.stringify(depth ?? null)],
  );
  const [c0, c1] = RIBBON_GRADIENTS[tone];
  const [b0, b1] = RIBBON_REVERSE[tone];
  const scrubbing = animated && scrub;
  const maskStroke = (geo.wmax ?? 80) * 2.2;
  const blur = (geo.wmax ?? 80) * 0.045;

  const maskRefs = useRef<(SVGPathElement | null)[]>([]);
  const glintRef = useRef<SVGLinearGradientElement>(null);
  const probeRef = useRef<SVGPathElement>(null);
  const inView = useInView(probeRef, { once: true, amount: viewAmount });

  // set how far along the whole ribbon the drawing has reached (0 to 1)
  const progress = useRef(0);
  const lengths = useRef<number[]>([]);
  const setProgress = useMemo(() => {
    return (p: number) => {
      progress.current = p;
      const at = p * g.length;
      g.pieces.forEach((piece, i) => {
        const el = maskRefs.current[i];
        if (!el) return;
        const shown = Math.min(piece.length, Math.max(0, at - piece.from));
        if (shown <= 0) {
          // a zero-length dash with round caps would still paint a dot, so hide the stroke until it starts
          el.style.visibility = "hidden";
          return;
        }
        const len = lengths.current[i] || piece.length;
        el.style.visibility = "visible";
        el.style.strokeDashoffset = `${len * (1 - shown / piece.length)}`;
      });
    };
  }, [g]);

  // prepare the dashes whenever the geometry changes
  useEffect(() => {
    if (!animated) return;
    lengths.current = g.pieces.map((piece, i) => {
      const el = maskRefs.current[i];
      if (!el) return piece.length;
      const len = el.getTotalLength() || piece.length;
      el.style.strokeDasharray = `${len} ${len + 1}`;
      return len;
    });
    setProgress(progress.current);
  }, [animated, g, setProgress]);

  const glinted = useRef(false);
  const runGlint = useMemo(
    () => () => {
      if (glinted.current || !glint || !glintRef.current) return;
      glinted.current = true;
      gsap.fromTo(glintRef.current, { attr: { x1: -width, x2: 0 } }, { attr: { x1: width, x2: width * 2 }, duration: 1.3, ease: "power2.inOut" });
    },
    [glint, width],
  );

  // the one-off draw when the ribbon comes into view
  useEffect(() => {
    if (!animated || scrubbing || !inView) return;
    if (progress.current >= 1) return;
    const controls = animate(progress.current, 1, {
      duration: duration * (1 - progress.current),
      delay,
      ease: EASE_DRAW,
      onUpdate: setProgress,
    });
    const t = window.setTimeout(runGlint, (delay + duration * 0.8) * 1000);
    return () => {
      controls.stop();
      window.clearTimeout(t);
    };
  }, [animated, scrubbing, inView, duration, delay, setProgress, runGlint]);

  // the scroll-scrubbed draw
  useEffect(() => {
    if (!scrubbing || !svgRef.current) return;
    const st = ScrollTrigger.create({
      trigger: svgRef.current,
      start: scrubStart,
      end: scrubEnd,
      scrub: 0.6,
      onUpdate: (self) => {
        setProgress(self.progress);
        if (self.progress > 0.985) runGlint();
      },
    });
    return () => st.kill();
  }, [scrubbing, svgRef, scrubStart, scrubEnd, setProgress, runGlint]);

  const clip = frontRects ? `url(#c${uid})` : undefined;
  return (
    <svg
      ref={svgRef}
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
        <linearGradient id={`b${uid}`} gradientUnits="userSpaceOnUse" x1={reverse ? width : 0} y1="0" x2={reverse ? 0 : width} y2="0">
          <stop offset="0" stopColor={b0} />
          <stop offset="1" stopColor={b1} />
        </linearGradient>
        {animated &&
          g.pieces.map((piece, i) => (
            <mask key={i} id={`m${uid}_${i}`} maskUnits="userSpaceOnUse" x={-width} y={-height} width={width * 3} height={height * 3}>
              <path
                ref={(el) => (maskRefs.current[i] = el)}
                d={piece.centre}
                fill="none"
                stroke="#fff"
                strokeWidth={maskStroke}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ visibility: "hidden" }}
              />
            </mask>
          ))}
        {g.shadows.map((s, i) => (
          <clipPath key={i} id={`o${uid}_${i}`}>
            <path d={g.pieces[s.on]?.d} />
          </clipPath>
        ))}
        {g.shadows.length > 0 && (
          <filter id={`f${uid}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        )}
        {frontRects && (
          <clipPath id={`c${uid}`}>
            {frontRects.map((r, i) => (
              <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </clipPath>
        )}
        {glint && animated && (
          // a narrow white band (8% of the width) that slides across once, after the draw
          <linearGradient ref={glintRef} id={`s${uid}`} gradientUnits="userSpaceOnUse" x1={-width} x2={0} y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.46" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="0.54" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        )}
      </defs>
      {/* an invisible copy of the centre line: what the in-view check watches */}
      <path ref={probeRef} d={g.centre} fill="none" stroke="none" />
      <g clipPath={clip}>
        {g.pieces.map((piece, i) => (
          <g key={i} mask={animated ? `url(#m${uid}_${i})` : undefined}>
            {g.shadows.map((s, j) =>
              s.by === i ? (
                <g key={j} clipPath={`url(#o${uid}_${j})`}>
                  <path d={s.d} fill={RIBBON_SHADE[tone]} opacity={0.5} filter={`url(#f${uid})`} />
                </g>
              ) : null,
            )}
            <path d={piece.d} fill={`url(#${piece.face === 1 ? "g" : "b"}${uid})`} />
            {glint && animated && <path d={piece.d} fill={`url(#s${uid})`} />}
          </g>
        ))}
      </g>
    </svg>
  );
}
