import { RIBBON_COLOURS, centreline, loop, openLoop, pt, thickness, type Anchor, type AnchorDir, type Pt } from "@/lib/ribbon";
import { ribbonMid } from "@/lib/ribbon3d/geometry";

/*
 * The homepage ribbon's planner (see thread.tsx for what the pieces do): where each piece's sweeps go, worked out from
 * the boxes ThreadPiece measures. Pure maths, no page access, so it runs in a background worker
 * (threadPlan.worker.ts) and keeps the page responsive while it plans; the same code, the same answer (11 Dec 2026,
 * Simone: "make it less laggy but nothing changes"). Moved here unchanged from thread.tsx.
 */

const { orange, gold, magenta } = RIBBON_COLOURS;

/**
 * The colour where each piece hands over to the next (piece n runs JOINS[n] -> JOINS[n + 1]), warm Brand Kit colours
 * only, each piece readable on its field:
 *  0 hero (white) gold-orange, 1 story on phones (white) orange-gold, 2 meditation day (sky) gold-magenta,
 *  3 how it works (orange) magenta, 4 pledge (white) magenta-orange, 5 four ways (sky) orange-magenta,
 *  6 live numbers (white) magenta-orange, 7 globe (gold) orange-magenta, 8 our videos (white) magenta-gold,
 *  9 the idea (magenta) gold-orange, 10 proof (white) orange-magenta, 11 real stories (gold) magenta-orange,
 *  12 finale (sky) orange-gold.
 */
export const JOINS = [gold, orange, gold, magenta, magenta, orange, magenta, orange, magenta, gold, orange, magenta, orange, gold] as const;
export const THREAD_LAST = JOINS.length - 2;

/**
 * Per piece (10 Dec 2026, round 4): `tuck: "start"` starts the ribbon hidden behind the section's biggest picture or
 * block (the hero's framed photo), so it comes out from behind it; `flatMax` (computers only) is the longest nearly
 * flat stretch allowed, as a share of the width, so a sweep never reads as a stripe; `target` is the height (share of
 * the section) its swirl aims for.
 */
/*
 * Round 5 (10 Dec): `front: false` keeps a piece behind its content only (the pinned story, whose photos drift across
 * it); `colors` replaces its two colours (the story's ribbon crosses white, sky, orange and magenta, so it is gold).
 */
const PIECE: Record<number, { tuck?: "start"; flatMax?: number; target?: number; front?: false; colors?: readonly [string, string]; swirl?: number; band?: readonly [number, number] }> = {
  // (`swirl`: the swirl's size, in ribbon widths; the story's words leave only a low band free across every chapter)
  // the pinned story has two: 1 for its opening chapters (connected, the three reasons, kindness), 13 for the last two
  // (Puerto Rico, the world), each kept clear of its own chapters' words; the story swaps them as the chapters change
  1: { target: 0.8, front: false, colors: [gold, gold], swirl: 2.6, flatMax: 0.34 },
  13: { target: 0.8, front: false, colors: [gold, gold], swirl: 2.6, flatMax: 0.34 },
  // (11 Dec, Simone: the ribbon by the live country count looked cut off) 17 is the world chapter's own: 13 hid its end
  // behind a Puerto Rico clip, which has gone by the world chapter, so its bare end showed. 17, not 15: the same
  // swirl shape as 13 (k % 4)
  17: { target: 0.8, front: false, colors: [gold, gold], swirl: 2.6, flatMax: 0.34 },
  2: { flatMax: 0.34 },
  // (11 Dec) how it works: only the top part, under and beside the heading (JoinSteps), never behind the stacking cards
  3: { flatMax: 0.34, swirl: 2.6 },
  4: { flatMax: 0.34 },
  9: { flatMax: 0.25 },
  // (round 5b) the white lane under the hero's panel, above the partners: its own piece, magenta into orange
  // (`band`: the share of the section's height its sweeps keep to; the hero's two pieces split it, above and below)
  0: { tuck: "start", flatMax: 0.34, band: [0, 0.74] },
  14: { colors: [magenta, orange], flatMax: 0.4, band: [0.55, 1] },
  10: { flatMax: 0.34, swirl: 2.3 },
};

/** The ribbon's width on screen, by viewport width: thick, inside the engine's rule for each screen. */
export function threadWidth(vw: number): number {
  const asked = vw < 640 ? 26 : vw < 1024 ? 36 : vw < 1100 ? 44 : vw < 1600 ? 56 : 64;
  const [lo, hi] = thickness(vw);
  return Math.min(hi, Math.max(lo, asked));
}

/** a box in the section's px; `m`: a picture, video or control of its own (a ribbon may only pass behind it) */
export type Box = { x: number; y: number; w: number; h: number; m?: 1 };

/** Where the ribbon's centre may not go (1: words, grown by half the ribbon and a margin; 2: a block it passes behind). */
class Grid {
  readonly c = 8;
  readonly cols: number;
  readonly rows: number;
  readonly v: Uint8Array;
  /** which soft block each cell is in (-1: none; the later one where two overlap) */
  readonly id: Int16Array;
  /**
   * 4 (round 5): a block's cell a ribbon in front of the block may not cross (its words, pictures and controls, grown
   * like words; or the whole of a picture)
   */
  constructor(readonly W: number, readonly H: number, hard: Box[], soft: Box[], r: number, never: Box[] = []) {
    this.cols = Math.ceil(W / this.c) + 1;
    this.rows = Math.ceil(H / this.c) + 1;
    this.v = new Uint8Array(this.cols * this.rows);
    this.id = new Int16Array(this.cols * this.rows).fill(-1);
    const paint = (b: Box, grow: number, val: number) => {
      const x0 = Math.max(0, Math.floor((b.x - grow) / this.c));
      const x1 = Math.min(this.cols - 1, Math.floor((b.x + b.w + grow) / this.c));
      const y0 = Math.max(0, Math.floor((b.y - grow) / this.c));
      const y1 = Math.min(this.rows - 1, Math.floor((b.y + b.h + grow) / this.c));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.v[y * this.cols + x] |= val;
    };
    soft.forEach((b, i) => {
      paint(b, -6, b.m ? 6 : 2);
      const x0 = Math.max(0, Math.floor((b.x + 6) / this.c));
      const x1 = Math.min(this.cols - 1, Math.floor((b.x + b.w - 6) / this.c));
      const y0 = Math.max(0, Math.floor((b.y + 6) / this.c));
      const y1 = Math.min(this.rows - 1, Math.floor((b.y + b.h - 6) / this.c));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.id[y * this.cols + x] = i;
    });
    never.forEach((b) => paint(b, r, 4));
    hard.forEach((b) => paint(b, r, 1));
    // a thin margin between a block and the screen's edge: the ribbon would show there only as a sliver, so it is off
    // limits (the ribbon then crosses in the open rows instead)
    const thin = r * 3.2;
    soft.forEach((b) => {
      if (b.x > 1 && b.x < thin) paint({ x: 0, y: b.y, w: b.x, h: b.h }, 0, 1);
      const right = W - (b.x + b.w);
      if (right > 1 && right < thin) paint({ x: b.x + b.w, y: b.y, w: right, h: b.h }, 0, 1);
    });
  }
  at(x: number, y: number): number {
    if (x < 0 || y < 0 || x > this.W || y > this.H) return 0;
    return this.v[Math.floor(y / this.c) * this.cols + Math.floor(x / this.c)];
  }
  blockAt(x: number, y: number): number {
    if (x < 0 || y < 0 || x > this.W || y > this.H) return -1;
    return this.id[Math.floor(y / this.c) * this.cols + Math.floor(x / this.c)];
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** How a tucked end leaves or enters its block: level, or slanting down or up through its bottom or top edge. */
const TUCK_DIRS: AnchorDir[] = ["h", [0.42, 0.91], [0.42, -0.91]];

/** One sweep: its anchors and colours, and whether it lies in front of the section's content (round 5). */
export interface Sweep {
  anchors: Anchor[];
  colors: readonly [string, string];
  loopA: number;
  loopB: number;
  /** the whole sweep lies in front of the content */
  front?: boolean;
  /** the colour blocks this sweep passes in front of (it is behind the rest): drawn again above them, cut to them */
  frontRects?: Box[];
}

interface Tally {
  ok: boolean;
  /** length in sight on the field */
  seen: number;
  /** length over blocks (in front of them or behind them: settled when the sweep is whole) */
  hidden: number;
  /** per block crossed: how much, and whether it has to pass behind it (it would cross a word or picture on it) */
  blocks: Map<number, { len: number; behind: boolean }>;
}
const fresh = (): Tally => ({ ok: true, seen: 0, hidden: 0, blocks: new Map() });
/** a tally's blocks, settled: the ones it passes in front of (by id) and the length in front and behind */
function settle(t: Tally, behind?: Set<number>) {
  let front = 0;
  let back = 0;
  const fronts: number[] = [];
  t.blocks.forEach((b, id) => {
    if (id < 0 || b.behind || behind?.has(id)) back += b.len;
    else {
      front += b.len;
      fronts.push(id);
    }
  });
  return { front, back, fronts };
}

/** Plan a piece's sweeps across a section W x H (px), keeping clear of `hard` words. */
export function planPiece(k: number, W: number, H: number, vw: number, vh: number, hard: Box[], soft: Box[], front: Box[] = []): Sweep[] {
  const w = threadWidth(vw);
  const pad = Math.max(12, w * 0.3); // at least 12px of air round words (phones)
  // the grid in use: first the one for sweeps behind the content, then (round 5) the one for sweeps in front of it
  let g = new Grid(W, H, hard, soft, w / 2 + pad, front);
  const off = 3 * w;
  const phone = vw < 640;
  // the swirls vary from piece to piece: size and roundness
  const b = w * (PIECE[k]?.swirl ?? [2.7, 3.1, 2.85, 3.35][k % 4]);
  const { loopA: a, loopB } = openLoop(w, 0.27 * b, b);
  const ks = [
    [0.95, 0.7],
    [0.72, 1],
    [1, 0.82],
    [0.66, 0.92],
  ][k % 4];
  const yMin = w / 2 + 8;
  const yMax = H - w / 2 - 8;
  // the middle of the block a tucked end hides behind: whatever is printed over it, the ribbon there is out of sight
  // (inset 15% a side, so it holds for a round block too)
  let shield: Box | null = null;
  // (8: inside the shield, so behind the block whatever it crosses)
  const at = (x: number, y: number) =>
    shield && x > shield.x && x < shield.x + shield.w && y > shield.y && y < shield.y + shield.h ? 10 : g.at(x, y);
  // check a run of points: never on words, never cut by the section's top or bottom edge
  const tally = (pts: Pt[], t: Tally) => {
    for (let i = 0; i < pts.length; i += 2) {
      const [x, y] = pts[i];
      const q = pts[Math.max(0, i - 2)];
      const d = Math.hypot(x - q[0], y - q[1]);
      if (y < yMin || y > yMax) {
        if (x > -w && x < W + w) t.ok = false;
      }
      const v = at(x, y);
      if (v & 1) t.ok = false;
      if (!t.ok) return t;
      if (x > -w / 2 && x < W + w / 2) {
        if (v & 2) {
          t.hidden += d;
          const id = g.blockAt(x, y);
          const bl = t.blocks.get(id) ?? { len: 0, behind: false };
          bl.len += d;
          if (v & 12) bl.behind = true;
          t.blocks.set(id, bl);
        } else t.seen += d;
      }
    }
    return t;
  };
  // the engine's loop (a cycloid, as `loop` draws it), centred on (0, 0)
  const shapeOf = (kk: number): Pt[] =>
    Array.from({ length: 97 }, (_, i) => {
      const t = -Math.PI + (2 * Math.PI * i) / 96;
      return [a * t - loopB * Math.sin(t), -loopB * kk * Math.cos(t)] as Pt;
    });
  const shapes = new Map<number, Pt[]>();
  const shape = (kk: number) => {
    let s = shapes.get(kk);
    if (!s) shapes.set(kk, (s = shapeOf(kk)));
    return s;
  };
  // a loop centred at (cx, cy): its points, its way in and out (bottom left and right, level)
  const loopAt = (cx: number, cy: number, kk: number) => ({
    pts: shape(kk).map(([x, y]) => [x + cx, y + cy] as Pt),
    inP: [cx - a * Math.PI, cy + loopB * kk] as Pt,
    outP: [cx + a * Math.PI, cy + loopB * kk] as Pt,
  });
  const seg = (p: Pt, q: Pt, dp?: AnchorDir, dq?: AnchorDir) => centreline([pt(p[0], p[1], dp), pt(q[0], q[1], dq)], a, loopB);
  const opts = PIECE[k] ?? {};
  const flatLimit = opts.flatMax !== undefined && vw >= 768 ? opts.flatMax * W : Infinity;
  // the longest nearly flat stretch of a run that shows (not behind a block), across the screen
  const flatRun = (pts: Pt[]) => {
    let run = 0;
    let most = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const dx = Math.abs(x1 - x0);
      const shows = x1 > 0 && x1 < W && (g.at(x1, y1) & 6) !== 6;
      if (shows && dx > 0 && Math.abs(y1 - y0) < 0.1 * dx) most = Math.max(most, (run += dx));
      else run = 0;
    }
    return most;
  };
  type L = { cx: number; T: number; kk: number };
  type Built = { anchors: Anchor[]; seen: number; loopHidden: number; top: number; bottom: number; fronts: number[] };
  // a sweep from S through its swirls to E: null if it touches words, leaves the section or runs flat too long. Round 5:
  // it passes in front of each colour block it crosses where it misses the block's words and pictures, else behind it
  const build = (S: Pt, ls: L[], E: Pt, dS?: AnchorDir, dE?: AnchorDir): Built | null => {
    const t = fresh();
    let last = S;
    const loopsT: Tally[] = [];
    const anchors: Anchor[] = [pt(S[0], S[1], dS)];
    let top = Math.min(S[1], E[1]);
    let bottom = Math.max(S[1], E[1]);
    for (const L of ls) {
      const cy = L.T - loopB * L.kk;
      const lp = loopAt(L.cx, cy, L.kk);
      const run = last === S ? seg(S, lp.inP, dS) : seg(last, lp.inP);
      tally(run, t);
      if (!t.ok || flatRun(run) > flatLimit) return null;
      const lt = tally(lp.pts, fresh());
      if (!lt.ok) return null;
      loopsT.push(lt);
      t.seen += lt.seen;
      t.hidden += lt.hidden;
      lt.blocks.forEach((b, id) => {
        const o = t.blocks.get(id) ?? { len: 0, behind: false };
        o.len += b.len;
        o.behind ||= b.behind;
        t.blocks.set(id, o);
      });
      anchors.push(loop(L.cx, cy, L.kk));
      last = lp.outP;
      top = Math.min(top, cy - loopB * L.kk);
      bottom = Math.max(bottom, L.T);
    }
    const run = seg(last, E, undefined, dE);
    tally(run, t);
    if (!t.ok || flatRun(run) > flatLimit) return null;
    anchors.push(pt(E[0], E[1], dE));
    const all = settle(t);
    const behind = new Set<number>();
    t.blocks.forEach((b, id) => (id < 0 || b.behind) && behind.add(id));
    let loopHidden = 0;
    for (const lt of loopsT) loopHidden += settle(lt, behind).back / Math.max(1, lt.seen + lt.hidden);
    return { anchors, seen: t.seen + all.front, loopHidden, top, bottom, fronts: all.fronts };
  };

  // the rows a sweep can travel along: no words anywhere across them
  let free: number[] = [];
  let every: number[] = [];
  const rowsOf = () => {
    free = [];
    every = [];
    for (let y = Math.ceil(yMin + loopB * 0.7); y <= yMax; y += 12) {
      let ok = true;
      for (let x = 0; x <= W && ok; x += 8) if (g.at(x, y) & 1) ok = false;
      if (ok) free.push(y);
      every.push(y);
    }
  };
  rowsOf();

  const span = 2 * Math.max(a * Math.PI, loopB * 0.97) + w;
  const xs = Array.from({ length: phone ? 7 : 11 }, (_, i) => W * (0.16 + (0.68 * i) / ((phone ? 7 : 11) - 1)));
  type Cand = { anchors: Anchor[]; score: number; top: number; bottom: number; fronts: number[] };

  // every sweep along a free row T, with one or two swirls, entering and leaving a little above or below
  const sweepsIn = (lo: number, hi: number, target: number, wide = false): Cand | null => {
    // wide: any row, and entries and exits further above and below (for a section with no clear row across)
    const rows = (wide ? every : free).filter((y) => y >= lo && y <= hi);
    const ds = wide ? [-1.6, -0.8, 0, 0.8, 1.6] : [-0.7, 0, 0.7];
    if (!rows.length) return null;
    const step = wide ? 1 : Math.max(1, Math.round(rows.length / (phone ? 18 : 14)));
    let best: Cand | null = null;
    const two = !phone && W >= 2 * span + 6 * w;
    for (let ri = 0; ri < rows.length; ri += step) {
      const T = rows[ri];
      // single swirl, and (wide screens) a pair, the second one at another height
      const loopsList: L[][] = [];
      for (const cx of xs) {
        if (wide) {
          // (every row: skip swirls that cannot work before trying their ways in and out)
          const pre = tally(loopAt(cx, T - loopB * ks[0], ks[0]).pts, fresh());
          if (!pre.ok) continue;
        }
        loopsList.push([{ cx, T, kk: ks[0] }]);
      }
      if (two && !wide)
        for (const c1 of xs)
          for (const c2 of xs) {
            if (c2 - c1 < span + 2.5 * w) continue;
            for (const dT of [-0.9, 0, 0.9]) {
              const T2 = T + dT * loopB;
              if (!free.some((y) => Math.abs(y - T2) < 7)) continue;
              loopsList.push([
                { cx: c1, T, kk: ks[0] },
                { cx: c2, T: T2, kk: ks[1] },
              ]);
            }
          }
      for (const ls of loopsList) {
        for (const dA of ds)
          for (const dB of ds) {
            const yA = ls[0].T + dA * loopB;
            const yB = ls[ls.length - 1].T - dB * loopB;
            const r = build([-off, yA], ls, [W + off, yB]);
            // enough of it in sight to read as a ribbon, not a peek
            if (!r || r.seen < W * 0.7) continue;
            const score =
              (-r.seen / W) * 1.6 + // more ribbon in sight is better
              r.loopHidden * 6 + // a swirl should show, not sit behind a card
              (ls.length === 2 ? -3 : 0) + // more swirls where there is truly room
              (Math.abs(T - target) / Math.max(1, H)) * 4 +
              (dA !== 0 ? 0.3 : 0) +
              (dB !== 0 ? 0.3 : 0) -
              (Math.abs(dA + dB) > 1 ? 0.6 : 0); // a little S reads as a ribbon, not a rule
            if (!best || score < best.score) best = { anchors: r.anchors, score, top: r.top, bottom: r.bottom, fronts: r.fronts };
          }
      }
    }
    return best;
  };

  // a sweep with one end tucked behind the section's biggest block (start: it comes out from behind it and runs off the
  // right edge; end: it comes in off the left edge and goes behind it), its swirl in the open beside or below
  const bySize = soft.map((_, i) => i).sort((p, q) => soft[q].w * soft[q].h - soft[p].w * soft[p].h);
  // (round 5: behind any of the three biggest blocks, with its swirl between lo and hi)
  const tucked = (which: "start" | "end", target: number, rank = 0, lo = 0, hi = H): Cand | null => {
    const B = soft[bySize[rank]];
    if (!B || Math.min(B.w, B.h) < 4 * w) return null;
    shield = { x: B.x + B.w * 0.15, y: B.y + B.h * 0.15, w: B.w * 0.7, h: B.h * 0.7 };
    const inner: Pt[] = [];
    for (const fx of [0.35, 0.5, 0.65])
      for (const fy of [0.4, 0.55, 0.7]) {
        const p: Pt = [B.x + B.w * fx, B.y + B.h * fy];
        if ((at(p[0], p[1]) & 3) === 2) inner.push(p);
      }
    const kks = [0.55, 0.7, ks[0]];
    const cxs = Array.from({ length: 15 }, (_, i) => W * (0.06 + (0.9 * i) / 14));
    let best: Cand | null = null;
    for (let T = Math.ceil(Math.max(yMin + loopB * 0.5, lo)); T <= Math.min(yMax, hi); T += 12)
      for (const cx of cxs)
        for (const kk of kks) {
          const cy = T - loopB * kk;
          const lp = loopAt(cx, cy, kk);
          const pre = tally(lp.pts, fresh());
          if (!pre.ok || settle(pre).back > (pre.seen + pre.hidden) * 0.55) continue;
          for (const P of inner)
            for (const dir of TUCK_DIRS) {
            // the hidden end leaves (or goes in) level, or down or up out of the block's bottom or top edge
            const dy = which === "start" ? lp.inP[1] - P[1] : P[1] - lp.outP[1];
            const dx = which === "start" ? lp.inP[0] - P[0] : P[0] - lp.outP[0];
            // (a slanting end needs room to turn level, or the ribbon folds)
            if (typeof dir === "string" ? dx < 2 * w : dir[1] * dy < 2 * w || dx < Math.max(1.5 * w, 0.6 * Math.abs(dy))) continue;
            for (const d of [-1.6, -0.8, 0, 0.8, 1.6]) {
              const edge: Pt = which === "start" ? [W + off, T + d * loopB] : [-off, T + d * loopB];
              const r = which === "start" ? build(P, [{ cx, T, kk }], edge, dir) : build(edge, [{ cx, T, kk }], P, undefined, dir);
              if (!r || r.seen < W * (phone ? 0.5 : 0.2)) continue;
              const score = (-r.seen / W) * 1.6 + r.loopHidden * 4 + (Math.abs(T - target) / Math.max(1, H)) * 3 + (d !== 0 ? 0.2 : 0);
              if (!best || score < best.score) best = { anchors: r.anchors, score, top: r.top, bottom: r.bottom, fronts: r.fronts };
            }
          }
        }
    shield = null;
    return best;
  };

  const [c0, c1] = opts.colors ?? [JOINS[k], JOINS[k + 1]];
  const tall = !opts.tuck && H > Math.max(1.7 * vh, phone ? 1500 : 1600);
  const targets = opts.target ?? [0.7, 0.4, 0.82, 0.55, 0.3, 0.65][k % 6];
  const [blo, bhi] = opts.band ? [opts.band[0] * H, opts.band[1] * H] : [0, H];
  const got: (Cand & { front?: boolean })[] = [];
  if (tall) {
    // two sweeps: one in each half
    const first = sweepsIn(0, H * 0.5, H * 0.25);
    const lo2 = first ? first.bottom + loopB * 2.4 : H * 0.5;
    const second = sweepsIn(Math.max(lo2, H * 0.5), H, H * 0.78);
    if (first) got.push(first);
    if (second) got.push(second);
  }
  // Round 5: a sweep that comes in from one side of the screen and goes back out the same side, for a section whose
  // other side is full of words. From the right: in along an upper run, round a turn, then left to right along a lower
  // run with its swirl, out again. From the left: in with its swirl along an upper run, round a turn, back out along a
  // lower run. Both ends off the screen, as always.
  const hairpin = (side: "left" | "right", target: number, lo = 0, hi = H): Cand | null => {
    let best: Cand | null = null;
    const kk = ks[0];
    const lh = 2 * loopB * kk;
    const reach = (y: number, x0: number, x1: number) => {
      for (let x = Math.max(0, x0); x <= Math.min(W, x1); x += 8) if (g.at(x, y) & 1) return false;
      return true;
    };
    const top = Math.max(yMin, lo);
    const bot = Math.min(yMax, hi);
    const fxs = Array.from({ length: phone ? 6 : 9 }, (_, i) => 0.1 + (0.8 * i) / ((phone ? 6 : 9) - 1));
    for (let U = top + (side === "left" ? lh : 0); U <= bot; U += 16) {
      const gaps = side === "right" ? [lh + 1.4 * w, lh + 2.4 * w, lh + 3.6 * w] : [2.4 * w, 3.6 * w, 5 * w];
      for (const dd of gaps) {
        const D = U + dd;
        if (D > bot) continue;
        const half = dd / 2;
        for (const ft of fxs) {
          const xt = W * ft; // where it turns
          // the run along the edge side must be clear from the edge to the turn
          if (side === "right" ? !reach(U, xt, W) : !reach(D, 0, xt)) continue;
          for (const fl of [0.25, 0.5, 0.75]) {
            // the swirl: on the run that travels left to right, between the turn and the edge
            const room = side === "right" ? [xt + half + loopB, W - loopB * 0.6] : [loopB * 0.6, xt - half - loopB];
            if (room[1] <= room[0]) continue;
            const cx = room[0] + (room[1] - room[0]) * fl;
            const T = side === "right" ? D : U;
            const lp = loopAt(cx, T - loopB * kk, kk);
            const lt = tally(lp.pts, fresh());
            if (!lt.ok) continue;
            const anchors: Anchor[] =
              side === "right"
                ? [pt(W + off, U, [-1, 0]), pt(xt, (U + D) / 2, "v"), loop(cx, T - loopB * kk, kk), pt(W + off, D)]
                : [pt(-off, U), loop(cx, T - loopB * kk, kk), pt(xt, (U + D) / 2, "v"), pt(-off, D, [-1, 0])];
            const pts = centreline(anchors, a, loopB);
            const t = tally(pts, fresh());
            if (!t.ok || flatRun(pts) > flatLimit) continue;
            const st = settle(t);
            const seen = t.seen + st.front;
            if (seen < W * (phone ? 0.45 : 0.25)) continue;
            const behind = new Set<number>();
            t.blocks.forEach((b, id) => (id < 0 || b.behind) && behind.add(id));
            const loopHidden = settle(lt, behind).back / Math.max(1, lt.seen + lt.hidden);
            const mid = (U + D) / 2;
            const score = (-seen / W) * 1.6 + loopHidden * 6 + (Math.abs(mid - target) / Math.max(1, H)) * 3 + 0.4;
            if (!best || score < best.score) best = { anchors, score, top: Math.min(U, T - lh), bottom: D, fronts: st.fronts };
          }
        }
      }
    }
    return best;
  };
  const hairpinAny = (target: number, lo = 0, hi = H) => {
    const r = hairpin("right", target, lo, hi);
    const l = hairpin("left", target, lo, hi);
    return r && l ? (r.score <= l.score ? r : l) : r ?? l;
  };
  const tuckAny = (which: "start" | "end", target: number, lo = 0, hi = H) => {
    for (let r = 0; r < Math.min(3, soft.length); r++) {
      const c = tucked(which, target, r, lo, hi);
      if (c && c.top >= lo - 1 && c.bottom <= hi + 1) return c;
    }
    return null;
  };
  if (!got.length) {
    // the first that works: tucked behind the photo (the hero), across a clear row, across any row, then tucked at
    // either end behind one of the biggest blocks
    // (a piece with a `band` keeps its swirl's foot inside it; its ends may come from outside, from behind a block)
    const tg = opts.band ? blo + (bhi - blo) * targets : H * targets;
    const one =
      (opts.tuck ? tucked(opts.tuck, tg, 0, blo, bhi) : null) ??
      sweepsIn(blo, bhi, tg) ??
      sweepsIn(blo, bhi, tg, true) ??
      tuckAny("end", tg, blo, bhi) ??
      tuckAny("start", tg, blo, bhi) ??
      hairpinAny(tg, blo, bhi);
    if (one) got.push(one);
  }

  // Round 5 (Simone: "lots more of ribbons ... some of them going in front"): more sweeps, in the height the sweeps so
  // far leave free: about one for every 0.7 of a screen, at most 3. Each may pass in front of colour blocks (above), or,
  // failing that, lie wholly in front of the content (crossing blocks, cards and fields, but never a word, a number, a
  // photo, a logo or a button; see `front` in obstacles).
  const want = Math.min(3, Math.max(1, Math.round(H / (vh * (phone ? 0.95 : 0.7)))));
  const gBack = g;
  const rowsBack: [number[], number[]] = [free, every];
  let gFront: Grid | null = null;
  let rowsFront: [number[], number[]] | null = null;
  const useBack = () => {
    g = gBack;
    [free, every] = rowsBack;
  };
  const useFront = () => {
    if (!gFront) {
      g = gFront = new Grid(W, H, front, [], w / 2 + pad);
      rowsOf();
      rowsFront = [free, every];
    }
    g = gFront;
    [free, every] = rowsFront!;
  };
  const gap = loopB * 0.5;
  for (let n = got.length; n < want; n++) {
    // the free bands between the sweeps so far, tallest first
    const taken = got.map((c) => [c.top - gap - loopB * 0.4, c.bottom + gap + loopB * 0.4] as const).sort((p, q) => p[0] - q[0]);
    const bands: [number, number][] = [];
    let y = blo;
    for (const [t, bt] of taken) {
      if (Math.min(t, bhi) > y) bands.push([y, Math.min(t, bhi)]);
      y = Math.max(y, bt);
    }
    if (y < bhi) bands.push([y, bhi]);
    bands.sort((p, q) => q[1] - q[0] - (p[1] - p[0]));
    let added = false;
    for (const [lo, hi] of bands) {
      if (hi - lo < loopB * 3) continue;
      // rows (a swirl's foot) far enough inside the band for the whole swirl to stay in it
      const lo2 = lo + loopB * 2.1;
      const hi2 = hi - loopB * 0.9;
      if (hi2 <= lo2) continue;
      const mid = (lo2 + hi2) / 2;
      const inBand = (c: Cand | null) => (c && c.top >= lo - 1 && c.bottom <= hi + 1 ? c : null);
      useBack();
      let c =
        inBand(sweepsIn(lo2, hi2, mid)) ??
        inBand(sweepsIn(lo2, hi2, mid, true)) ??
        tuckAny("end", mid, lo2, hi2) ??
        tuckAny("start", mid, lo2, hi2) ??
        inBand(hairpinAny(mid, lo + loopB * 0.3, hi - loopB * 0.3));
      let whole = false;
      if (!c && opts.front !== false && front.length) {
        useFront();
        c = inBand(sweepsIn(lo2, hi2, mid)) ?? inBand(sweepsIn(lo2, hi2, mid, true));
        whole = !!c;
      }
      if (c) {
        got.push(whole ? { ...c, front: true } : c);
        added = true;
        break;
      }
    }
    if (!added) break;
  }
  useBack();

  // colours: top to bottom, from the piece's first colour to its last, each sweep handing over to the next
  got.sort((p, q) => p.top - q.top);
  const mid = ribbonMid(c0, c1);
  const stops = got.length === 1 ? [c0, c1] : got.length === 2 ? [c0, mid, c1] : [c0, mid, c1, c0];
  return got.map((c, i) => ({
    anchors: c.anchors,
    colors: [stops[i], stops[i + 1]] as const,
    loopA: a,
    loopB,
    front: c.front,
    // (a piece kept behind its content, `front: false`, gets no copies in front of its blocks either)
    frontRects: c.front || opts.front === false ? undefined : c.fronts.map((id) => soft[id]).filter(Boolean),
  }));
}
