import { useEffect, useRef, useState, type RefObject } from "react";
import { animate as animateValue } from "framer-motion";
import { RIBBON_GRADIENTS, progressRange, ribbon3DOn, ribbonLook, type Anchor, type RibbonOptions, type RibbonProgress, type RibbonTone } from "@/lib/ribbon";
import { ribbonStrip, ringStrip, type Rect, type RingSpec, type Side, type WrapSpec } from "@/lib/ribbon3d/geometry";
import type { Occluder, RibbonScene, ShadowRect } from "@/lib/ribbon3d/scene";
import { prefersReducedMotion, ScrollTrigger } from "@/lib/motion";

/**
 * The 3D ribbon's canvas layer, used by <Ribbon> when RIBBON_3D is on (see Ribbon3D.tsx for the page-facing notes).
 * It sits next to the flat SVG ribbon, takes its size and place from the SVG's own box, and hides the SVG once its
 * first frame is drawn; if anything fails the SVG simply stays.
 */
export interface RibbonWrap {
  /** the photo, card, globe or cut-out on the page (measured live; place the ribbon above it in the stacking order) */
  el?: RefObject<HTMLElement | null>;
  /** "rect" (default), "sphere" (a globe: the element's box is its circle) or "cutout" (an <img> with transparency:
   * the ribbon hides behind its solid pixels, e.g. a person laid over a photo) */
  shape?: "rect" | "sphere" | "cutout";
  /** without `el`: a rectangle or a circle in the ribbon's viewBox units */
  rect?: Rect;
  circle?: { cx: number; cy: number; r: number };
  /** side for each pass, in order (the last repeats); default alternates, starting behind */
  over?: Side | Side[];
  /** passes whose middle is inside these viewBox rectangles go in front; all others behind */
  front?: Rect[];
}

export interface Ribbon3DOptions {
  /** what the ribbon wraps round */
  wraps?: RibbonWrap[];
  /** where it turns over: "auto" (out of sight: under its loop's crossing or behind a wrap), "none", or visible
   * twists at 0..1 along the ribbon (these neck like real ribbon; the brand rules prefer "auto") */
  twists?: "auto" | "none" | number[];
  /** largest bank into a bend, radians (default 0.5) */
  bank?: number;
  /** controlled drawing (overrides `draw` and `scrub`): 0..1 draws the ribbon this far; a range [tail, head] (0..1 each)
   * also pulls the tail through, so one ribbon can draw in, loop, and slide on. Both moving ends are tapered tips. */
  progress?: RibbonProgress;
  /** a slow, gentle movement while on screen (default true) */
  drift?: boolean;
  /** very soft sheen of the same colour, 0 = matte (default 0.12) */
  sheen?: number;
  /**
   * Look B (RIBBON_LOOK in lib/ribbon.ts; ignored in look A). In look B every ribbon is satin: satin shading and a sheen
   * line that moves with the scroll, a visible twist that shows the deeper reverse face, and one very light contact
   * shadow where it passes in front of a photo (a rect wrap). Without this prop the twist goes where it shows best (the
   * gentlest part of the longest free run, see `twists: "free"` in ribbon3d/geometry.ts); give `twists` (0..1 along the
   * ribbon) to place it yourself, `shadow: false` to drop the shadow, or `false` to keep this one ribbon matte.
   */
  satin?: SatinOptions | false;
  /** look B's globe ring: the ribbon is drawn as a real ring round this globe (viewBox units, y down) instead of along
   * its anchors, and turns slowly about its own axis. Needs `satin`; the anchors still draw the flat fallback. */
  ring?: RingSpec;
}

export interface SatinOptions {
  /** visible twists, 0..1 along the ribbon (each dives as it turns, so it narrows to about half its width) */
  twists?: number[];
  /** a twist's length in ribbon widths (default 3) */
  twistLength?: number;
  /** largest bank into a bend, radians (default 0.7: satin rolls into its bends more than look A) */
  bank?: number;
  /** the contact shadow on photos it passes in front of (default true) */
  shadow?: boolean;
}

// ---------------------------------------------------------------------------------------------------------------
// can this device draw it?

let webglChecked: boolean | null = null;
export function canUseRibbon3D(): boolean {
  if (typeof window === "undefined") return false;
  if (prefersReducedMotion()) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2) return false;
  // phones: only the stronger ones (Simone, 9 Dec: "make sure mobile friendly")
  if (isPhone() && ((nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4)) return false;
  if (webglChecked === null) {
    try {
      const c = document.createElement("canvas");
      const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
      webglChecked = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webglChecked = false;
    }
  }
  return webglChecked;
}

/** Will a ribbon with this engine setting draw in 3D here? Fixed for the component's life. */
export function useRibbon3D(engine: "auto" | "webgl" | "svg" = "auto"): boolean {
  const [v] = useState(() => engine !== "svg" && (engine === "webgl" || ribbon3DOn()) && canUseRibbon3D());
  return v;
}

/** a phone or small tablet held in the hand: one live ribbon at a time, mounted only when on screen */
export function isPhone(): boolean {
  if (typeof window === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  return window.innerWidth < 768 || (coarse && Math.min(window.screen?.width ?? 9999, window.screen?.height ?? 9999) < 820);
}

// live WebGL contexts: at most 6 on a page (1 on a phone). A ribbon that needs one takes it from a live ribbon that is
// off screen; if every live one is on screen, it stays the flat SVG.
type LiveEntry = { visible: () => boolean; evict: () => void; retry: () => void };
const liveSet = new Set<LiveEntry>();
// ribbons on screen that found no free context: they try again when one is given back
const waiting = new Set<LiveEntry>();
function releaseSlot(entry: LiveEntry) {
  if (!liveSet.delete(entry)) return;
  for (const w of [...waiting]) {
    waiting.delete(w);
    if (w.visible()) {
      w.retry();
      break;
    }
  }
}
function takeSlot(entry: LiveEntry): boolean {
  const max = isPhone() ? 1 : 6;
  if (liveSet.size >= max) {
    for (const e of liveSet) {
      if (!e.visible()) {
        e.evict();
        break;
      }
    }
  }
  if (liveSet.size >= max) {
    waiting.add(entry);
    return false;
  }
  waiting.delete(entry);
  liveSet.add(entry);
  return true;
}

// ---------------------------------------------------------------------------------------------------------------
// the layer: a canvas next to the (hidden) flat SVG, sized and placed from the SVG's own box

export interface Ribbon3DLayerProps extends Ribbon3DOptions {
  svgRef: RefObject<SVGSVGElement>;
  anchors: Anchor[];
  geo: RibbonOptions;
  width: number;
  height: number;
  tone: RibbonTone;
  /** own colours [start, end] (see Ribbon's `colors`): start at the first anchor, end at the last */
  colors?: readonly [string, string];
  /** with colors: the viewBox heights of the two colours (they run straight down between them) */
  colorsY?: readonly [number, number];
  reverse: boolean;
  preserveAspectRatio: string;
  animate: boolean;
  duration: number;
  delay: number;
  scrub: boolean;
  scrubStart: string;
  scrubEnd: string;
  viewAmount: number;
  /** the first 3D frame is on screen (hide the SVG) or the 3D ribbon went away (show it) */
  onReady: (ready: boolean) => void;
}

type Fit = { scale: number; sx: number; sy: number; ox: number; oy: number };

/** viewBox -> CSS px inside the SVG's box, as preserveAspectRatio does it */
function fitOf(par: string, boxW: number, boxH: number, vw: number, vh: number): Fit {
  const sx = boxW / vw;
  const sy = boxH / vh;
  if (par === "none") return { scale: (sx + sy) / 2, sx, sy, ox: 0, oy: 0 };
  const [align = "xMidYMid", mode = "meet"] = par.split(/\s+/);
  const s = mode === "slice" ? Math.max(sx, sy) : Math.min(sx, sy);
  const ax = align.includes("xMin") ? 0 : align.includes("xMax") ? 1 : 0.5;
  const ay = align.includes("YMin") ? 0 : align.includes("YMax") ? 1 : 0.5;
  return { scale: s, sx: s, sy: s, ox: (boxW - vw * s) * ax, oy: (boxH - vh * s) * ay };
}

/** how far an element is turned (CSS `rotate` or a transform), radians, clockwise on screen */
function turnOf(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  let a = 0;
  const rot = (cs as CSSStyleDeclaration & { rotate?: string }).rotate;
  const deg = rot && rot !== "none" ? rot.match(/(-?[\d.]+)deg/) : null;
  if (deg) a += (parseFloat(deg[1]) * Math.PI) / 180;
  const m = cs.transform && cs.transform !== "none" ? cs.transform.match(/matrix\(([^)]+)\)/) : null;
  if (m) {
    const [ma, mb] = m[1].split(",").map(Number);
    a += Math.atan2(mb, ma);
  }
  return a;
}

/** an alpha sampler for a cut-out image drawn in a viewBox rectangle with object-fit: cover */
function alphaSampler(img: HTMLImageElement, r: Rect): ((x: number, y: number) => number) | null {
  try {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return null;
    const k = Math.min(1, 320 / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * k));
    const h = Math.max(1, Math.round(ih * k));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    // cover: the image is scaled to fill the box and centred
    const s = Math.max(r.w / iw, r.h / ih);
    const ox = r.x + (r.w - iw * s) / 2;
    const oy = r.y + (r.h - ih * s) / 2;
    return (x, y) => {
      const u = Math.floor(((x - ox) / s) * k);
      const v = Math.floor(((y - oy) / s) * k);
      if (u < 0 || v < 0 || u >= w || v >= h) return 0;
      return data[(v * w + u) * 4 + 3] / 255;
    };
  } catch {
    return null;
  }
}

export function Ribbon3DLayer(props: Ribbon3DLayerProps) {
  // the canvas is made here, not by React: a canvas whose context was given back can't make another, so each mount
  // gets a fresh one, set just after this placeholder
  const hostRef = useRef<HTMLSpanElement>(null);
  // everything the long-lived effect reads, kept current without re-running it
  const P = useRef(props);
  P.current = props;
  const api = useRef<{ rebuild: () => void; layout: () => void; setProgress: (p: RibbonProgress) => void } | null>(null);
  const progressRef = useRef<RibbonProgress>(props.progress ?? (props.animate ? 0 : 1));

  useEffect(() => {
    const svg = props.svgRef.current;
    const host = hostRef.current;
    if (!svg || !host) return;
    const makeCanvas = () => {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.dataset.ribbon = "webgl";
      c.className = "pointer-events-none";
      Object.assign(c.style, { position: "absolute", left: "0px", top: "0px", width: "1px", height: "1px", visibility: "hidden", display: "block", pointerEvents: "none" });
      return c;
    };
    let canvas = makeCanvas();
    host.after(canvas);
    let scene: RibbonScene | null = null;
    let loading = false;
    let disposed = false;
    let visible = false;
    let raf = 0;
    let lastFrame = 0;
    const t0 = performance.now();
    let view = { x0: 0, y0: 0, x1: 1, y1: 1 };
    let ready = false;
    const look = ribbonLook();

    const markReady = (v: boolean) => {
      if (ready === v) return;
      ready = v;
      canvas.style.visibility = v ? "visible" : "hidden";
      P.current.onReady(v);
    };

    // ---- measure: the SVG's box, where the canvas goes, and the wraps in viewBox units ----
    const measure = () => {
      const p = P.current;
      const r = svg.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return null;
      const fit = fitOf(p.preserveAspectRatio, r.width, r.height, p.width, p.height);
      const toView = (x: number, y: number) => [(x - r.left - fit.ox) / fit.sx, (y - r.top - fit.oy) / fit.sy] as const;
      const wraps: WrapSpec[] = [];
      const occ: Occluder[] = [];
      // per wrap: where look B's contact shadow may fall (photos and cards only)
      const shade: (ShadowRect | null)[] = [];
      let pending: HTMLImageElement | null = null;
      for (const w of p.wraps ?? []) {
        let rect: Rect | null = null;
        let circle: { cx: number; cy: number; r: number } | null = null;
        let img: HTMLImageElement | null = null;
        let angle = 0;
        if (w.el?.current) {
          const er = w.el.current.getBoundingClientRect();
          if (er.width < 1 || er.height < 1) continue;
          const [x0, y0] = toView(er.left, er.top);
          const [x1, y1] = toView(er.right, er.bottom);
          rect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
          if (!w.shape || w.shape === "rect") angle = turnOf(w.el.current);
          if (w.shape === "sphere") circle = { cx: x0 + rect.w / 2, cy: y0 + rect.h / 2, r: Math.min(rect.w, rect.h) / 2 };
          if (w.shape === "cutout") {
            const el = w.el.current;
            img = el instanceof HTMLImageElement ? el : el.querySelector("img");
            if (!img) continue;
            // the person's outline is needed before the ribbon may show (or it would cross their face)
            if (!img.complete || !img.naturalWidth) {
              pending = img;
              continue;
            }
          }
        } else if (w.circle) circle = w.circle;
        else if (w.rect) rect = w.rect;
        else continue;
        if (circle) {
          wraps.push({ shape: { kind: "sphere", ...circle }, over: w.over, front: w.front });
          occ.push({ kind: "sphere", x: circle.cx, y: circle.cy, w: circle.r * 2, h: circle.r * 2, r: circle.r });
          shade.push(null);
        } else if (rect && img) {
          const alpha = alphaSampler(img, rect);
          if (!alpha) continue;
          wraps.push({ shape: { kind: "mask", rect, alpha }, over: w.over, front: w.front });
          occ.push({ kind: "mask", x: rect.x, y: rect.y, w: rect.w, h: rect.h, image: img, fit: "cover" });
          shade.push(null);
        } else if (rect) {
          wraps.push({ shape: { kind: "rect", rect }, over: w.over, front: w.front });
          const cx = rect.x + rect.w / 2;
          const cy = rect.y + rect.h / 2;
          if (Math.abs(angle) > 0.001 && w.el?.current) {
            // a tilted frame: the box above is its upright bounding box; the occluder is the frame itself, turned
            const el = w.el.current;
            const fw2 = el.offsetWidth / fit.sx;
            const fh2 = el.offsetHeight / fit.sy;
            occ.push({ kind: "rect", x: cx - fw2 / 2, y: cy - fh2 / 2, w: fw2, h: fh2, angle });
            shade.push({ cx, cy, hw: fw2 / 2, hh: fh2 / 2, angle });
          } else {
            occ.push({ kind: "rect", x: rect.x, y: rect.y, w: rect.w, h: rect.h });
            shade.push({ cx, cy, hw: rect.w / 2, hh: rect.h / 2, angle: 0 });
          }
        }
      }
      // look B's globe ring hides behind its globe by depth
      if (p.ring) occ.push({ kind: "sphere", x: p.ring.cx, y: p.ring.cy, w: p.ring.r * 2, h: p.ring.r * 2, r: p.ring.r });
      return { r, fit, wraps, occ, shade, pending };
    };

    let strip: ReturnType<typeof ribbonStrip> = null;
    let lastKey = "";
    const rebuild = () => {
      if (!scene) return;
      const p = P.current;
      const m = measure();
      if (!m) {
        canvas.style.display = "none";
        return;
      }
      if (m.pending) {
        m.pending.addEventListener("load", () => rebuild(), { once: true });
        return;
      }
      canvas.style.display = "block";
      const satin = look === "B" && p.satin !== false ? (p.satin ?? {}) : null;
      // what can be seen of the viewBox (the box, cut to the window's sides): a "free" twist stays inside it
      const vx = (x: number) => Math.round((x - m.r.left - m.fit.ox) / m.fit.sx);
      const view = { x0: vx(Math.max(0, m.r.left)), x1: vx(Math.min(window.innerWidth, m.r.right)), y0: Math.round(-m.fit.oy / m.fit.sy), y1: Math.round((m.r.height - m.fit.oy) / m.fit.sy) };
      // look B: the ribbon's own twist places, else one where it shows best (an explicit "none" or twist list on the
      // ribbon still wins); only a "free" twist depends on what can be seen
      const twists = satin ? (satin.twists ?? (p.twists === "none" || Array.isArray(p.twists) ? p.twists : "free")) : p.twists;
      const key = JSON.stringify([p.anchors, p.geo, p.tone, p.colors, p.colorsY, p.reverse, p.twists, p.bank, p.sheen, satin, satin && p.ring, twists === "free" && view, m.wraps.map((w) => [w.shape.kind, "rect" in w.shape ? w.shape.rect : w.shape, w.over, w.front])]);
      if (key !== lastKey) {
        lastKey = key;
        strip =
          satin && p.ring
            ? ringStrip(p.ring, { ...p.geo, reverse: p.reverse }, { twists: satin.twists, twistLength: satin.twistLength })
            : ribbonStrip(
                p.anchors,
                { ...p.geo, reverse: p.reverse, gradAlong: !!p.colors, gradY: p.colors ? p.colorsY : undefined },
                {
                  twists,
                  twistLength: satin?.twistLength,
                  view,
                  bank: satin ? (satin.bank ?? 0.7) : p.bank,
                  wraps: m.wraps,
                  drawOn: p.progress != null || (!!p.animate && !!p.scrub),
                  satin: !!satin,
                },
              );
        if (!strip) return;
        // for checking by eye or by script: which side each pass over a wrap took, and the look
        canvas.dataset.passes = strip.passes.map(([w, , , side]) => `${w}:${side}`).join(" ");
        canvas.dataset.look = satin ? (p.ring ? "B ring" : "B") : "A";
        const [c0, c1] = p.colors ?? RIBBON_GRADIENTS[p.tone];
        scene.setStrip(strip, { c0, c1 }, p.sheen ?? 0.12, !!satin);
        scene.setOccluders(m.occ);
        // the contact shadow falls on the photos the ribbon passes in front of
        const onPhotos = satin && satin.shadow !== false ? strip.passes.filter(([, , , side]) => side === "front").map(([w]) => m.shade[w]) : [];
        scene.setShadow(onPhotos.filter((r, i, a): r is ShadowRect => !!r && a.indexOf(r) === i));
      }
      place(m);
    };

    // the canvas covers the drawn ribbon (not the whole box), so big sections stay cheap
    // The canvas is a window onto the ribbon, never bigger than the screen needs: it covers the ribbon where it can be
    // seen (inside the nearest box that clips it, else inside the viewport sideways, so it can never make the page
    // scroll sideways) and slides along when the ribbon moves (page scroll, a pinned strip travelling sideways).
    let fitNow: Fit | null = null;
    let win = { cx0: 0, cy0: 0, cw: 0, ch: 0, dpr: 0 };
    let clipX: Element | null | undefined;
    let clipY: Element | null | undefined;
    const findClips = () => {
      clipX = null;
      clipY = null;
      for (let el = svg.parentElement; el && el !== document.body; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (!clipX && cs.overflowX !== "visible") clipX = el;
        if (!clipY && cs.overflowY !== "visible") clipY = el;
        if (clipX && clipY) break;
      }
    };
    const place = (m: NonNullable<ReturnType<typeof measure>>) => {
      fitNow = m.fit;
      findClips();
      follow(true);
    };
    const follow = (force = false) => {
      if (!scene || !strip || !fitNow) return;
      const fit = fitNow;
      const r = svg.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const pad = 6;
      const b = strip.bounds;
      // the ribbon, in viewport px, cut to where it can be seen at all
      const cxr = clipX?.getBoundingClientRect();
      const cyr = clipY?.getBoundingClientRect();
      const ax0 = Math.max(r.left + b.x0 * fit.sx + fit.ox - pad, cxr ? cxr.left : 0);
      const ax1 = Math.min(r.left + b.x1 * fit.sx + fit.ox + pad, cxr ? cxr.right : vw);
      const ay0 = Math.max(r.top + b.y0 * fit.sy + fit.oy - pad, cyr ? cyr.top : -Infinity);
      const ay1 = Math.min(r.top + b.y1 * fit.sy + fit.oy + pad, cyr ? cyr.bottom : Infinity, document.documentElement.scrollHeight - window.scrollY);
      if (ax1 - ax0 < 1 || ay1 - ay0 < 1) return;
      // a window of steady size (at most 1.5 screens wide, 2.5 high) that slides to keep the screen covered
      const cw = Math.round(Math.min(ax1 - ax0, vw * 1.5));
      const ch = Math.round(Math.min(ay1 - ay0, vh * 2.5));
      const x0 = Math.min(Math.max(vw / 2 - cw / 2, ax0), ax1 - cw);
      const y0 = Math.min(Math.max(vh / 2 - ch / 2, ay0), ay1 - ch);
      const cx0 = Math.round(x0 - r.left);
      const cy0 = Math.round(y0 - r.top);
      // move only when the window has drifted (sizes change rarely, so the canvas is seldom reallocated)
      if (!force && cx0 === win.cx0 && cy0 === win.cy0 && cw === win.cw && ch === win.ch) return;
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4_000_000 / (cw * ch))));
      win = { cx0, cy0, cw, ch, dpr };
      // the canvas sits in the SVG's containing block
      const parent = (canvas.offsetParent as HTMLElement | null) ?? document.body;
      const pr = parent.getBoundingClientRect();
      const left = r.left - pr.left - parent.clientLeft + cx0;
      const top = r.top - pr.top - parent.clientTop + cy0;
      Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${cw}px`, height: `${ch}px` });
      const z = getComputedStyle(svg).zIndex;
      canvas.style.zIndex = z === "auto" ? "" : z;
      view = { x0: (cx0 - fit.ox) / fit.sx, y0: (cy0 - fit.oy) / fit.sy, x1: (cx0 + cw - fit.ox) / fit.sx, y1: (cy0 + ch - fit.oy) / fit.sy };
      scene.layout(cw, ch, view, dpr);
      render();
    };

    const draw = () => {
      if (!scene || !strip) return;
      follow();
      render();
    };
    const render = () => {
      if (!scene || !strip) return;
      const t = (performance.now() - t0) / 1000;
      scene.setProgress(progressRef.current);
      scene.setTime(t);
      if (look === "B" && P.current.satin !== false) {
        scene.setScroll(window.scrollY);
        // the globe ring turns slowly about its own axis, a little faster while the page scrolls
        if (strip.spin) scene.setSpin(t * 0.16 + window.scrollY * 0.0009);
      }
      scene.render();
      if (!ready) requestAnimationFrame(() => !disposed && scene && markReady(true));
    };

    const tick = (now: number) => {
      raf = 0;
      if (!scene || !visible || document.hidden) return;
      if (now - lastFrame > 32) {
        lastFrame = now;
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    const startLoop = () => {
      if (!raf && scene && visible && P.current.drift !== false && !document.hidden) raf = requestAnimationFrame(tick);
    };

    // ---- mount and dispose ----
    const mount = async () => {
      if (scene || loading || disposed) return;
      if (!takeSlot(entry)) return;
      loading = true;
      try {
        const mod = await import("@/lib/ribbon3d/scene");
        if (disposed) throw new Error("gone");
        scene = mod.createRibbonScene(canvas);
        canvas.addEventListener("webglcontextlost", onLost);
        rebuild();
        startLoop();
      } catch {
        releaseSlot(entry);
        scene = null;
      } finally {
        loading = false;
      }
    };
    const unmount = () => {
      if (!scene) return;
      cancelAnimationFrame(raf);
      raf = 0;
      canvas.removeEventListener("webglcontextlost", onLost);
      scene.dispose();
      scene = null;
      const fresh = makeCanvas();
      canvas.replaceWith(fresh);
      canvas = fresh;
      lastKey = "";
      releaseSlot(entry);
      markReady(false);
    };
    const onLost = () => unmount();
    const entry: LiveEntry = { visible: () => visible, evict: () => unmount(), retry: () => mount() };

    // desktop: get ready well before the ribbon arrives and keep it a while; phone: only while (nearly) on screen
    const phone = isPhone();
    const near = new IntersectionObserver(([e]) => e.isIntersecting && mount(), { rootMargin: phone ? "120px 0px" : "1200px 0px" });
    const far = new IntersectionObserver(([e]) => !e.isIntersecting && unmount(), { rootMargin: phone ? "500px 0px" : "3200px 0px" });
    const onScreen = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          if (!scene) mount();
          draw();
          startLoop();
        }
      },
      { rootMargin: "60px 0px" },
    );
    near.observe(svg);
    far.observe(svg);
    onScreen.observe(svg);

    // ---- drawing on ----
    let stopDraw: (() => void) | null = null;
    const setProgress = (v: RibbonProgress) => {
      progressRef.current = v;
      if (scene && strip && visible) draw();
      else if (scene && strip) {
        scene.setProgress(v);
      }
    };
    const p0 = P.current;
    let st: ScrollTrigger | null = null;
    let inView: IntersectionObserver | null = null;
    if (p0.progress == null && p0.animate) {
      if (p0.scrub) {
        st = ScrollTrigger.create({
          trigger: svg,
          start: p0.scrubStart,
          end: p0.scrubEnd,
          scrub: 0.6,
          onUpdate: (self) => setProgress(self.progress),
        });
        setProgress(st.progress);
      } else {
        inView = new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return;
            inView?.disconnect();
            const from = progressRef.current;
            const c = animateValue(typeof from === "number" ? from : from[1], 1, {
              duration: P.current.duration,
              delay: P.current.delay,
              ease: [0.65, 0, 0.35, 1],
              onUpdate: setProgress,
            });
            stopDraw = () => c.stop();
          },
          { threshold: Math.min(1, Math.max(0, p0.viewAmount)) },
        );
        inView.observe(svg);
      }
    }

    // ---- keep in place ----
    const ro = new ResizeObserver(() => rebuild());
    ro.observe(svg);
    if (svg.parentElement) ro.observe(svg.parentElement);
    const onResize = () => rebuild();
    window.addEventListener("resize", onResize);
    const onVis = () => startLoop();
    document.addEventListener("visibilitychange", onVis);
    const onScroll = () => {
      if (visible) follow();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // late layout (fonts, images, pinned sections) moves things without resizing them
    const settle = [600, 1800, 4000].map((ms) => window.setTimeout(() => rebuild(), ms));

    api.current = { rebuild, layout: rebuild, setProgress };
    return () => {
      disposed = true;
      api.current = null;
      settle.forEach(clearTimeout);
      near.disconnect();
      far.disconnect();
      onScreen.disconnect();
      inView?.disconnect();
      st?.kill();
      stopDraw?.();
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("scroll", onScroll);
      waiting.delete(entry);
      unmount();
      canvas.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.animate, props.scrub, props.scrubStart, props.scrubEnd]);

  // new shape, colours or wraps: rebuild (cheap; the scene is reused)
  const key = JSON.stringify([props.anchors, props.geo, props.tone, props.colors, props.colorsY, props.reverse, props.twists, props.bank, props.sheen, props.satin, props.ring, props.width, props.height]);
  useEffect(() => {
    api.current?.rebuild();
  }, [key]);
  // controlled progress
  const progressKey = props.progress == null ? "" : typeof props.progress === "number" ? `${props.progress}` : `${props.progress[0]},${props.progress[1]}`;
  useEffect(() => {
    if (props.progress != null) api.current?.setProgress(progressRange(props.progress));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressKey]);

  return (
<span ref={hostRef} hidden aria-hidden="true" />
  );
}
