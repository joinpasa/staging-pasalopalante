/**
 * Brand ribbon geometry, ported from the post builders (D:/PKF/social/gratitude-film/build.py `ribbon_d`,
 * D:/PKF/intro-kit/build.py). The team's rules for every ribbon we draw:
 *  - thick: about 40-72 px at 1080 wide, 50-92 px at 1920 (never thin swooshes);
 *  - nearly even width with ONE gentle swell over the whole length, long tapered tips at both ends
 *    (several pinches read as "wobbly");
 *  - the centre line has a start, at most one loop and an end; loops are smooth cycloids;
 *  - gold into orange, or sky into magenta, at full strength (no tints, no see-through);
 *  - behind people and never over faces or words.
 *
 * Coordinates are in the SVG's own viewBox units.
 */
export type Pt = [number, number];
export type Anchor = { kind: "pt"; x: number; y: number } | { kind: "loop"; x: number; y: number };

export const pt = (x: number, y: number): Anchor => ({ kind: "pt", x, y });
export const loop = (x: number, y: number): Anchor => ({ kind: "loop", x, y });

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

/** Smooth join with level tangents at both ends, so successive anchors never kink. */
function join(p1: Pt, p2: Pt, n = 56): Pt[] {
  const k = (p2[0] - p1[0]) * 0.45;
  return cubic(p1, [p1[0] + k, p1[1]], [p2[0] - k, p2[1]], p2, n);
}

/** One cycloid loop centred on (cx, cy): a is the forward drift, b the loop radius. */
function cycloid(cx: number, cy: number, a: number, b: number, n = 96): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = -Math.PI + (2 * Math.PI * i) / n;
    out.push([cx + a * t - b * Math.sin(t), cy - b * Math.cos(t)]);
  }
  return out;
}

export interface RibbonOptions {
  /** narrowest and widest body width (one gentle swell between them) */
  wmin?: number;
  wmax?: number;
  /** length of each tapered tip */
  tip?: number;
  /** loop drift and radius */
  loopA?: number;
  loopB?: number;
  /** keep the full width at the start or end instead of a tapered tip (for a ribbon that runs off a section edge
   * and carries on in the next section) */
  capStart?: boolean;
  capEnd?: boolean;
}

export interface RibbonGeometry {
  /** filled outline of the ribbon */
  outline: string;
  /** the centre line, for draw-on masks and motion paths */
  centre: string;
  /** centre line length, in viewBox units */
  length: number;
}

export function centreline(anchors: Anchor[], loopA = 34, loopB = 110): Pt[] {
  if (anchors.length === 0) return [];
  const first = anchors[0];
  let pts: Pt[] = [[first.x, first.y]];
  for (const a of anchors.slice(1)) {
    const last = pts[pts.length - 1];
    if (a.kind === "pt") {
      pts = pts.concat(join(last, [a.x, a.y]).slice(1));
    } else {
      const lp = cycloid(a.x, a.y, loopA, loopB);
      pts = pts.concat(join(last, lp[0]).slice(1), lp.slice(1));
    }
  }
  return pts;
}

/**
 * Keep every loop open. A loop whose radius is small next to the ribbon's width fills in and reads as a blob
 * (the hero "Q" Simone flagged on 3 Dec 2026). So the radius is at least 2.6 x the widest width and the forward drift
 * stays between 0.24 and 0.34 x the radius, which leaves a clear, round hole at any width (tested in
 * D:/PKF/redesign-shots/ribbon-lab/lab2.svg).
 */
export function openLoop(wmax: number, loopA = 34, loopB = 110): { loopA: number; loopB: number } {
  const b = Math.max(loopB, wmax * 2.6);
  const a = Math.min(Math.max(loopA, b * 0.24), b * 0.34);
  return { loopA: a, loopB: b };
}

export function ribbonGeometry(anchors: Anchor[], opts: RibbonOptions = {}): RibbonGeometry {
  const { wmin = 66, wmax = 80, tip = 220, capStart = false, capEnd = false } = opts;
  const { loopA, loopB } = openLoop(wmax, opts.loopA, opts.loopB);
  const pts = centreline(anchors, loopA, loopB);
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = acc[acc.length - 1] || 1;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const ln = Math.hypot(dx, dy) || 1;
    const nx = -dy / ln;
    const ny = dx / ln;
    // one swell over the whole ribbon (sin^2), then long tapered tips
    const w = wmin + (wmax - wmin) * Math.sin((Math.PI * acc[i]) / total) ** 2;
    const fromStart = capStart ? 1 : acc[i] / tip;
    const fromEnd = capEnd ? 1 : (total - acc[i]) / tip;
    // A sine ease so the tip meets the full width without a kink, with a floor near zero so an uncapped end closes
    // to a point (the old floor of 0.06 left a blunt ~12 px cut on a 70 px ribbon). Same fullness as t^0.6 near the tip.
    const t = Math.min(1, fromStart, fromEnd);
    const taper = Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75;
    const hw = (w / 2) * taper;
    left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
    right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
  }
  const f = (n: number) => n.toFixed(1);
  const outline =
    "M " + left.concat(right.reverse()).map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ") + " Z";
  const centre = "M " + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ");
  return { outline, centre, length: total };
}

/** The two brand ribbon gradients (full strength, never tinted). */
export const RIBBON_GRADIENTS = {
  sun: ["#fdb813", "#f37023"],
  sky: ["#00a3e0", "#d81b60"],
  /** orange running into magenta, used on the boss's reference sheet */
  ember: ["#f37023", "#d81b60"],
} as const;
export type RibbonTone = keyof typeof RIBBON_GRADIENTS;
