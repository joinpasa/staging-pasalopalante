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
  2: { flatMax: 0.34 },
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
type Box = { x: number; y: number; w: number; h: number; m?: 1 };

const MEDIA = "img,video,picture,iframe,canvas:not([data-ribbon]),input,select,textarea,button,[data-thread-avoid],.roll";
/** kept clear of whatever its size: marked ones, and rolling numbers (their digits are drawn, not text, see RollingNumber) */
const AVOID = "[data-thread-avoid],.roll";
/** what a ribbon in front of the content may never cover (round 5): photos, video, the globe, logos, icons, buttons,
 * form fields, numbers and marked things; words are added line by line */
const NEVER = "img,video,picture,iframe,canvas:not([data-ribbon]),input,select,textarea,button,a[class*='btn'],[data-thread-avoid],[data-thread-behind],.roll";
/**
 * (10 Dec, additive) a picture made of many small pieces (the ripple's rings of photos) that the ribbon may pass behind,
 * showing between the pieces, but never in front of; whatever is inside it is not measured on its own
 */
const BEHIND = "[data-thread-behind]";

/**
 * What the ribbon must keep clear of, in the host's px, where things will rest (an element still rising or sliding in
 * is measured without its translation). `hard`: words set on the section's field, line by line, which the ribbon must
 * never go behind. `soft`: photos, video, buttons and any card or block with a solid colour of its own, which the
 * ribbon may pass behind.
 */
function obstacles(host: HTMLElement, own: HTMLElement | null, big: number, scope?: string, all?: boolean): { hard: Box[]; soft: Box[]; front: Box[] } {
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
  const skip = (el: Element) => (own && own.contains(el)) || !!el.closest("[data-ribbon],[data-thread-skip],[data-thread],[data-thread-front]");
  // Round 5: only a transform set on the element itself (style="..."), which is how the scroll and entrance animations
  // move things, counts as movement; a transform from a class (centring with -translate-x-1/2, a tilted tag) is where
  // the thing rests, so it stays in
  const inline = (el: Element) => {
    const st = (el as HTMLElement).style;
    if (!st) return false;
    for (const p of ["transform", "translate", "scale", "rotate"]) {
      const v = st.getPropertyValue(p);
      if (v && v !== "none") return true;
    }
    return false;
  };
  const matOf = (el: Element): number[] | null => {
    const m = /matrix(3d)?\(([^)]+)\)/.exec(getComputedStyle(el).transform);
    if (!m) return null;
    const v = m[2].split(",").map(parseFloat);
    return m[1] ? [v[0], v[1], v[4], v[5], v[12], v[13]] : v;
  };
  // an element an animation scales or turns (e.g. the date's disc rolling in): measured as one box where it will rest
  const warpOf = new Map<Element, Element | null>();
  const warp = (el: Element | null): Element | null => {
    if (!el || el === host) return null;
    const known = warpOf.get(el);
    if (known !== undefined) return known;
    let v: Element | null = null;
    if (inline(el)) {
      const m = matOf(el);
      if (m && (Math.abs(m[0] - 1) > 0.01 || Math.abs(m[1]) > 0.01 || Math.abs(m[2]) > 0.01 || Math.abs(m[3] - 1) > 0.01)) v = el;
    }
    v ??= warp(el.parentElement);
    warpOf.set(el, v);
    return v;
  };
  const shiftOf = new Map<Element, [number, number]>();
  const shift = (el: Element | null): [number, number] => {
    if (!el || el === host) return [0, 0];
    const known = shiftOf.get(el);
    if (known) return known;
    const cs = getComputedStyle(el);
    let tx = 0;
    let ty = 0;
    if (!inline(el)) {
      // (not moving)
    } else if (cs.transform && cs.transform !== "none") {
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

  type R = { left: number; top: number; right: number; bottom: number; width: number; height: number };
  // a warped element's box at rest: its centre less its own and its parents' movement, its untransformed size
  const restWarp = (el: Element): R => {
    const r = el.getBoundingClientRect();
    const m = matOf(el) ?? [1, 0, 0, 1, 0, 0];
    const [ux, uy] = shift(el.parentElement);
    const cx = r.left + r.width / 2 - m[4] - ux;
    const cy = r.top + r.height / 2 - m[5] - uy;
    const w0 = (el as HTMLElement).offsetWidth ?? r.width;
    const h0 = (el as HTMLElement).offsetHeight ?? r.height;
    return { left: cx - w0 / 2, right: cx + w0 / 2, top: cy - h0 / 2, bottom: cy + h0 / 2, width: w0, height: h0 };
  };
  // something inside a warped element, mapped back to where it will rest (the warp undone about the element's centre)
  const restIn = (wp: Element, q: DOMRect): R => {
    const r = wp.getBoundingClientRect();
    const m = matOf(wp) ?? [1, 0, 0, 1, 0, 0];
    const home = restWarp(wp);
    const det = m[0] * m[3] - m[1] * m[2] || 1;
    const ccx = r.left + r.width / 2;
    const ccy = r.top + r.height / 2;
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [px, py] of [[q.left, q.top], [q.right, q.top], [q.left, q.bottom], [q.right, q.bottom]]) {
      const dx = px - ccx;
      const dy = py - ccy;
      xs.push(home.left + home.width / 2 + (m[3] * dx - m[2] * dy) / det);
      ys.push(home.top + home.height / 2 + (-m[1] * dx + m[0] * dy) / det);
    }
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const right = Math.max(...xs);
    const bottom = Math.max(...ys);
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };
  // where a box will rest: its movement taken off; inside something scaled or turned, that undone as well
  const rest = (r: DOMRect, el: Element): R => {
    const wp = warp(el);
    if (wp) return el === wp ? restWarp(el) : restIn(wp, r);
    const [tx, ty] = shift(el);
    return { left: r.left - tx, right: r.right - tx, top: r.top - ty, bottom: r.bottom - ty, width: r.width, height: r.height };
  };
  // a sticky block's box where it starts, whatever the scroll (measured for a moment as an ordinary block)
  const unstuck = (el: Element) => {
    const st = (el as HTMLElement).style;
    const was = st.position;
    st.position = "relative";
    const r = el.getBoundingClientRect();
    st.position = was;
    return r;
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
      return add(hard, rest(unstuck(el), el));
    }
    // (see-through: the ribbon behind it shows between its pieces, so behind the content it is open field, where a
    // swirl may lie and no end may hide; in front of the content it is never crossed, see NEVER)
    if (el.matches(BEHIND)) return moving.add(el), undefined;

    const selfBlock = el.matches(MEDIA) || (isBlock(el) && !isBlock(el.parentElement));
    if (selfBlock) {
      // only big blocks (cards, photos, colour blocks, the form) hide the ribbon well: behind a row of small things
      // (logos, chips, small buttons) it would show between them as a stripe, so those count as words
      const r = rest(el.getBoundingClientRect(), el);
      // (data-thread-avoid: always kept clear of, whatever its size)
      const isSoft = Math.min(r.width, r.height) >= big && !el.matches(AVOID);
      add(isSoft ? soft : hard, r);
      // (round 5: a ribbon may pass in front of a colour block or card, never in front of a picture or a control)
      const scs = getComputedStyle(el);
      // (a round block, or one with an animation of its own, only behind: a copy cut to its box would show a corner)
      const round = parseFloat(scs.borderTopLeftRadius) >= 0.3 * Math.min(r.width, r.height);
      if (isSoft && (el.matches(MEDIA) || /url\(/.test(scs.backgroundImage) || round || scs.animationName !== "none" || warp(el)) && soft.length)
        soft[soft.length - 1].m = 1;
      return;
    }
    if (isBlock(el)) return;
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType !== 3 || !node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of Array.from(range.getClientRects())) add(hard, rest(r, el));
    }
  });

  // what a ribbon IN FRONT of the content must keep clear of (round 5): every word and number (on the field or on a
  // card), every photo, video, logo, icon, button and form field, a side-scrolling strip as a whole (its pictures
  // slide), and a sticky block over the whole way it travels. Colour blocks, cards and fields themselves are free.
  const front: Box[] = [];
  const sealed = new Set<Element>();
  els.forEach((el) => {
    if (skip(el)) return;
    if (el.parentElement && sealed.has(el.parentElement)) return sealed.add(el), undefined;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || (!all && cs.visibility === "hidden")) return;
    const r = rest(el.getBoundingClientRect(), el);
    if (cs.position === "sticky" && el.matches("[data-thread-avoid-sticky]")) {
      sealed.add(el);
      const r0 = rest(unstuck(el), el);
      const up = el.parentElement ? rest(el.parentElement.getBoundingClientRect(), el.parentElement) : r0;
      const bottom = Math.max(r0.bottom, up.bottom);
      return add(front, { ...r0, bottom, height: bottom - r0.top });
    }
    const svg = el instanceof SVGSVGElement;
    const strip = cs.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 40;
    if (el.matches(NEVER) || /url\(/.test(cs.backgroundImage) || strip || (svg && Math.min(r.width, r.height) <= 200)) {
      sealed.add(el);
      return add(front, r);
    }
    // a big drawing (a decoration of the section's own): neither words nor a photo
    if (svg) return sealed.add(el), undefined;
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType !== 3 || !node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const q of Array.from(range.getClientRects())) add(front, rest(q, el));
    }
  });
  return { hard, soft, front };
}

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
function planPiece(k: number, W: number, H: number, vw: number, vh: number, hard: Box[], soft: Box[], front: Box[] = []): Sweep[] {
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

export interface ThreadPieceProps {
  /** which piece, top to bottom (0 = hero): sets its colours and its swirls' size */
  k: number;
  /** stacking: default just above the section's colour field (FieldWipe is -z-10) and behind its content */
  className?: string;
  /** only what matches this selector counts as words and blocks (e.g. the pinned story's white chapters) */
  scope?: string;
  /** count hidden words too (chapters that show later in a pinned stage) */
  all?: boolean;
  /** stacking of the sweeps that lie in front of the content (round 5): above everything in the section */
  frontClassName?: string;
}

/**
 * One piece of the homepage's background ribbon. Put it inside the section (or a sticky stage), which must be
 * `relative isolate` so the piece sits behind the content and in front of the section's colour field. Decorative:
 * aria-hidden, no pointer events, cut to the section's box (it never reaches its edges except off the screen's sides).
 */
export function ThreadPiece({ k, className = "-z-[5]", scope, all, frontClassName = "z-[8]" }: ThreadPieceProps) {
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
      const { hard, soft, front } = obstacles(host, el, threadWidth(vw) * 3.2, scope, all);
      const key = JSON.stringify([W, H, vw, hard, soft, front]);
      if (key === lastKey) return;
      lastKey = key;
      const t0 = performance.now();
      const sweeps = planPiece(k, W, H, vw, vh, hard, soft, front);
      if (import.meta.env.DEV) ((window as unknown as { __pieces?: Record<number, unknown> }).__pieces ??= {})[k] = { W, H, hard, soft, front, sweeps, ms: Math.round(performance.now() - t0) };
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

  const draw = (s: Sweep, i: number) =>
    plan && (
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
    );
  const inFront = plan?.sweeps.filter((s) => s.front) ?? [];
  const over = plan?.sweeps.filter((s) => !s.front && s.frontRects?.length) ?? [];

  return (
    <>
      <div ref={own} aria-hidden="true" data-thread={k} className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
        {plan?.sweeps.filter((s) => !s.front).map(draw)}
      </div>
      {/* round 5: the sweeps that pass in front of the content (over colour blocks and fields, never over words, numbers,
          pictures or buttons) */}
      {(inFront.length > 0 || over.length > 0) && (
        <div aria-hidden="true" data-thread-front={k} className={`pointer-events-none absolute inset-0 overflow-hidden ${frontClassName}`}>
          {inFront.map(draw)}
          {/* a sweep's passes in front of colour blocks: the same ribbon again, shown only over those blocks, so it
              weaves over one card and under the next like ribbon round a present */}
          {over.map((s, i) => (
            <div
              key={`o${i}`}
              data-thread-over=""
              className="absolute inset-0"
              style={{ clipPath: `path('${s.frontRects!.map((b) => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`).join("")}')` }}
            >
              {draw(s, i)}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
