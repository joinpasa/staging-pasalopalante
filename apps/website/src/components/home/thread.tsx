import { useEffect, useMemo, useRef, useState } from "react";
import Ribbon from "@/components/brand/Ribbon";
import { JOINS, THREAD_LAST, planPiece, threadWidth, type Box, type Sweep } from "./threadPlan";
import { planInWorker } from "./threadPlanClient";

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

// (the planner itself lives in threadPlan.ts, so it can run in a background worker)
export { JOINS, THREAD_LAST, threadWidth, type Sweep };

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
    let disposed = false;
    // (11 Dec 2026, Simone: "make it less laggy but nothing changes") A piece starts measuring only once it is within two
    // screens of the visitor, or when the browser is idle after the page has loaded, whichever comes first, so the
    // pieces far down the page don't all measure at once while the page opens. Until then the calls below do nothing.
    let active = false;
    const measure = () => {
      if (!active || disposed) return;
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
      const w = threadWidth(vw);
      // planned in a background worker (threadPlanClient.ts), same answer; a newer measurement replaces an older one
      planInWorker(k, W, H, vw, vh, hard, soft, front).then((sweeps) => {
        if (disposed || key !== lastKey) return;
        if (import.meta.env.DEV) ((window as unknown as { __pieces?: Record<number, unknown> }).__pieces ??= {})[k] = { W, H, hard, soft, front, sweeps, ms: Math.round(performance.now() - t0) };
        setPlan({ key, W, H, w, sweeps });
      });
    };
    const soon = () => {
      window.clearTimeout(t);
      t = window.setTimeout(measure, 150);
    };
    let idle = 0;
    let idleTimer = 0;
    const win = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const activate = () => {
      if (active || disposed) return;
      active = true;
      near.disconnect();
      window.removeEventListener("load", whenIdle);
      measure();
    };
    const near = new IntersectionObserver(([e]) => e?.isIntersecting && activate(), { rootMargin: "200% 0px 200% 0px" });
    near.observe(host);
    // pieces further down: one at a time in the browser's idle moments after the page has loaded (top to bottom)
    const whenIdle = () => {
      if (active || disposed) return;
      if (win.requestIdleCallback) idle = win.requestIdleCallback(activate, { timeout: 4000 + k * 300 });
      else idleTimer = window.setTimeout(activate, 2500 + k * 300);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle);
    const ro = new ResizeObserver(soon);
    ro.observe(host);
    // words and pictures can settle without the section changing size (fonts, images, things rising in)
    const again = [900, 2400].map((ms) => window.setTimeout(measure, ms));
    document.fonts?.ready.then(soon);
    window.addEventListener("resize", soon);
    // lazy pictures (logos, posters) take their width only when they load, often after the timers above
    host.addEventListener("load", soon, true);
    return () => {
      disposed = true;
      near.disconnect();
      window.removeEventListener("load", whenIdle);
      if (idle && win.cancelIdleCallback) win.cancelIdleCallback(idle);
      window.clearTimeout(idleTimer);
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
