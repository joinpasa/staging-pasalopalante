import { useEffect, useMemo, useRef, useState } from "react";
import Ribbon, { thickness } from "@/components/brand/Ribbon";
import { RIBBON_COLOURS, centreline, loop, openLoop, pt, type Anchor, type AnchorDir, type Pt } from "@/lib/ribbon";
import { ribbonMid } from "@/lib/ribbon3d/geometry";

/*
 * The homepage's background ribbon (Simone, 10 Dec 2026: "just make it so the ribbons are like wrapping around stuff,
 * maybe left to right, even just in the background of the whole site, just ribbons there and stuff and swirls";
 * "MORE SWIRLS AND RIBBONS that are always connected end to end like more more"). Same method as /meditation-day
 * (redesign/meditation/Thread.tsx), a little more generous.
 *
 * Every section has one piece, a layer behind all of its content (<ThreadPiece k={n} /> inside the section):
 * - each sweep comes in from beyond the left edge of the screen, crosses the section left to right with one or two
 *   open swirls, and runs off beyond the right edge. So no end of a ribbon is ever on screen: no tapered tips at all;
 * - it goes where the section is clear: the empty space between words and blocks, or behind a block that has a solid
 *   colour of its own (a card, a photo, a button, the form), going in on one side and coming out of the other like
 *   ribbon round a present. It is never behind words set on the section's field, never in front of anything (it is
 *   behind all content), never cut by the section's top or bottom edge, never down the side of the screen;
 * - the swirls vary from section to section (size, how round, how high), and a tall section gets two sweeps;
 * - the pieces read as one ribbon weaving in and out of the screen: each leaves in the colour the next one comes in
 *   with (JOINS), and every colour stands out from the field it crosses.
 * The piece measures its section (words, photos, cards) and re-plans when the section changes size. Phones and small
 * tablets get the flat ribbon; 3D satin (look B) elsewhere. If a section has no clear way across, it has no ribbon.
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
const PIECE: Record<number, { tuck?: "start"; flatMax?: number; target?: number }> = {
  0: { tuck: "start", flatMax: 0.34 },
  1: { target: 0.82 },
  2: { flatMax: 0.34 },
  4: { flatMax: 0.34 },
  10: { flatMax: 0.34 },
};

/** The ribbon's width on screen, by viewport width: thick, inside the engine's rule for each screen. */
export function threadWidth(vw: number): number {
  const asked = vw < 640 ? 26 : vw < 1024 ? 36 : vw < 1100 ? 44 : vw < 1600 ? 56 : 64;
  const [lo, hi] = thickness(vw);
  return Math.min(hi, Math.max(lo, asked));
}

type Box = { x: number; y: number; w: number; h: number };

const MEDIA = "img,video,picture,iframe,canvas:not([data-ribbon]),input,select,textarea,button,[data-thread-avoid]";

/**
 * What the ribbon must keep clear of, in the host's px, where things will rest (an element still rising or sliding in
 * is measured without its translation). `hard`: words set on the section's field, line by line, which the ribbon must
 * never go behind. `soft`: photos, video, buttons and any card or block with a solid colour of its own, which the
 * ribbon may pass behind.
 */
function obstacles(host: HTMLElement, own: HTMLElement | null, big: number, scope?: string, all?: boolean): { hard: Box[]; soft: Box[] } {
  const s = host.getBoundingClientRect();
  const area = s.width * s.height;
  const hard: Box[] = [];
  const soft: Box[] = [];
  const add = (list: Box[], r: { left: number; top: number; right: number; bottom: number; width: number; height: number }) => {
    if (r.width < 2 || r.height < 2) return;
    const x0 = Math.max(-200, r.left - s.left);
    const y0 = Math.max(-200, r.top - s.top);
    const x1 = Math.min(s.width + 200, r.right - s.left);
    const y1 = Math.min(s.height + 200, r.bottom - s.top);
    if (x1 > x0 && y1 > y0) list.push({ x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) });
  };
  const skip = (el: Element) => (own && own.contains(el)) || !!el.closest("[data-ribbon],[data-thread-skip],[data-thread]");
  const shiftOf = new Map<Element, [number, number]>();
  const shift = (el: Element | null): [number, number] => {
    if (!el || el === host) return [0, 0];
    const known = shiftOf.get(el);
    if (known) return known;
    const cs = getComputedStyle(el);
    let tx = 0;
    let ty = 0;
    if (cs.transform && cs.transform !== "none") {
      const m = /matrix(3d)?\(([^)]+)\)/.exec(cs.transform);
      if (m) {
        const v = m[2].split(",").map(parseFloat);
        tx += m[1] ? v[12] : v[4];
        ty += m[1] ? v[13] : v[5];
      }
    }
    if (cs.translate && cs.translate !== "none") {
      const [a, b] = cs.translate.split(" ");
      tx += parseFloat(a) || 0;
      ty += parseFloat(b) || 0;
    }
    const up = shift(el.parentElement);
    const v: [number, number] = [tx + up[0], ty + up[1]];
    shiftOf.set(el, v);
    return v;
  };
  const rest = (r: DOMRect, el: Element) => {
    const [tx, ty] = shift(el);
    return { left: r.left - tx, right: r.right - tx, top: r.top - ty, bottom: r.bottom - ty, width: r.width, height: r.height };
  };
  const blockOf = new Map<Element, boolean>();
  // a block of its own: media, or a solid colour of its own painted above the ribbon (a colour field under the
  // ribbon, like FieldWipe at -z-10, is not one)
  const isBlock = (el: Element | null): boolean => {
    if (!el || el === host) return false;
    const known = blockOf.get(el);
    if (known !== undefined) return known;
    let v = el.matches(MEDIA);
    if (!v) {
      const cs = getComputedStyle(el);
      const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
      const parts = m ? m[1].split(",") : [];
      const alpha = m ? (parts.length > 3 ? parseFloat(parts[3]) : 1) : 0;
      const z = parseInt(cs.zIndex, 10);
      const under = cs.position !== "static" && Number.isFinite(z) && z <= -6;
      const r = el.getBoundingClientRect();
      v = !under && (alpha > 0.85 || cs.backgroundImage !== "none") && r.width * r.height > 0 && r.width * r.height < area * 0.85;
    }
    v = v || isBlock(el.parentElement);
    blockOf.set(el, v);
    return v;
  };
  // scope: only these parts of the host count (e.g. the story's white chapters); all: hidden ones too (they show later)
  const els = scope
    ? Array.from(host.querySelectorAll<HTMLElement>(scope)).flatMap((r) => [r, ...Array.from(r.querySelectorAll<HTMLElement>("*"))])
    : Array.from(host.querySelectorAll<HTMLElement>("*"));
  const moving = new Set<Element>();
  els.forEach((el) => {
    if (skip(el)) return;
    if (el.parentElement && moving.has(el.parentElement)) return moving.add(el), undefined;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || (!all && cs.visibility === "hidden")) return;
    // a block that sticks while the page scrolls (data-thread-avoid-sticky) slides over the ribbon, so the ribbon can't
    // hide behind it: kept clear of where it starts, like words
    if (cs.position === "sticky" && el.matches("[data-thread-avoid-sticky]")) {
      moving.add(el);
      return add(hard, rest(el.getBoundingClientRect(), el));
    }
    const selfBlock = el.matches(MEDIA) || (isBlock(el) && !isBlock(el.parentElement));
    if (selfBlock) {
      // only big blocks (cards, photos, colour blocks, the form) hide the ribbon well: behind a row of small things
      // (logos, chips, small buttons) it would show between them as a stripe, so those count as words
      const r = rest(el.getBoundingClientRect(), el);
      // (data-thread-avoid: always kept clear of, whatever its size)
      return add(Math.min(r.width, r.height) >= big && !el.matches("[data-thread-avoid]") ? soft : hard, r);
    }
    if (isBlock(el)) return;
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType !== 3 || !node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of Array.from(range.getClientRects())) add(hard, rest(r, el));
    }
  });
  return { hard, soft };
}

/** Where the ribbon's centre may not go (1: words, grown by half the ribbon and a margin; 2: a block it passes behind). */
class Grid {
  readonly c = 8;
  readonly cols: number;
  readonly rows: number;
  readonly v: Uint8Array;
  constructor(readonly W: number, readonly H: number, hard: Box[], soft: Box[], r: number) {
    this.cols = Math.ceil(W / this.c) + 1;
    this.rows = Math.ceil(H / this.c) + 1;
    this.v = new Uint8Array(this.cols * this.rows);
    const paint = (b: Box, grow: number, val: number) => {
      const x0 = Math.max(0, Math.floor((b.x - grow) / this.c));
      const x1 = Math.min(this.cols - 1, Math.floor((b.x + b.w + grow) / this.c));
      const y0 = Math.max(0, Math.floor((b.y - grow) / this.c));
      const y1 = Math.min(this.rows - 1, Math.floor((b.y + b.h + grow) / this.c));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.v[y * this.cols + x] |= val;
    };
    soft.forEach((b) => paint(b, -6, 2));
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
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** How a tucked end leaves or enters its block: level, or slanting down or up through its bottom or top edge. */
const TUCK_DIRS: AnchorDir[] = ["h", [0.42, 0.91], [0.42, -0.91]];

/** One sweep: its anchors and colours. */
export interface Sweep {
  anchors: Anchor[];
  colors: readonly [string, string];
  loopA: number;
  loopB: number;
}

interface Tally {
  ok: boolean;
  seen: number;
  hidden: number;
}

/** Plan a piece's sweeps across a section W x H (px), keeping clear of `hard` words. */
function planPiece(k: number, W: number, H: number, vw: number, vh: number, hard: Box[], soft: Box[]): Sweep[] {
  const w = threadWidth(vw);
  const pad = Math.max(12, w * 0.3); // at least 12px of air round words (phones)
  const g = new Grid(W, H, hard, soft, w / 2 + pad);
  const off = 3 * w;
  const phone = vw < 640;
  // the swirls vary from piece to piece: size and roundness
  const b = w * [2.7, 3.1, 2.85, 3.35][k % 4];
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
  const at = (x: number, y: number) =>
    shield && x > shield.x && x < shield.x + shield.w && y > shield.y && y < shield.y + shield.h ? 2 : g.at(x, y);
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
        if (v & 2) t.hidden += d;
        else t.seen += d;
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
      const shows = x1 > 0 && x1 < W && !(g.at(x1, y1) & 2);
      if (shows && dx > 0 && Math.abs(y1 - y0) < 0.1 * dx) most = Math.max(most, (run += dx));
      else run = 0;
    }
    return most;
  };
  type L = { cx: number; T: number; kk: number };
  type Built = { anchors: Anchor[]; seen: number; loopHidden: number; top: number; bottom: number };
  // a sweep from S through its swirls to E: null if it touches words, leaves the section or runs flat too long
  const build = (S: Pt, ls: L[], E: Pt, dS?: AnchorDir, dE?: AnchorDir): Built | null => {
    const t: Tally = { ok: true, seen: 0, hidden: 0 };
    let last = S;
    let loopHidden = 0;
    const anchors: Anchor[] = [pt(S[0], S[1], dS)];
    let top = Math.min(S[1], E[1]);
    let bottom = Math.max(S[1], E[1]);
    for (const L of ls) {
      const cy = L.T - loopB * L.kk;
      const lp = loopAt(L.cx, cy, L.kk);
      const run = last === S ? seg(S, lp.inP, dS) : seg(last, lp.inP);
      tally(run, t);
      if (!t.ok || flatRun(run) > flatLimit) return null;
      const h0 = t.hidden;
      const s0 = t.seen;
      tally(lp.pts, t);
      if (!t.ok) return null;
      loopHidden += (t.hidden - h0) / Math.max(1, t.hidden - h0 + t.seen - s0);
      anchors.push(loop(L.cx, cy, L.kk));
      last = lp.outP;
      top = Math.min(top, cy - loopB * L.kk);
      bottom = Math.max(bottom, L.T);
    }
    const run = seg(last, E, undefined, dE);
    tally(run, t);
    if (!t.ok || flatRun(run) > flatLimit) return null;
    anchors.push(pt(E[0], E[1], dE));
    return { anchors, seen: t.seen, loopHidden, top, bottom };
  };

  // the rows a sweep can travel along: no words anywhere across them
  const free: number[] = [];
  const every: number[] = [];
  for (let y = Math.ceil(yMin + loopB * 0.7); y <= yMax; y += 12) {
    let ok = true;
    for (let x = 0; x <= W && ok; x += 8) if (g.at(x, y) & 1) ok = false;
    if (ok) free.push(y);
    every.push(y);
  }

  const span = 2 * Math.max(a * Math.PI, loopB * 0.97) + w;
  const xs = Array.from({ length: phone ? 7 : 11 }, (_, i) => W * (0.16 + (0.68 * i) / ((phone ? 7 : 11) - 1)));
  type Cand = { anchors: Anchor[]; score: number; top: number; bottom: number };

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
          const pre: Tally = { ok: true, seen: 0, hidden: 0 };
          tally(loopAt(cx, T - loopB * ks[0], ks[0]).pts, pre);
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
            if (!best || score < best.score) best = { anchors: r.anchors, score, top: r.top, bottom: r.bottom };
          }
      }
    }
    return best;
  };

  // a sweep with one end tucked behind the section's biggest block (start: it comes out from behind it and runs off the
  // right edge; end: it comes in off the left edge and goes behind it), its swirl in the open beside or below
  const tucked = (which: "start" | "end", target: number): Cand | null => {
    const B = [...soft].sort((p, q) => q.w * q.h - p.w * p.h)[0];
    if (!B || Math.min(B.w, B.h) < 4 * w) return null;
    shield = { x: B.x + B.w * 0.15, y: B.y + B.h * 0.15, w: B.w * 0.7, h: B.h * 0.7 };
    const inner: Pt[] = [];
    for (const fx of [0.35, 0.5, 0.65])
      for (const fy of [0.4, 0.55, 0.7]) {
        const p: Pt = [B.x + B.w * fx, B.y + B.h * fy];
        if (at(p[0], p[1]) === 2) inner.push(p);
      }
    const kks = [0.55, 0.7, ks[0]];
    const cxs = Array.from({ length: 15 }, (_, i) => W * (0.06 + (0.9 * i) / 14));
    let best: Cand | null = null;
    for (let T = Math.ceil(yMin + loopB * 0.5); T <= yMax; T += 12)
      for (const cx of cxs)
        for (const kk of kks) {
          const cy = T - loopB * kk;
          const lp = loopAt(cx, cy, kk);
          const pre: Tally = { ok: true, seen: 0, hidden: 0 };
          tally(lp.pts, pre);
          if (!pre.ok || pre.hidden > (pre.seen + pre.hidden) * 0.55) continue;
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
              if (!best || score < best.score) best = { anchors: r.anchors, score, top: r.top, bottom: r.bottom };
            }
          }
        }
    shield = null;
    return best;
  };

  const c0 = JOINS[k];
  const c1 = JOINS[k + 1];
  const tall = !opts.tuck && H > Math.max(1.7 * vh, phone ? 1500 : 1600);
  const targets = opts.target ?? [0.7, 0.4, 0.82, 0.55, 0.3, 0.65][k % 6];
  const out: Sweep[] = [];
  if (tall) {
    // two sweeps: one in each half, handing over in the colour between
    const mid = ribbonMid(c0, c1);
    const first = sweepsIn(0, H * 0.5, H * 0.25);
    const lo2 = first ? first.bottom + loopB * 2.4 : H * 0.5;
    const second = sweepsIn(Math.max(lo2, H * 0.5), H, H * 0.78);
    if (first && second) {
      out.push({ anchors: first.anchors, colors: [c0, mid], loopA: a, loopB });
      out.push({ anchors: second.anchors, colors: [mid, c1], loopA: a, loopB });
      return out;
    }
    const one = first ?? second;
    if (one) return [{ anchors: one.anchors, colors: [c0, c1], loopA: a, loopB }];
  }
  // the first that works: tucked behind the photo (the hero), across a clear row, across any row, then tucked at
  // either end behind the biggest block
  const one =
    (opts.tuck ? tucked(opts.tuck, H * targets) : null) ??
    sweepsIn(0, H, H * targets) ??
    sweepsIn(0, H, H * targets, true) ??
    tucked("end", H * targets) ??
    tucked("start", H * targets);
  return one ? [{ anchors: one.anchors, colors: [c0, c1], loopA: a, loopB }] : [];
}

export interface ThreadPieceProps {
  /** which piece, top to bottom (0 = hero): sets its colours and its swirls' size */
  k: number;
  /** stacking: default just above the section's colour field (FieldWipe is -z-10) and behind its content */
  className?: string;
  /** only what matches this selector counts as words and blocks (e.g. the pinned story's white chapters) */
  scope?: string;
  /** count hidden words too (chapters that show later in a pinned stage) */
  all?: boolean;
}

/**
 * One piece of the homepage's background ribbon. Put it inside the section (or a sticky stage), which must be
 * `relative isolate` so the piece sits behind the content and in front of the section's colour field. Decorative:
 * aria-hidden, no pointer events, cut to the section's box (it never reaches its edges except off the screen's sides).
 */
export function ThreadPiece({ k, className = "-z-[5]", scope, all }: ThreadPieceProps) {
  const own = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<{ key: string; W: number; H: number; w: number; sweeps: Sweep[] } | null>(null);
  useEffect(() => {
    const el = own.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    let t = 0;
    let lastKey = "";
    const measure = () => {
      const W = Math.round(host.clientWidth);
      const H = Math.round(host.clientHeight);
      if (W < 1 || H < 1) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { hard, soft } = obstacles(host, el, threadWidth(vw) * 3.2, scope, all);
      const key = JSON.stringify([W, H, vw, hard, soft]);
      if (key === lastKey) return;
      lastKey = key;
      const sweeps = planPiece(k, W, H, vw, vh, hard, soft);
      if (import.meta.env.DEV) ((window as unknown as { __pieces?: Record<number, unknown> }).__pieces ??= {})[k] = { W, H, hard, soft, sweeps };
      setPlan({ key, W, H, w: threadWidth(vw), sweeps });
    };
    const soon = () => {
      window.clearTimeout(t);
      t = window.setTimeout(measure, 150);
    };
    measure();
    const ro = new ResizeObserver(soon);
    ro.observe(host);
    // words and pictures can settle without the section changing size (fonts, images, things rising in)
    const again = [900, 2400].map((ms) => window.setTimeout(measure, ms));
    document.fonts?.ready.then(soon);
    window.addEventListener("resize", soon);
    // lazy pictures (logos, posters) take their width only when they load, often after the timers above
    host.addEventListener("load", soon, true);
    return () => {
      host.removeEventListener("load", soon, true);
      ro.disconnect();
      window.clearTimeout(t);
      again.forEach(clearTimeout);
      window.removeEventListener("resize", soon);
    };
  }, [k, scope, all]);
  const [vw, setVw] = useState(() => (typeof window === "undefined" ? 1440 : window.innerWidth));
  useEffect(() => {
    const on = () => setVw(window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const satin = useMemo(() => ({ twists: [] as number[] }), []);

  return (
    <div ref={own} aria-hidden="true" data-thread={k} className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {plan &&
        plan.sweeps.map((s, i) => (
          <Ribbon
            key={i}
            anchors={s.anchors}
            width={plan.W}
            height={plan.H}
            preserveAspectRatio="none"
            engine={vw < 768 ? "svg" : "auto"}
            px={plan.w}
            pxSmall={plan.w}
            wmax={plan.w}
            wmin={plan.w * 0.84}
            loopA={s.loopA}
            loopB={s.loopB}
            // both ends lie beyond the screen's edges, cut square: no tip anywhere
            capStart
            capEnd
            colors={s.colors}
            draw={false}
            glint={false}
            drift={false}
            twists="none"
            satin={satin}
            viewAmount={0}
            className="absolute inset-0 h-full w-full overflow-visible"
          />
        ))}
    </div>
  );
}
