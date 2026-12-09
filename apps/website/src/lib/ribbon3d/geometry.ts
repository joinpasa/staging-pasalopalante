import { centreline, openLoop, type Anchor, type LoopMark, type RibbonOptions } from "@/lib/ribbon";

/**
 * A real 3D ribbon (9 Dec 2026, Simone: "make it look like actual ribbons ... 3D ribbon elements that wrap around
 * stuff"). This file is pure maths, no three.js: it lifts the same 2D design the SVG ribbon uses (anchors, one loop at
 * most, sin^2 swell, long tapered tips, `openLoop`) into a thin flat strip in space.
 *
 * - Seen straight on, the strip's outline is the flat ribbon's outline, so every thickness rule still holds. The camera
 *   is orthographic, so depth never changes the layout.
 * - Depth (z) is free, and it does the 3D work: a loop's exit leg passes in front of its entry leg, and a ribbon passes
 *   behind or in front of photos, cut-out people and the globe. It always changes sides where nothing is in the way,
 *   so there is never a seam.
 * - The strip banks gently into its bends (the light runs along it like fabric), and it turns over in short twists so
 *   both faces show. A twist dives in depth as it turns, the way a real ribbon folds, so it never pinches thin.
 */

export type Side = "behind" | "front";
export type Rect = { x: number; y: number; w: number; h: number };

/** Something the ribbon wraps round, in viewBox units. */
export type WrapShape =
  | { kind: "rect"; rect: Rect }
  | { kind: "sphere"; cx: number; cy: number; r: number }
  /** a cut-out (a person on a transparent background): alpha(x, y) in viewBox units, 0 to 1 */
  | { kind: "mask"; rect: Rect; alpha: (x: number, y: number) => number };

export interface WrapSpec {
  shape: WrapShape;
  /**
   * Which side each pass over the shape takes, in the order the ribbon meets them: one value for all passes, or a list
   * (the last value repeats). Default: alternate, starting behind ("behind", "front", "behind", ...).
   */
  over?: Side | Side[];
  /** a pass whose middle falls inside one of these rectangles goes in front; every other pass goes behind */
  front?: Rect[];
}

export interface Ribbon3DShape {
  /**
   * Where the ribbon turns over so both faces show.
   * - "auto" (default): out of sight, where a real ribbon would hide it: under its own loop's crossing, or behind
   *   what it wraps. A turn in plain view always pinches or bites the outline, which the brand rules forbid, so auto
   *   never puts one there.
   * - "none": the front face all the way.
   * - positions along the ribbon (0 to 1): a visible twist there (it necks like a real ribbon; use with care).
   */
  twists?: "auto" | "none" | number[];
  /** a visible twist's length in ribbon widths (default 3); hidden ones are as quick as their hiding place needs */
  twistLength?: number;
  /**
   * The ribbon can stop part-way through drawing (controlled `progress`, or drawn by scroll). Its loop's crossing then
   * can't hide a turn: while the head waits between the two legs, the entry leg's turn would show as a notch. So
   * "auto" only turns over behind something it wraps (always out of sight), and a loop keeps one face. A timed draw-on
   * passes the crossing in a moment, so it keeps the hidden turn.
   */
  drawOn?: boolean;
  /** largest bank into a bend, radians (default 0.5) */
  bank?: number;
  /** what the ribbon wraps round */
  wraps?: WrapSpec[];
}

export interface StripData {
  /** samples along the ribbon */
  n: number;
  /** per sample: centre (x, y up, z), half-width vector, unit tangent, unit surface normal (front face) */
  centre: Float32Array;
  half: Float32Array;
  tangent: Float32Array;
  normal: Float32Array;
  /** per sample: arc length (viewBox units) and 0..1 colour position along the ribbon */
  arc: Float32Array;
  grad: Float32Array;
  /** total length */
  length: number;
  /** tip length actually used (for the draw-on head) */
  tip: number;
  /** extent of the drawn ribbon, viewBox units (y down) */
  bounds: { x0: number; y0: number; x1: number; y1: number };
  /** the passes found over each wrap, for debugging: [wrap index, start arc, end arc, side] */
  passes: [number, number, number, Side][];
}

type V3 = [number, number, number];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const smooth01 = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Gaussian blur of a per-sample signal, sigma in samples. */
function blur(v: Float64Array, sigma: number): Float64Array {
  if (sigma < 0.5) return v;
  const r = Math.ceil(sigma * 3);
  const k: number[] = [];
  for (let i = -r; i <= r; i++) k.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const out = new Float64Array(v.length);
  for (let i = 0; i < v.length; i++) {
    let s = 0;
    let w = 0;
    for (let j = -r; j <= r; j++) {
      const q = i + j;
      if (q < 0 || q >= v.length) continue;
      s += v[q] * k[j + r];
      w += k[j + r];
    }
    out[i] = s / w;
  }
  return out;
}

export function ribbonStrip(
  anchors: Anchor[],
  opts: RibbonOptions & { reverse?: boolean } = {},
  shape: Ribbon3DShape = {},
): StripData | null {
  const { wmin = 66, wmax = 80, capStart = false, capEnd = false, reverse = false } = opts;
  const { twists = "auto", bank = 0.5, wraps = [] } = shape;
  const { loopA, loopB } = openLoop(wmax, opts.loopA, opts.loopB);
  const marks: LoopMark[] = [];
  const raw = centreline(anchors, loopA, loopB, marks);
  if (raw.length < 3) return null;

  // ---- resample evenly by arc length ----
  const rawAcc = [0];
  for (let i = 1; i < raw.length; i++) rawAcc.push(rawAcc[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const total = rawAcc[rawAcc.length - 1];
  if (total < 1) return null;
  const step = Math.max(1, Math.min(wmax / 18, total / 300));
  const n = Math.max(40, Math.min(2400, Math.round(total / step) + 1));
  const px = new Float64Array(n);
  const py = new Float64Array(n);
  const arc = new Float64Array(n);
  {
    let j = 0;
    for (let i = 0; i < n; i++) {
      const s = (total * i) / (n - 1);
      while (j < raw.length - 2 && rawAcc[j + 1] < s) j++;
      const seg = rawAcc[j + 1] - rawAcc[j] || 1;
      const u = Math.min(1, Math.max(0, (s - rawAcc[j]) / seg));
      px[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * u;
      py[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * u;
      arc[i] = s;
    }
  }
  const at = (s: number) => Math.max(0, Math.min(n - 1, Math.round((s / total) * (n - 1))));
  // loop ranges in arc length, and the cycloid angle -> arc length map for each loop
  const loops = marks.map((m) => {
    const arcOfT = (t: number) => {
      const k = m.start + ((t + Math.PI) / (2 * Math.PI)) * m.n;
      const i0 = Math.max(0, Math.min(raw.length - 2, Math.floor(k)));
      return rawAcc[i0] + (rawAcc[i0 + 1] - rawAcc[i0]) * (k - i0);
    };
    return { s0: arcOfT(-Math.PI), s1: arcOfT(Math.PI), arcOfT, a: m.a, b: m.b };
  });

  // ---- 2D frame (y down, as designed) and curvature ----
  const tx = new Float64Array(n);
  const ty = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const dx = px[b] - px[a];
    const dy = py[b] - py[a];
    const l = Math.hypot(dx, dy) || 1;
    tx[i] = dx / l;
    ty[i] = dy / l;
  }
  const curv = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    // signed turn per unit length, positive = bending towards the left edge (y down: left normal is (ty, -tx))
    const c = tx[i - 1] * ty[i + 1] - ty[i - 1] * tx[i + 1];
    curv[i] = c / (2 * step);
  }
  const curvS = blur(curv, (wmax * 0.9) / step);

  // ---- widths: the flat ribbon's swell and tips; tips never take more than 30% of the length each (no lens) ----
  const tip = Math.min(opts.tip ?? 220, total * (opts.tipCap ?? 0.3));
  const hw = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const w = wmin + (wmax - wmin) * Math.sin((Math.PI * arc[i]) / total) ** 2;
    const fromStart = capStart ? 1 : arc[i] / tip;
    const fromEnd = capEnd ? 1 : (total - arc[i]) / tip;
    const t = Math.min(1, fromStart, fromEnd);
    hw[i] = (w / 2) * Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75;
  }

  // ---- passes over the wraps ----
  const inside = (sh: WrapShape, x: number, y: number) => {
    if (sh.kind === "rect") return x >= sh.rect.x && x <= sh.rect.x + sh.rect.w && y >= sh.rect.y && y <= sh.rect.y + sh.rect.h;
    if (sh.kind === "sphere") return Math.hypot(x - sh.cx, y - sh.cy) <= sh.r;
    const r = sh.rect;
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return false;
    return sh.alpha(x, y) > 0.35;
  };
  type Pass = { wrap: number; i0: number; i1: number; side: Side; z: number };
  const passes: Pass[] = [];
  const margin = wmax * 0.18;
  wraps.forEach((wrap, wi) => {
    const hit = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const nx = ty[i];
      const ny = -tx[i];
      const h = hw[i] + margin;
      for (const k of [-1, -0.5, 0, 0.5, 1]) {
        if (inside(wrap.shape, px[i] + nx * h * k, py[i] + ny * h * k)) {
          hit[i] = 1;
          break;
        }
      }
    }
    // runs of hits, merged across short gaps (a gap too short to change sides in)
    const runs: [number, number][] = [];
    const gapMin = Math.round((wmax * 1.6) / step);
    for (let i = 0; i < n; i++) {
      if (!hit[i]) continue;
      let j = i;
      while (j + 1 < n && hit[j + 1]) j++;
      const last = runs[runs.length - 1];
      if (last && i - last[1] < gapMin) last[1] = j;
      else runs.push([i, j]);
      i = j;
    }
    runs.forEach(([i0, i1], k) => {
      let side: Side;
      if (wrap.front) {
        const m = (i0 + i1) >> 1;
        side = wrap.front.some((r) => px[m] >= r.x && px[m] <= r.x + r.w && py[m] >= r.y && py[m] <= r.y + r.h) ? "front" : "behind";
      } else if (Array.isArray(wrap.over)) side = wrap.over[Math.min(k, wrap.over.length - 1)] ?? "behind";
      else if (wrap.over) side = wrap.over;
      else side = k % 2 === 0 ? "behind" : "front";
      const base = wrap.shape.kind === "sphere" ? wrap.shape.r : 0;
      const z = (side === "front" ? 1 : -1) * (base + wmax * 1.3);
      passes.push({ wrap: wi, i0, i1, side, z });
    });
  });
  passes.sort((a, b) => a.i0 - b.i0);

  // ---- twists: where the ribbon turns over ----
  type Twist = { s: number; half: number; dir: 1 | -1 };
  const tw: Twist[] = [];
  if (Array.isArray(twists)) {
    const half = ((shape.twistLength ?? 3) * wmax) / 2;
    for (const f of twists) tw.push({ s: f * total, half, dir: 1 });
  } else if (twists === "auto") {
    const half = ((shape.twistLength ?? 1.2) * wmax) / 2;
    if (loops.length > 0 && !shape.drawOn) {
      // under the crossing: the entry leg passes beneath the exit leg at the cycloid angle -tc, where
      // sin(tc) / tc = a / b; it turns over there, out of sight, and the loop and the tail show the other face
      const L = loops[0];
      let lo = 0.1;
      let hi = Math.PI;
      for (let k = 0; k < 40; k++) {
        const m = (lo + hi) / 2;
        if (Math.sin(m) / m > L.a / L.b) lo = m;
        else hi = m;
      }
      // the crossing hides only about half a width of the whole strip (the other leg crosses it at an angle), so this
      // turn is quick: it is never seen
      tw.push({ s: L.arcOfT(-(lo + hi) / 2), half: Math.min(half, wmax * 0.22), dir: 1 });
    }
    if (tw.length === 0) {
      // behind the longest pass that goes behind something, if it is long enough to hide the whole turn
      let best: Pass | null = null;
      for (const p of passes) {
        if (p.side !== "behind") continue;
        if (arc[p.i1] - arc[p.i0] < half * 2 + wmax * 1.2) continue;
        if (!best || arc[p.i1] - arc[p.i0] > arc[best.i1] - arc[best.i0]) best = p;
      }
      if (best) tw.push({ s: (arc[best.i0] + arc[best.i1]) / 2, half, dir: 1 });
    }
  }
  const hiddenTwists = !Array.isArray(twists);

  // ---- roll (bank + twists) and depth ----
  const roll = new Float64Array(n);
  const bankA = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    // bank into the bend: a ribbon leans its inner edge away, so the light slides along it
    bankA[i] = Math.max(-bank, Math.min(bank, -curvS[i] * wmax * 1.6));
    let r = bankA[i];
    for (const t of tw) r += t.dir * Math.PI * smooth01((arc[i] - (t.s - t.half)) / (2 * t.half));
    roll[i] = r;
  }
  // depth: wraps (sides change halfway through the gaps), the loop's exit leg in front, and each twist's dive
  const z = new Float64Array(n);
  if (passes.length > 0) {
    for (let i = 0; i < n; i++) {
      let prev: Pass | null = null;
      let next: Pass | null = null;
      let inP: Pass | null = null;
      for (const p of passes) {
        if (i >= p.i0 && i <= p.i1) inP = p;
        if (p.i1 < i && (!prev || p.i1 > prev.i1)) prev = p;
        if (p.i0 > i && (!next || p.i0 < next.i0)) next = p;
      }
      if (inP) z[i] = inP.z;
      else if (prev && next) z[i] = prev.z + (next.z - prev.z) * smooth01((i - prev.i1) / (next.i0 - prev.i1));
      else z[i] = (prev ?? next)!.z;
    }
  }
  for (const L of loops) {
    const D = wmax * 0.75;
    for (let i = 0; i < n; i++) {
      const u = (arc[i] - L.s0) / (L.s1 - L.s0);
      z[i] += D * (2 * smooth01(u) - 1);
    }
  }
  // ---- 3D frame (y up) and the strip ----
  const centre = new Float32Array(n * 3);
  const half = new Float32Array(n * 3);
  const tangent = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const grad = new Float32Array(n);
  const flipGrad = (px[n - 1] < px[0]) !== reverse;
  let bx0 = Infinity;
  let by0 = Infinity;
  let bx1 = -Infinity;
  let by1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const T = norm([px[b] - px[a], -(py[b] - py[a]), z[b] - z[a]]);
    // in-plane left normal (y up): rotate the 2D tangent a quarter turn anticlockwise
    const t2 = norm([T[0], T[1], 0]);
    const nI: V3 = [-t2[1], t2[0], 0];
    const bI = cross(T, nI);
    const c = Math.cos(roll[i]);
    const s = Math.sin(roll[i]);
    const W: V3 = [c * nI[0] + s * bI[0], c * nI[1] + s * bI[1], c * nI[2] + s * bI[2]];
    const N = norm(cross(T, W));
    // keep the outline as designed where the ribbon only banks: widen by 1 / cos(bank). A visible twist necks a little
    // less than a bare strip would (never under 40% of the width); a hidden one is left as it is.
    const twistComp = hiddenTwists ? 1 : 1 / Math.max(0.4, Math.abs(Math.cos(roll[i] - bankA[i])));
    const comp = Math.max(1 / Math.max(0.6, Math.cos(bankA[i])), twistComp);
    const h = hw[i] * comp;
    centre.set([px[i], -py[i], z[i]], i * 3);
    half.set([W[0] * h, W[1] * h, W[2] * h], i * 3);
    tangent.set(T, i * 3);
    normal.set(N, i * 3);
    const g = arc[i] / total;
    grad[i] = flipGrad ? 1 - g : g;
    const ex = Math.abs(W[0] * h);
    const ey = Math.abs(W[1] * h);
    bx0 = Math.min(bx0, px[i] - ex);
    bx1 = Math.max(bx1, px[i] + ex);
    by0 = Math.min(by0, py[i] - ey);
    by1 = Math.max(by1, py[i] + ey);
  }
  return {
    n,
    centre,
    half,
    tangent,
    normal,
    arc: Float32Array.from(arc),
    grad,
    length: total,
    tip,
    bounds: { x0: bx0, y0: by0, x1: bx1, y1: by1 },
    passes: passes.map((p) => [p.wrap, arc[p.i0], arc[p.i1], p.side]),
  };
}

/** The deeper shade of a brand colour for a ribbon's back face and its turned-away parts: same hue, never grey. */
export function deepen(hex: string, k: number): string {
  const v = parseInt(hex.slice(1), 16);
  let r = ((v >> 16) & 255) / 255;
  let g = ((v >> 8) & 255) / 255;
  let b = (v & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  let h = 0;
  const l = (mx + mn) / 2;
  const d = mx - mn;
  let s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  // darker by k, a touch richer, hue unchanged
  const l2 = Math.max(0, l * (1 - k));
  s = Math.min(1, s * (1 + k * 0.35));
  const c = (1 - Math.abs(2 * l2 - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l2 - c / 2;
  [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (u: number) => Math.round(Math.min(1, Math.max(0, u + m)) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

// ---- colour: blend in OKLCH so sky into magenta runs through a clear violet instead of a muddy grey-purple ----
const toLin = (u: number) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4);
const toGam = (u: number) => (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055);
function hexToOklch(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const r = toLin(((v >> 16) & 255) / 255);
  const g = toLin(((v >> 8) & 255) / 255);
  const b = toLin((v & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
function oklchToHex([L, C, H]: [number, number, number]): string {
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707695068 * s;
  const to = (u: number) => Math.round(Math.min(1, Math.max(0, toGam(Math.min(1, Math.max(0, u))))) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}
/** The colour halfway along a ribbon from c0 to c1, blended in OKLCH the short way round the hue circle. */
export function ribbonMid(c0: string, c1: string): string {
  const a = hexToOklch(c0);
  const b = hexToOklch(c1);
  let dh = b[2] - a[2];
  if (dh > Math.PI) dh -= 2 * Math.PI;
  if (dh < -Math.PI) dh += 2 * Math.PI;
  return oklchToHex([(a[0] + b[0]) / 2, Math.max(a[1], b[1]) * 0.92, a[2] + dh / 2]);
}
