import { centreline, openLoop, swellAt, type Anchor, type LoopMark, type RibbonOptions } from "@/lib/ribbon";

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
   * - "free" (look B's default): one visible satin twist where it shows best, on the gentlest part of the longest free
   *   run, clear of the tips, the loop, everything it wraps and the edges of `view`; "auto" if there is no such run.
   * - positions along the ribbon (0 to 1): a visible twist there (it necks like a real ribbon; use with care).
   */
  twists?: "auto" | "none" | "free" | number[];
  /** "free" twists stay inside this part of the viewBox (what can be seen of it), a width in from its edges */
  view?: { x0: number; y0: number; x1: number; y1: number };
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
  /**
   * Look B (satin, RIBBON_LOOK in lib/ribbon.ts): each visible twist dives a little in depth as it turns over, the way a
   * real ribbon folds, so from the front it narrows to about half its width and shows its reverse face, instead of
   * being stretched to keep the outline.
   */
  satin?: boolean;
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
  /** the widest width (viewBox units) */
  wmax: number;
  /** a ring round a globe turns about its own axis (ringStrip): the axis (unit) and a point on it, y up */
  spin?: { axis: [number, number, number]; centre: [number, number, number] };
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
  opts: RibbonOptions & { reverse?: boolean; gradAlong?: boolean; gradY?: readonly [number, number] } = {},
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
    const w = wmin + (wmax - wmin) * swellAt(arc[i] / total, opts.swell);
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
  // look B's one visible twist ("free"): every place it could go, scored by how straight the ribbon runs there, with a
  // nudge towards the middle of the ribbon, where the eye is
  const freeTwist = (): Twist | null => {
    const half = ((shape.twistLength ?? 2.6) * wmax) / 2;
    const pad = wmax * 1.2;
    const reach = half * 1.25;
    const blocked: [number, number][] = [
      [-Infinity, tip + pad],
      [total - tip - pad, Infinity],
      ...loops.map((L): [number, number] => [L.s0 - pad, L.s1 + pad]),
      ...passes.map((p): [number, number] => [arc[p.i0] - pad, arc[p.i1] + pad]),
    ];
    const v = shape.view;
    const inset = wmax * 0.9;
    let best: Twist | null = null;
    let bestScore = Infinity;
    for (let i = 0; i < n; i++) {
      const s = arc[i];
      if (blocked.some(([a, b]) => s + reach > a && s - reach < b)) continue;
      let bend = 0;
      let k = 0;
      let seen = true;
      for (let j = i; j >= 0 && arc[j] >= s - reach; j--) {
        bend += Math.abs(curvS[j]);
        k++;
        if (v && (px[j] < v.x0 + inset || px[j] > v.x1 - inset || py[j] < v.y0 + inset || py[j] > v.y1 - inset)) seen = false;
      }
      for (let j = i + 1; j < n && arc[j] <= s + reach; j++) {
        bend += Math.abs(curvS[j]);
        k++;
        if (v && (px[j] < v.x0 + inset || px[j] > v.x1 - inset || py[j] < v.y0 + inset || py[j] > v.y1 - inset)) seen = false;
      }
      if (!seen) continue;
      const score = (bend / Math.max(1, k)) * wmax * 4 + Math.abs(s / total - 0.5);
      if (score < bestScore) {
        bestScore = score;
        best = { s, half, dir: 1 };
      }
    }
    return best;
  };
  const free = twists === "free" ? freeTwist() : null;
  if (free) tw.push(free);
  else if (Array.isArray(twists)) {
    const half = ((shape.twistLength ?? 3) * wmax) / 2;
    for (const f of twists) tw.push({ s: f * total, half, dir: 1 });
  } else if (twists === "auto" || twists === "free") {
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
  const hiddenTwists = !Array.isArray(twists) && !free;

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
  const satinTwists = !!shape.satin && !hiddenTwists;
  if (satinTwists) for (const t of tw) diveAt(z, arc, t.s, t.half);
  // ---- 3D frame (y up) and the strip ----
  const centre = new Float32Array(n * 3);
  const half = new Float32Array(n * 3);
  const tangent = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const grad = new Float32Array(n);
  // the colours run left to right (tones), or from the first anchor to the last (`gradAlong`: a ribbon's own colours)
  const flipGrad = opts.gradAlong ? reverse : (px[n - 1] < px[0]) !== reverse;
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
    const twistComp = hiddenTwists || satinTwists ? 1 : 1 / Math.max(0.4, Math.abs(Math.cos(roll[i] - bankA[i])));
    const comp = Math.max(1 / Math.max(0.6, Math.cos(bankA[i])), twistComp);
    const h = hw[i] * comp;
    centre.set([px[i], -py[i], z[i]], i * 3);
    half.set([W[0] * h, W[1] * h, W[2] * h], i * 3);
    tangent.set(T, i * 3);
    normal.set(N, i * 3);
    // `gradY`: the colours run down the page between these two heights instead (a ribbon's own colours pinned to the
    // page, so pieces laid end to end match at every join)
    const g = opts.gradY ? Math.min(1, Math.max(0, (py[i] - opts.gradY[0]) / (opts.gradY[1] - opts.gradY[0] || 1))) : arc[i] / total;
    grad[i] = !opts.gradY && flipGrad ? 1 - g : g;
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
    wmax,
  };
}

/**
 * A satin twist's dive: an S in depth centred on the turn (back to level a little either side), steepest, about 40
 * degrees, just where the ribbon is edge-on. Seen from the front, the fold then shows as a soft neck, never a pinch to a
 * line. (Holding the width up through the turn was tried: on a dive this steep it smears the edge sideways into a bite.)
 */
const DIVE_SLOPE = 0.85;
function diveAt(depth: Float64Array, arc: Float64Array, s0: number, half: number) {
  const L = half * 0.55;
  const A = DIVE_SLOPE * L;
  for (let i = 0; i < depth.length; i++) {
    const u = (arc[i] - s0) / L;
    if (Math.abs(u) < 6) depth[i] += A * u * Math.exp(-(u * u) / 2);
  }
}

/** A ring round a globe (look B on the homepage): see ringStrip. */
export interface RingSpec {
  /** the globe, viewBox units, y down */
  cx: number;
  cy: number;
  r: number;
  /** the ring's radius as a share of the globe's (default 1.22) */
  radius?: number;
  /** tilt about the horizontal axis, radians: the front half dips below the globe's middle (default 0.34) */
  tilt?: number;
  /** turn in the screen plane, radians, clockwise on screen (default -0.12) */
  roll?: number;
  /** how far round it goes, in turns (default 1.12: the two ends overlap a little, side by side) */
  turns?: number;
  /** where it starts round the ring, radians from the front, towards the right (default -2.3: low on the left, behind) */
  start?: number;
}

/**
 * The globe ring as a real 3D ring: a belt of ribbon slightly wider than the globe, tilted so its front half runs
 * across the globe's lower half and its back half passes behind it, going round a little more than once (a slow helix,
 * so the overlapping ends lie side by side), with tapered ends and the usual swell. The outer face is the front face;
 * at the back the inner face shows, in the deeper shade. Visible twists (fractions of the length) dive outwards as they
 * turn. The scene hides what passes behind the globe by depth, and turns the whole ring about its own axis (`spin`).
 */
export function ringStrip(spec: RingSpec, opts: RibbonOptions & { reverse?: boolean } = {}, shape: { twists?: number[]; twistLength?: number } = {}): StripData | null {
  const { wmin = 54, wmax = 62, capStart = false, capEnd = false, reverse = false } = opts;
  if (!(spec.r > 0)) return null;
  const R0 = spec.r * (spec.radius ?? 1.22);
  const tilt = spec.tilt ?? 0.34;
  const roll = spec.roll ?? -0.12;
  const turns = spec.turns ?? 1.12;
  const th0 = spec.start ?? -2.3;
  const sweep = 2 * Math.PI * turns;
  // the axial rise per turn: the overlapping ends sit side by side with a small gap
  const pitch = wmax * 1.18;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const cr = Math.cos(-roll);
  const sr = Math.sin(-roll);
  // local frame: the ring lies in the x-z plane round the +y axis, angle 0 at the front (+z), growing towards +x;
  // tilted about x (the front dips), then turned in the screen plane
  const M = (v: V3): V3 => {
    const y1 = v[1] * ct - v[2] * st;
    const z1 = v[1] * st + v[2] * ct;
    return [v[0] * cr - y1 * sr, v[0] * sr + y1 * cr, z1];
  };
  const C: V3 = [spec.cx, -spec.cy, 0];
  const axis = M([0, 1, 0]);

  // samples by angle (even enough: the radius hardly changes), then arc length in 3D
  const approx = sweep * R0;
  const n = Math.max(120, Math.min(2400, Math.round(approx / Math.max(1, wmax / 18)) + 1));
  const ang = new Float64Array(n);
  for (let i = 0; i < n; i++) ang[i] = th0 + (sweep * i) / (n - 1);
  const arcLen = (rad: (i: number) => number) => {
    const a = new Float64Array(n);
    let prev: V3 | null = null;
    for (let i = 0; i < n; i++) {
      const p: V3 = [rad(i) * Math.sin(ang[i]), (pitch * (ang[i] - th0 - sweep / 2)) / (2 * Math.PI), rad(i) * Math.cos(ang[i])];
      a[i] = prev ? a[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) : 0;
      prev = p;
    }
    return a;
  };
  let arc = arcLen(() => R0);
  let total = arc[n - 1];
  // twists and their outward dives
  const half = ((shape.twistLength ?? 3) * wmax) / 2;
  const tws = (shape.twists ?? []).map((f) => f * total);
  const dive = new Float64Array(n);
  for (const s0 of tws) diveAt(dive, arc, s0, half);
  arc = arcLen((i) => R0 + dive[i]);
  total = arc[n - 1];

  const tip = Math.min(opts.tip ?? 220, total * (opts.tipCap ?? 0.3));
  const centre = new Float32Array(n * 3);
  const halfV = new Float32Array(n * 3);
  const tangent = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const grad = new Float32Array(n);
  const P: V3[] = [];
  for (let i = 0; i < n; i++) {
    const rr = R0 + dive[i];
    const l = M([rr * Math.sin(ang[i]), (pitch * (ang[i] - th0 - sweep / 2)) / (2 * Math.PI), rr * Math.cos(ang[i])]);
    P.push([C[0] + l[0], C[1] + l[1], C[2] + l[2]]);
  }
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(n - 1, i + 1)];
    const T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    // the width runs along the ring's axis (a belt), square to the tangent
    const d = T[0] * axis[0] + T[1] * axis[1] + T[2] * axis[2];
    const W0 = norm([axis[0] - T[0] * d, axis[1] - T[1] * d, axis[2] - T[2] * d]);
    const B0 = cross(T, W0); // outwards
    let rho = 0;
    for (const s0 of tws) rho += Math.PI * smooth01((arc[i] - (s0 - half)) / (2 * half));
    const c = Math.cos(rho);
    const sn = Math.sin(rho);
    const W: V3 = [c * W0[0] + sn * B0[0], c * W0[1] + sn * B0[1], c * W0[2] + sn * B0[2]];
    const N = norm(cross(T, W));
    const w = wmin + (wmax - wmin) * Math.sin((Math.PI * arc[i]) / total) ** 2;
    const fromStart = capStart ? 1 : arc[i] / tip;
    const fromEnd = capEnd ? 1 : (total - arc[i]) / tip;
    const t = Math.min(1, fromStart, fromEnd);
    const h = (w / 2) * Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75;
    centre.set(P[i], i * 3);
    halfV.set([W[0] * h, W[1] * h, W[2] * h], i * 3);
    tangent.set(T, i * 3);
    normal.set(N, i * 3);
    const g = arc[i] / total;
    grad[i] = reverse ? 1 - g : g;
  }
  // bounds for any turn of the ring about its axis: the whole band it sweeps
  const rMax = R0 + 0.61 * DIVE_SLOPE * half * 0.55 + wmax / 2;
  const aMax = (pitch * turns) / 2 + wmax / 2;
  let bx0 = Infinity;
  let by0 = Infinity;
  let bx1 = -Infinity;
  let by1 = -Infinity;
  for (let k = 0; k < 96; k++) {
    const f = (2 * Math.PI * k) / 96;
    for (const ax of [-aMax, aMax]) {
      for (const rr of [R0 - wmax / 2, rMax]) {
        const l = M([rr * Math.sin(f), ax, rr * Math.cos(f)]);
        const x = C[0] + l[0];
        const y = -(C[1] + l[1]);
        bx0 = Math.min(bx0, x);
        bx1 = Math.max(bx1, x);
        by0 = Math.min(by0, y);
        by1 = Math.max(by1, y);
      }
    }
  }
  return {
    n,
    centre,
    half: halfV,
    tangent,
    normal,
    arc: Float32Array.from(arc),
    grad,
    length: total,
    tip,
    bounds: { x0: bx0, y0: by0, x1: bx1, y1: by1 },
    passes: [],
    wmax,
    spin: { axis, centre: C },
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
