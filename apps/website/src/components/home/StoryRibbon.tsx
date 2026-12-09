import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { centreline, loop, openLoop, pt, ribbonDepthOn, RIBBON_GRADIENTS, type Anchor, type LoopMark, type Pt, type RibbonTone } from "@/lib/ribbon";
import { RIBBON_REVERSE, RIBBON_SHADE, ribbonDepthGeometry } from "@/lib/ribbonDepth";

/*
 * The ribbon that threads the homepage story (Simone, 9 Dec 2026: "maybe use a ribbon, we want ribbons"). One long
 * brand ribbon laid out in the box it fills, of which a stretch is shown at a time: `set(from, to)` (or the `progress`
 * prop) picks the stretch as fractions of the whole length, so a scroll timeline can draw it in, carry it along and
 * pull it out again. Both ends of the stretch are always long tapered tips, so the ribbon never shows a cut end, even
 * when the scroll stops half way.
 *
 * It follows the site's ribbon rules (lib/ribbon.ts): thick (`px` on a computer, `pxSmall` on a phone), nearly even
 * width with one gentle swell, a centre line with a start, at most one open loop and an end, full brand colours, and
 * the same depth switch as every other ribbon (RIBBON_DEPTH: a loop shows its inside and the leg that leaves passes in
 * front; lib/ribbonDepth.ts). The path is laid out in the box's own pixels, so its thickness is exact at any size.
 *
 * Keys: `setKeys(u0, u1)` places the stretch by the anchors instead, so a timeline can say "from the second anchor to
 * half way round the loop" at any screen size. Key 0 is the first anchor, each point anchor adds one, and a loop adds
 * two (where it starts and where it ends); u = 2.5 is half way from key 2 to key 3, along the ribbon.
 *
 * Swappable: the story only talks to it through `set`/`setKeys`/`progress`, so a 3D ribbon with the same idea can
 * replace it.
 */

/** A point of the centre line as fractions of the box (may lie outside 0..1 to start or end off screen). */
export type StoryAnchor = { x: number; y: number; loop?: boolean };

export interface StoryRibbonProps {
  /** left to right, as the brand ribbon's centre line requires; at most one `loop` */
  anchors: StoryAnchor[];
  /** widest width in CSS pixels on a computer, and under 640 px wide (a number, or worked out from the box size) */
  px: Size;
  pxSmall?: Size;
  /** loop radius in CSS pixels (kept at least 2.6 x the width so the loop stays open) */
  loopR?: Size;
  loopRSmall?: Size;
  tone?: RibbonTone;
  reverse?: boolean;
  /** leave out to follow the site-wide depth switch */
  depth?: boolean;
  /** what is shown: a number draws from the start to that point; a pair shows that stretch (fractions of the length) */
  progress?: number | [number, number];
  className?: string;
}

type Size = number | ((w: number, h: number) => number);

export interface StoryRibbonHandle {
  /** show the stretch between these fractions of the whole length */
  set: (from: number, to: number) => void;
  /** show the stretch between these key positions (see above) */
  setKeys: (u0: number, u1: number) => void;
}

type Geo = {
  w: number;
  h: number;
  pts: Pt[];
  nrm: Pt[];
  acc: number[];
  hw: number[];
  total: number;
  tip: number;
  wmax: number;
  /** arc length at each key: every point anchor, and a loop's start and end */
  keys: number[];
  depth: ReturnType<typeof ribbonDepthGeometry> | null;
};

const f1 = (n: number) => n.toFixed(1);

function build(anchors: StoryAnchor[], w: number, h: number, wmax: number, loopR: number, withDepth: boolean): Geo | null {
  if (w < 2 || h < 2 || anchors.length < 2) return null;
  const lib: Anchor[] = anchors.map((a) => (a.loop ? loop(a.x * w, a.y * h) : pt(a.x * w, a.y * h)));
  const wmin = wmax * 0.84;
  const tip = wmax * 3.4;
  const { loopA, loopB } = openLoop(wmax, loopR * 0.27, loopR);
  const marks: LoopMark[] = [];
  const pts = centreline(lib, loopA, loopB, marks);
  const n = pts.length;
  const acc = [0];
  for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = acc[n - 1] || 1;
  const nrm: Pt[] = [];
  const hw: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(n - 1, i + 1)];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const ln = Math.hypot(dx, dy) || 1;
    nrm.push([-dy / ln, dx / ln]);
    // the brand ribbon's one gentle swell over the whole length, with its own tips at the very ends
    const wd = wmin + (wmax - wmin) * Math.sin((Math.PI * acc[i]) / total) ** 2;
    const t = Math.min(1, acc[i] / tip, (total - acc[i]) / tip);
    hw.push((wd / 2) * Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75);
  }
  // the keys: walk the anchors along the samples (a point anchor is a sample; a loop spans its marked samples)
  const keys: number[] = [0];
  let from = 0;
  let m = 0;
  lib.slice(1).forEach((a) => {
    if (a.kind === "loop" && marks[m]) {
      keys.push(acc[marks[m].start], acc[marks[m].start + marks[m].n]);
      from = marks[m].start + marks[m].n;
      m++;
      return;
    }
    let best = from;
    for (let i = from; i < n; i++) {
      if (Math.hypot(pts[i][0] - a.x, pts[i][1] - a.y) < Math.hypot(pts[best][0] - a.x, pts[best][1] - a.y)) best = i;
    }
    keys.push(acc[best]);
    from = best;
  });
  const depth = withDepth ? ribbonDepthGeometry(lib, { wmin, wmax, tip, loopA, loopB }) : null;
  return { w, h, pts, nrm, acc, hw, total, tip, wmax, keys, depth };
}

/** Index of the last sample at or before arc length s. */
function indexAt(acc: number[], s: number) {
  let lo = 0;
  let hi = acc.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (acc[mid] <= s) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * The outline of the ribbon between arc lengths sa and sb, narrowing to a point towards tf and tt (the shown stretch's
 * ends). `k` widens it a touch, for a clip that must sit just outside the ribbon's own edges.
 */
function band(g: Geo, sa: number, sb: number, tf: number, tt: number, k = 1): string {
  if (sb - sa < 0.5) return "";
  const { pts, nrm, acc, hw, tip } = g;
  const L: string[] = [];
  const R: string[] = [];
  const add = (x: number, y: number, nx: number, ny: number, half: number, s: number) => {
    const t = Math.max(0, Math.min(1, (s - tf) / tip, (tt - s) / tip));
    const h = half * k * Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75;
    L.push(`${f1(x + nx * h)} ${f1(y + ny * h)}`);
    R.push(`${f1(x - nx * h)} ${f1(y - ny * h)}`);
  };
  const at = (s: number) => {
    const i = Math.min(pts.length - 2, indexAt(acc, s));
    const v = Math.min(1, Math.max(0, (s - acc[i]) / (acc[i + 1] - acc[i] || 1)));
    let nx = nrm[i][0] + (nrm[i + 1][0] - nrm[i][0]) * v;
    let ny = nrm[i][1] + (nrm[i + 1][1] - nrm[i][1]) * v;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    add(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * v, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * v, nx, ny, hw[i] + (hw[i + 1] - hw[i]) * v, s);
  };
  at(sa);
  for (let i = indexAt(acc, sa) + 1; i < pts.length && acc[i] < sb; i++) add(pts[i][0], pts[i][1], nrm[i][0], nrm[i][1], hw[i], acc[i]);
  at(sb);
  return `M ${L.join(" L ")} L ${R.reverse().join(" L ")} Z`;
}

const StoryRibbon = forwardRef<StoryRibbonHandle, StoryRibbonProps>(function StoryRibbon(
  { anchors, px, pxSmall, loopR = 300, loopRSmall, tone = "sun", reverse = false, depth, progress, className = "" },
  ref,
) {
  const uid = useId().replace(/:/g, "");
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [globalDepth] = useState(ribbonDepthOn);
  const withDepth = depth ?? globalDepth;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const small = !!size && size.w < 640;
  const val = (v: Size | undefined, fallback: number) => (v === undefined ? fallback : typeof v === "function" ? (size ? v(size.w, size.h) : fallback) : v);
  const big = val(px, 60);
  const wmax = Math.round(small ? val(pxSmall, big * 0.4) : big);
  const bigR = val(loopR, 300);
  const radius = Math.round(small ? val(loopRSmall, bigR * 0.4) : bigR);
  const key = JSON.stringify(anchors);
  const g = useMemo(
    () => (size ? build(anchors, size.w, size.h, wmax, radius, withDepth) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, size?.w, size?.h, wmax, radius, withDepth],
  );

  const flatRef = useRef<SVGPathElement>(null);
  const clipRefs = useRef<(SVGPathElement | null)[]>([]);
  const last = useRef<[number, number]>([0, 0]);

  const draw = useCallback(
    (from: number, to: number) => {
      last.current = [from, to];
      if (!g) return;
      const s0 = Math.max(0, Math.min(1, from)) * g.total;
      const s1 = Math.max(0, Math.min(1, to)) * g.total;
      if (!g.depth) {
        flatRef.current?.setAttribute("d", band(g, s0, s1, s0, s1));
        return;
      }
      g.depth.pieces.forEach((piece, i) => {
        const el = clipRefs.current[i];
        if (!el) return;
        const a = Math.max(s0, piece.from);
        const b = Math.min(s1, piece.from + piece.length);
        // the clip is a hair wider than the ribbon, so in the body the piece keeps its own edges and only the tips are cut
        el.setAttribute("d", b > a ? band(g, a, b, s0, s1, 1.05) : "");
      });
    },
    [g],
  );

  const keyed = useRef<[number, number] | null>(null);
  const toArc = useCallback(
    (u: number) => {
      if (!g) return 0;
      const k = g.keys;
      const c = Math.max(0, Math.min(k.length - 1, u));
      const i = Math.min(k.length - 2, Math.floor(c));
      return (k[i] + (k[i + 1] - k[i]) * (c - i)) / g.total;
    },
    [g],
  );
  const drawKeys = useCallback(
    (u0: number, u1: number) => {
      keyed.current = [u0, u1];
      draw(toArc(u0), toArc(u1));
    },
    [draw, toArc],
  );

  useImperativeHandle(ref, () => ({ set: (a, b) => ((keyed.current = null), draw(a, b)), setKeys: drawKeys }), [draw, drawKeys]);

  // redraw the current stretch when the layout changes, and follow the prop when it is used
  useEffect(() => {
    if (progress !== undefined) return;
    if (keyed.current) drawKeys(keyed.current[0], keyed.current[1]);
    else draw(last.current[0], last.current[1]);
  }, [draw, drawKeys, progress]);
  const p0 = Array.isArray(progress) ? progress[0] : 0;
  const p1 = Array.isArray(progress) ? progress[1] : progress;
  useEffect(() => {
    if (p1 !== undefined) draw(p0, p1);
  }, [draw, p0, p1]);

  const [c0, c1] = RIBBON_GRADIENTS[tone];
  const [b0, b1] = RIBBON_REVERSE[tone];
  const w = g?.w ?? 1;
  const h = g?.h ?? 1;
  const blur = (g?.wmax ?? 60) * 0.045;

  return (
    <div ref={boxRef} className={`pointer-events-none ${className}`} aria-hidden="true">
      {g && (
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" focusable="false">
          <defs>
            <linearGradient id={`g${uid}`} gradientUnits="userSpaceOnUse" x1={reverse ? w : 0} y1="0" x2={reverse ? 0 : w} y2="0">
              <stop offset="0" stopColor={c0} />
              <stop offset="1" stopColor={c1} />
            </linearGradient>
            {g.depth && (
              <>
                <linearGradient id={`b${uid}`} gradientUnits="userSpaceOnUse" x1={reverse ? w : 0} y1="0" x2={reverse ? 0 : w} y2="0">
                  <stop offset="0" stopColor={b0} />
                  <stop offset="1" stopColor={b1} />
                </linearGradient>
                {g.depth.pieces.map((_, i) => (
                  <clipPath key={i} id={`c${uid}_${i}`}>
                    <path ref={(el) => (clipRefs.current[i] = el)} d="" />
                  </clipPath>
                ))}
                {g.depth.shadows.map((s, i) => (
                  <clipPath key={i} id={`o${uid}_${i}`}>
                    <path d={g.depth!.pieces[s.on]?.d} />
                  </clipPath>
                ))}
                {g.depth.shadows.length > 0 && (
                  <filter id={`f${uid}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
                    <feGaussianBlur stdDeviation={blur} />
                  </filter>
                )}
              </>
            )}
          </defs>
          {g.depth ? (
            g.depth.pieces.map((piece, i) => (
              <g key={i} clipPath={`url(#c${uid}_${i})`}>
                {g.depth!.shadows.map((s, j) =>
                  s.by === i ? (
                    <g key={j} clipPath={`url(#o${uid}_${j})`}>
                      <path d={s.d} fill={RIBBON_SHADE[tone]} opacity={0.5} filter={`url(#f${uid})`} />
                    </g>
                  ) : null,
                )}
                <path d={piece.d} fill={`url(#${piece.face === 1 ? "g" : "b"}${uid})`} />
              </g>
            ))
          ) : (
            <path ref={flatRef} d="" fill={`url(#g${uid})`} />
          )}
        </svg>
      )}
    </div>
  );
});

export default StoryRibbon;
