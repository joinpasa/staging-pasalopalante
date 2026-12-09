/**
 * Depth for the brand ribbon (Edith, 9 Dec 2026: "give the ribbons depth"), on the same centre line, widths and tips
 * as `ribbonGeometry` in ./ribbon.ts. The outline is exactly the flat ribbon's, so every thickness rule still holds
 * (thick, nearly even, one swell, long tips, at most one open loop).
 *
 * The depth comes from the ribbon behaving like a real ribbon in space, never from gloss or grey shading (the 12 Nov
 * "satin" version with grey sheen and soft grey shadows was called uglier):
 *  - inside a loop the far half shows the ribbon's inside, in a deeper brand colour of the same gradient, and the near
 *    half's edge sweeps up both sides into the outer edge, as a ring of ribbon looks from a little above (tested in
 *    D:/PKF/redesign-shots/ribbons-3d/lab);
 *  - where the loop crosses itself the leg that leaves passes in front, with a faint contact shadow in a brand colour;
 *  - a ribbon with no loop turns over once at its main bend (an edge rolls across the band along a long, smooth
 *    diagonal) and runs on showing its reverse face;
 *  - the reverse stretch inside a loop is eased a touch narrower over its whole length (it is the far side), so the
 *    outline never dents.
 *
 * The ribbon comes back as pieces, each a run between two turn-overs, in paint order. Each piece carries its own stretch
 * of centre line so the draw-on mask can reveal it in step with the others: a single mask over the whole centre line
 * would uncover the leg that passes in front before the drawing gets there.
 */
import { centreline, openLoop, type Anchor, type LoopMark, type Pt, type RibbonOptions, type RibbonTone } from "./ribbon";

export type Face = 1 | -1;

export interface RibbonPiece {
  /** filled outline of this run */
  d: string;
  /** 1 = the front face (the brand gradient), -1 = the reverse face (RIBBON_REVERSE) */
  face: Face;
  /** this run's centre line, reaching a little past the run so the mask covers its slanted ends */
  centre: string;
  /** where `centre` starts along the whole ribbon and how long it is, in viewBox units */
  from: number;
  length: number;
}

export interface RibbonShadow {
  /** the shadow shape: the stretch of the front leg over the crossing, nudged down and right */
  d: string;
  /** index (in paint order) of the piece it falls on; it only shows inside that piece */
  on: number;
  /** index (in paint order) of the piece that casts it; it appears as that piece is drawn */
  by: number;
}

export interface RibbonDepthGeometry {
  /** pieces in paint order */
  pieces: RibbonPiece[];
  shadows: RibbonShadow[];
  /** the whole ribbon's outline and centre line (the flat ones) */
  outline: string;
  centre: string;
  length: number;
}

export interface DepthOptions {
  /** how long a loop's turn-over is: the rolling edge crosses the band over this many widths (default 1.6) */
  roll?: number;
  /** the same for the one turn-over of a ribbon without a loop (default 2.4) */
  turnRoll?: number;
  /**
   * a ribbon without a loop: "single" (default) turns over once, at a bend in its later part, and runs on showing its
   * reverse face; "none" stays front face up
   */
  turn?: "single" | "none";
  /** where along the ribbon (0 to 1) the single turn-over is drawn towards (default 0.8, the ribbon's tail) */
  turnAt?: number;
  /** the far half of a loop narrows to this share of the full width, eased over its length (default 0.88) */
  farWidth?: number;
  /** where a loop turns over, as the cycloid angle above its widest points (radians, default 0.25) */
  loopFold?: number;
  /** which leg of a loop passes in front at the crossing (default "exit") */
  loopOver?: "exit" | "entry";
  /** contact shadow offset, in ribbon widths (default 0.07); 0 for none */
  shadow?: number;
}

type Fold = { s: number; leftFirst: boolean; innerLeft: boolean };

const f1 = (n: number) => n.toFixed(1);
const pathOf = (pts: Pt[], close: boolean) =>
  "M " + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" L ") + (close ? " Z" : "");

export function ribbonDepthGeometry(anchors: Anchor[], opts: RibbonOptions = {}, depth: DepthOptions = {}): RibbonDepthGeometry {
  const { wmin = 66, wmax = 80, tip = 220, capStart = false, capEnd = false } = opts;
  const { roll = 1.6, turnRoll = 2.4, turn = "single", turnAt = 0.8, farWidth = 0.88, loopFold = 0.25, loopOver = "exit", shadow = 0.07 } =
    depth;
  const { loopA, loopB } = openLoop(wmax, opts.loopA, opts.loopB);
  const marks: LoopMark[] = [];
  const pts = centreline(anchors, loopA, loopB, marks);
  const n = pts.length;
  if (n < 3) return { pieces: [], shadows: [], outline: "", centre: "", length: 0 };

  // arc length, unit tangents and normals (the normal points to the ribbon's "left" edge, as in ribbonGeometry)
  const acc = [0];
  for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = acc[n - 1] || 1;
  const nrm: Pt[] = [];
  const tan: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(n - 1, i + 1)];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const ln = Math.hypot(dx, dy) || 1;
    tan.push([dx / ln, dy / ln]);
    nrm.push([-dy / ln, dx / ln]);
  }
  const indexAt = (s: number) => {
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (acc[mid] <= s) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  // signed turn at a sample: > 0 means the centre line bends towards its left edge
  const bend = (i: number) => {
    const a = tan[Math.max(0, i - 2)];
    const b = tan[Math.min(n - 1, i + 2)];
    return a[0] * b[1] - a[1] * b[0];
  };

  // ---- where the ribbon turns over ----
  const folds: Fold[] = [];
  const far: [number, number][] = [];
  if (marks.length > 0) {
    for (const m of marks) {
      // a loop's widest points sit at cos t = a / b; turn over a little above each, so the far half shows the inside
      // and both legs at the crossing show the front. Going up, the rolling edge leaves the inner side first; coming
      // down it leaves the outer side first (the same edge of a ribbon ring, seen on the other side).
      const tw = Math.acos(Math.min(1, m.a / m.b));
      const idx = (t: number) => m.start + Math.round(((t + Math.PI) / (2 * Math.PI)) * m.n);
      const i1 = idx(-tw + loopFold);
      const i2 = idx(tw - loopFold);
      folds.push({ s: acc[i1], leftFirst: bend(i1) > 0, innerLeft: bend(i1) > 0 });
      folds.push({ s: acc[i2], leftFirst: bend(i2) < 0, innerLeft: bend(i2) > 0 });
      far.push([acc[i1], acc[i2]]);
    }
  } else if (turn === "single") {
    // no loop: turn over once, towards the tail. The middle, where ribbons wrap a person or a photo, stays front face
    // up (a ribbon wrapped round something keeps the same face outwards, and a turn hidden behind an arm reads as a
    // colour change); most of the ribbon keeps the familiar gradient, and it twists as it runs away.
    const lo = Math.max(total * 0.22, tip * 1.2 + turnRoll * wmax * 0.5);
    const hi = total - (capEnd ? turnRoll * wmax : tip * 0.9 + turnRoll * wmax * 0.5);
    let best = -1;
    let bestK = 0;
    for (let i = 0; i < n; i++) {
      if (acc[i] < lo || acc[i] > hi) continue;
      const k = Math.abs(bend(i)) * (0.1 + Math.exp(-(((acc[i] / total - turnAt) / 0.12) ** 2)));
      if (k > bestK) {
        bestK = k;
        best = i;
      }
    }
    if (best >= 0 && bestK > 1e-4) folds.push({ s: acc[best], leftFirst: bend(best) > 0, innerLeft: bend(best) > 0 });
  }

  // ---- widths: the flat ribbon's swell and tips; a loop's far half eased a touch narrower ----
  const hk: number[] = [];
  for (let i = 0; i < n; i++) {
    const w = wmin + (wmax - wmin) * Math.sin((Math.PI * acc[i]) / total) ** 2;
    const fromStart = capStart ? 1 : acc[i] / tip;
    const fromEnd = capEnd ? 1 : (total - acc[i]) / tip;
    const t = Math.min(1, fromStart, fromEnd);
    let k = 1;
    for (const [a, b] of far) {
      if (acc[i] > a && acc[i] < b) k = Math.min(k, 1 - (1 - farWidth) * Math.sin((Math.PI * (acc[i] - a)) / (b - a)) ** 2);
    }
    hk.push((w / 2) * Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75 * k);
  }
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    L.push([pts[i][0] + nrm[i][0] * hk[i], pts[i][1] + nrm[i][1] * hk[i]]);
    R.push([pts[i][0] - nrm[i][0] * hk[i], pts[i][1] - nrm[i][1] * hk[i]]);
  }

  // a point across the band at arc length s: u = 1 on the left edge, -1 on the right edge, 0 on the centre line
  const across = (s: number, u: number): Pt => {
    s = Math.min(total, Math.max(0, s));
    const i = Math.min(n - 2, indexAt(s));
    const v = Math.min(1, Math.max(0, (s - acc[i]) / (acc[i + 1] - acc[i] || 1)));
    const cx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * v;
    const cy = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * v;
    let nx = nrm[i][0] + (nrm[i + 1][0] - nrm[i][0]) * v;
    let ny = nrm[i][1] + (nrm[i + 1][1] - nrm[i][1]) * v;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const h = (hk[i] + (hk[i + 1] - hk[i]) * v) * u;
    return [cx + nx * h, cy + ny * h];
  };
  // the left edge (u 1), right edge (u -1) or centre line (u 0) between two arc lengths
  const run = (u: 1 | -1 | 0, sa: number, sb: number): Pt[] => {
    const out: Pt[] = [across(sa, u)];
    for (let i = 0; i < n; i++) if (acc[i] > sa && acc[i] < sb) out.push(u === 0 ? pts[i] : u > 0 ? L[i] : R[i]);
    out.push(across(sb, u));
    return out;
  };

  // ---- each turn-over is a curve across the band from the left edge to the right edge. It leaves one side at an
  // angle and runs smoothly into the outer side of the bend, like the top edge of a ribbon ring where it turns away. --
  type Cut = { l: number; r: number; curve: (shift: number) => Pt[] };
  const cuts: Cut[] = folds.map((f) => {
    const i = indexAt(f.s);
    const half = (marks.length > 0 ? roll : turnRoll) * hk[i];
    const sl = f.leftFirst ? f.s - half : f.s + half;
    const sr = f.leftFirst ? f.s + half : f.s - half;
    const curve = (shift: number) => {
      const out: Pt[] = [];
      for (let j = 0; j <= 28; j++) {
        const tau = j / 28;
        const v = f.innerLeft ? 1 - (1 - tau) ** 2 : tau ** 2;
        out.push(across(sl + (sr - sl) * tau + shift, 1 - 2 * v));
      }
      return out;
    };
    return { l: sl, r: sr, curve };
  });
  const count = cuts.length + 1;
  const order = Array.from({ length: count }, (_, i) => i);
  if (marks.length > 0 && loopOver === "entry" && count >= 3) order.push(order.shift()!);
  const rank: number[] = new Array(count);
  order.forEach((p, i) => (rank[p] = i));
  // a piece painted before its neighbour reaches a hair under it, so no hairline of background shows along the seam
  const seam = wmax * 0.05;
  const reach = Math.max(roll, turnRoll) * wmax * 0.6 + wmax * 0.3;
  const raw: RibbonPiece[] = [];
  const spans: [number, number][] = [];
  for (let p = 0; p < count; p++) {
    const a = p > 0 ? cuts[p - 1] : null;
    const b = p < count - 1 ? cuts[p] : null;
    const extA = a && rank[p] < rank[p - 1] ? -seam : 0;
    const extB = b && rank[p] < rank[p + 1] ? seam : 0;
    const la = a ? a.l + extA : 0;
    const ra = a ? a.r + extA : 0;
    const lb = b ? b.l + extB : total;
    const rb = b ? b.r + extB : total;
    // left edge forwards, the end cut left to right, the right edge backwards, the start cut right to left
    const poly: Pt[] = [
      ...run(1, la, lb),
      ...(b ? b.curve(extB).slice(1, -1) : []),
      ...run(-1, ra, rb).reverse(),
      ...(a ? a.curve(extA).reverse().slice(1, -1) : []),
    ];
    const from = a ? Math.max(0, Math.min(a.l, a.r) - reach) : 0;
    const to = b ? Math.min(total, Math.max(b.l, b.r) + reach) : total;
    spans.push([a ? Math.min(a.l, a.r) : 0, b ? Math.max(b.l, b.r) : total]);
    raw.push({ d: pathOf(poly, true), face: (p % 2 === 0 ? 1 : -1) as Face, centre: pathOf(run(0, from, to), false), from, length: to - from });
  }

  // ---- a contact shadow where a loop's legs cross: the stretch of the front leg over the crossing, nudged ----
  const shadows: RibbonShadow[] = [];
  if (marks.length > 0 && count >= 3 && shadow > 0) {
    const top = loopOver === "entry" ? 0 : count - 1;
    const low = loopOver === "entry" ? count - 1 : 0;
    // the samples of the front leg that lie over (or close to) the leg behind
    const near = wmax * (1.1 + shadow * 2);
    let s0 = Infinity;
    let s1 = -Infinity;
    for (let i = 0; i < n; i++) {
      if (acc[i] < spans[top][0] || acc[i] > spans[top][1]) continue;
      for (let j = 0; j < n; j += 2) {
        if (acc[j] < spans[low][0] || acc[j] > spans[low][1]) continue;
        if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < near) {
          s0 = Math.min(s0, acc[i]);
          s1 = Math.max(s1, acc[i]);
          break;
        }
      }
    }
    if (s1 > s0) {
      const dx = shadow * wmax * 0.5;
      const dy = shadow * wmax;
      const band = [...run(1, s0, s1), ...run(-1, s0, s1).reverse()];
      shadows.push({ d: pathOf(band.map(([x, y]) => [x + dx, y + dy] as Pt), true), on: rank[low], by: rank[top] });
    }
  }

  return {
    pieces: order.map((p) => raw[p]),
    shadows,
    outline: pathOf(L.concat([...R].reverse()), true),
    centre: pathOf(pts, false),
    length: total,
  };
}

/**
 * The reverse face of each brand gradient: the same two-stop idea one step deeper along the brand palette, at full
 * strength. No tints, no greys, no black mixes.
 */
export const RIBBON_REVERSE: Record<RibbonTone, readonly [string, string]> = {
  sun: ["#f37023", "#e8492d"],
  sky: ["#d81b60", "#b3124f"],
  ember: ["#e2522a", "#b3124f"],
  sunset: ["#f37023", "#b3124f"],
  pasalo: ["#e8492d", "#f37023"],
};

/** the contact shadow's colour per tone, used at low strength (a brand colour, never grey or black) */
export const RIBBON_SHADE: Record<RibbonTone, string> = {
  sun: "#e8492d",
  sky: "#0079c2",
  ember: "#b3124f",
  sunset: "#b3124f",
  pasalo: "#e8492d",
};
