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

/**
 * THE SWITCHES (9 Dec 2026).
 *
 * RIBBON_3D: true draws every ribbon as a real 3D ribbon with three.js (components/brand/Ribbon3D.tsx and
 * lib/ribbon3d/): a flat strip in space, lit softly, that turns over so both faces show, passes in front of and behind
 * photos, people and the globe, and keeps the same outline and thickness as the flat ribbon. Phones and laptops that
 * ask for reduced motion, have no WebGL or are low-powered get the flat SVG ribbon instead. false brings the flat SVG
 * ribbons back everywhere at once.
 *
 * RIBBON_DEPTH: the earlier SVG-only depth look (shaded reverse faces drawn in SVG, ./ribbonDepth.ts), used only when
 * RIBBON_3D is off. Kept off: the flat ribbon is the fallback.
 *
 * While developing, `?ribbons=flat`, `?ribbons=svg3d` or `?ribbons=webgl` on any page overrides both for that visit
 * (dev server only, remembered for the tab), so the looks can be compared side by side.
 */
export const RIBBON_3D = true;
export const RIBBON_DEPTH = false;

/**
 * RIBBON_LOOK (9 Dec 2026, Simone's choice between two looks for the 3D ribbons on the showcase spots: the homepage
 * globe, the about hero, the homepage why-story loop and the get-involved hero; every other ribbon stays as it is).
 * - "A": today's look. Matte brand colour with a very soft sheen, turns hidden out of sight, the globe ring drawn as a
 *   tilted loop that passes in front of the globe and behind it.
 * - "B": real satin ribbon. Visible twists that show the deeper reverse face, shading across the width that follows the
 *   curl, a soft sheen line along the length that moves a little with the scroll, the globe ring as a true ring that
 *   goes round the globe (behind on one side, in front on the other) and turns slowly, and one very light contact
 *   shadow where the ribbon passes in front of a photo.
 * Both keep the brand colours at full strength, the thickness and one-loop rules, and the flat fallback for reduced
 * motion, low-powered devices and no WebGL. While developing, `?look=a` or `?look=b` overrides it for that visit.
 */
export const RIBBON_LOOK: "A" | "B" = "B"; // Simone chose B, real satin ribbon (9 Dec 2026)

export function ribbonLook(): "A" | "B" {
  if (import.meta.env?.DEV && typeof window !== "undefined") {
    try {
      const q = new URLSearchParams(window.location.search).get("look")?.toUpperCase();
      if (q === "A" || q === "B") {
        window.sessionStorage.setItem("ribbon-look", q);
        return q;
      }
      const kept = window.sessionStorage.getItem("ribbon-look");
      if (kept === "A" || kept === "B") return kept;
    } catch {
      // storage blocked: use the switch
    }
  }
  return RIBBON_LOOK;
}

function devOverride(): string | null {
  if (!import.meta.env?.DEV || typeof window === "undefined") return null;
  try {
    const q = new URLSearchParams(window.location.search).get("ribbons");
    if (q === "flat" || q === "svg3d" || q === "webgl" || q === "3d" || q === "orig") window.sessionStorage.setItem("ribbons", q);
    return q ?? window.sessionStorage.getItem("ribbons");
  } catch {
    return null; // storage blocked: use the switches
  }
}

/** dev only, `?ribbons=orig`: the ribbons exactly as they were before 9 Dec (flat, no thickness rule, no tip cap) */
export function ribbonOriginal(): boolean {
  return devOverride() === "orig";
}

export function ribbon3DOn(): boolean {
  const v = devOverride();
  if (v === "flat" || v === "svg3d" || v === "3d" || v === "orig") return false;
  if (v === "webgl") return true;
  return RIBBON_3D;
}

export function ribbonDepthOn(): boolean {
  const v = devOverride();
  if (v === "flat" || v === "webgl" || v === "orig") return false;
  if (v === "svg3d" || v === "3d") return true;
  return RIBBON_DEPTH;
}

/**
 * Which way the ribbon heads through an anchor: "h" level, "v" up or down the page, or (10 Dec 2026, additive) a
 * direction of travel [dx, dy] in viewBox units (y down), for a ribbon that sweeps diagonally (the homepage thread).
 */
export type AnchorDir = "h" | "v" | readonly [number, number];

export type Anchor =
  | { kind: "pt"; x: number; y: number; dir?: AnchorDir }
  | { kind: "loop"; x: number; y: number; squash?: number; until?: number; dir?: "v"; side?: 1 | -1; turn?: number };

/**
 * A point the ribbon passes through. It passes level ("h", the default). Use "v" where the ribbon runs up or down the
 * page (a column of steps on a phone): a level tangent there would put a sharp hook at the point, which the 3D ribbon
 * shows as a tear.
 */
export const pt = (x: number, y: number, dir?: AnchorDir): Anchor =>
  dir === "v" ? { kind: "pt", x, y, dir } : Array.isArray(dir) ? { kind: "pt", x, y, dir: unit(dir as readonly [number, number]) } : { kind: "pt", x, y };

function unit(d: readonly [number, number]): readonly [number, number] {
  const l = Math.hypot(d[0], d[1]) || 1;
  return [d[0] / l, d[1] / l];
}
/**
 * One loop centred on (x, y). `squash` (0.3 to 1) flattens it into a tilted ring, e.g. round a globe. `until` (0 to 1)
 * ends the ribbon part way round, for a ribbon that wraps once round something and stops: it must be the last anchor,
 * and a loop that stops before it crosses itself has no crossing (no twist under it).
 */
export const loop = (x: number, y: number, squash?: number, until?: number): Anchor => ({
  kind: "loop",
  x,
  y,
  ...(squash != null && squash !== 1 ? { squash } : {}),
  ...(until != null && until < 1 ? { until } : {}),
});

/**
 * One loop on a ribbon that runs DOWN the page (10 Dec 2026, the homepage's one long thread). The ribbon arrives going
 * straight down at x, swings out to one side (`side` -1: to the left, 1: to the right), turns a full open loop and
 * leaves going straight down at the same x, a little lower. Use it between "v" points: `[pt(x, 0, "v"), vloop(x, y,
 * -1), pt(x, 1, "v")]`. Same size rules as `loop` (openLoop: radius at least 2.6 x the width); it spans about 2 x the
 * radius sideways and 1.9 x the radius down. Additive: `loop` and every ribbon drawn with it are unchanged.
 */
export const vloop = (x: number, y: number, side: 1 | -1 = -1): Anchor => ({ kind: "loop", x, y, dir: "v", side });

/**
 * One round loop where a ribbon running down the page turns back across it (10 Dec 2026, the homepage thread: a loop
 * on every section join, alternating sides). (x, y) is the loop's centre and its radius is the usual open loop's
 * (`openLoop`). `side` -1 puts the loop on the left: the ribbon arrives heading down and to the left, `turn` radians
 * off straight down (default 0.6, about 34 degrees), goes once round the loop and leaves heading down and to the
 * right at the same angle, crossing itself at the loop's neck, which sits level with the centre, towards the middle of
 * the page. `side` 1 is the mirror image. Use `aloopNode` / `aloopDirs` for where the neck is and which way the ribbon
 * heads there. Additive: no other anchor changes.
 */
export const aloop = (x: number, y: number, side: 1 | -1 = -1, turn = 0.6): Anchor => ({ kind: "loop", x, y, side, turn });

/** Where an `aloop` of radius b crosses itself (its neck), the point the ribbon passes through going in and out. */
export function aloopNode(x: number, y: number, b: number, side: 1 | -1, turn: number): Pt {
  return [x - (side * b) / Math.cos(turn), y];
}

/** The ribbon's direction of travel going into and coming out of an `aloop` (unit vectors, y down). */
export function aloopDirs(side: 1 | -1, turn: number): { din: readonly [number, number]; dout: readonly [number, number] } {
  return { din: [side * Math.sin(turn), Math.cos(turn)], dout: [-side * Math.sin(turn), Math.cos(turn)] };
}

/** The loop's points, from the neck round and back to the neck. */
function turnLoop(cx: number, cy: number, b: number, side: 1 | -1, turn: number): Pt[] {
  const th = Math.min(1.25, Math.max(0.12, turn));
  const X = aloopNode(cx, cy, b, side, th);
  const { din } = aloopDirs(side, th);
  const leg = b * Math.tan(th);
  const out: Pt[] = [];
  const nLeg = Math.max(4, Math.round(leg / 6));
  for (let i = 0; i < nLeg; i++) out.push([X[0] + (din[0] * leg * i) / nLeg, X[1] + (din[1] * leg * i) / nLeg]);
  const sweep = 2 * Math.PI - 2 * th;
  const nArc = Math.max(48, Math.round((sweep * b) / 5));
  for (let i = 0; i <= nArc; i++) {
    const f = th + (sweep * i) / nArc;
    out.push([cx - side * b * Math.cos(f), cy + b * Math.sin(f)]);
  }
  const P2 = out[out.length - 1];
  for (let i = 1; i <= nLeg; i++) out.push([P2[0] + ((X[0] - P2[0]) * i) / nLeg, P2[1] + ((X[1] - P2[1]) * i) / nLeg]);
  return out;
}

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

/**
 * Smooth join with level tangents at both ends, so successive anchors never kink. With a direction vector at either
 * end (AnchorDir), that end leaves or arrives along it, its handle 0.4 x the distance between the two points, and the
 * curve gets one point per 8 units or so (ribbons that only use "h" and "v" are drawn exactly as before).
 */
export function joinPath(p1: Pt, p2: Pt, d1: AnchorDir = "h", d2: AnchorDir = "h", n = 56): Pt[] {
  const kx = (p2[0] - p1[0]) * 0.45;
  const ky = (p2[1] - p1[1]) * 0.45;
  const vec1 = typeof d1 !== "string";
  const vec2 = typeof d2 !== "string";
  const k = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 0.4;
  const c1: Pt = vec1 ? [p1[0] + d1[0] * k, p1[1] + d1[1] * k] : d1 === "v" ? [p1[0], p1[1] + ky] : [p1[0] + kx, p1[1]];
  const c2: Pt = vec2 ? [p2[0] - d2[0] * k, p2[1] - d2[1] * k] : d2 === "v" ? [p2[0], p2[1] - ky] : [p2[0] - kx, p2[1]];
  const m = vec1 || vec2 ? Math.max(n, Math.min(400, Math.ceil(k / 3.2))) : n;
  return cubic(p1, c1, c2, p2, m);
}
const join = joinPath;

/** One cycloid loop centred on (cx, cy): a is the forward drift, b the loop radius. */
function cycloid(cx: number, cy: number, a: number, b: number, n = 96, squash = 1, until = 1): Pt[] {
  const out: Pt[] = [];
  const k = Math.min(1, Math.max(0.3, squash));
  const m = Math.max(2, Math.round(n * Math.min(1, Math.max(0.05, until))));
  for (let i = 0; i <= m; i++) {
    const t = -Math.PI + (2 * Math.PI * i) / n;
    out.push([cx + a * t - b * Math.sin(t), cy - b * k * Math.cos(t)]);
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
  /** each tip at most this share of the length (default 0.3), so a short ribbon never becomes a lens or a wedge */
  tipCap?: number;
  /**
   * 10 Dec 2026 (additive): where the one gentle swell happens, as a range of the length (0..1). Outside it the ribbon
   * stays at `wmin`, so ribbons laid end to end (the homepage thread) meet at exactly the same width. Default [0, 1].
   */
  swell?: readonly [number, number];
}

/** The swell at arc fraction u: sin^2 over the `swell` range (default the whole length), 0 outside it. */
export function swellAt(u: number, swell?: readonly [number, number]): number {
  const [a, b] = swell ?? [0, 1];
  if (b <= a) return 0;
  const v = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return Math.sin(Math.PI * v) ** 2;
}

export interface RibbonGeometry {
  /** filled outline of the ribbon */
  outline: string;
  /** the centre line, for draw-on masks and motion paths */
  centre: string;
  /** centre line length, in viewBox units */
  length: number;
  /** the outline of the part between `from` and `to` (0..1 of the drawing), each moving end a tapered tip */
  part: (from: number, to: number) => string;
}

/**
 * How far a ribbon is drawn: a number (0..1, the head) or a range [tail, head] (0..1 each), so a ribbon can pull its
 * tail through as well as grow its head. 0.5 is the same as [0, 0.5]; [0.4, 1] has the first 40% gone.
 */
export type RibbonProgress = number | readonly [number, number];
export function progressRange(p: RibbonProgress): [number, number] {
  const clamp = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  if (typeof p === "number") return [0, clamp(p)];
  const a = clamp(p[0]);
  return [a, Math.max(a, clamp(p[1]))];
}

/** Where a loop sits on the centre line: sample `start` is the cycloid's t = -pi and `start + n` its t = +pi. */
export interface LoopMark {
  start: number;
  n: number;
  a: number;
  b: number;
}

/**
 * A loop for a ribbon running down the page (vloop): the cycloid turned a quarter turn. It enters and leaves heading
 * straight down at x = lane, and its far side reaches lane + 2b x side.
 */
function vcycloid(lane: number, cy: number, a: number, b: number, side: 1 | -1, n = 96): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = -Math.PI + (2 * Math.PI * i) / n;
    out.push([lane + side * b * (1 + Math.cos(t)), cy + a * t - b * Math.sin(t)]);
  }
  return out;
}

/** a loop on a ribbon running down the page (a plain boolean, not a type guard, so the loop branch keeps its type) */
const isVLoop = (a: Anchor): boolean => a.kind === "loop" && a.dir === "v";
const isTurnLoop = (a: Anchor): boolean => a.kind === "loop" && (a as { turn?: number }).turn != null;

export function centreline(anchors: Anchor[], loopA = 34, loopB = 110, marks?: LoopMark[]): Pt[] {
  if (anchors.length === 0) return [];
  const first = anchors[0];
  let pts: Pt[] = [[first.x, first.y]];
  let dir: AnchorDir = first.kind === "pt" ? first.dir ?? "h" : "h";
  for (const a of anchors.slice(1)) {
    const last = pts[pts.length - 1];
    if (a.kind === "pt") {
      pts = pts.concat(join(last, [a.x, a.y], dir, a.dir ?? "h").slice(1));
      dir = a.dir ?? "h";
    } else if (isTurnLoop(a)) {
      // a loop where the ribbon turns back across the page (aloop): in and out through the neck, at an angle
      const side = (a as { side?: 1 | -1 }).side ?? -1;
      const turn = (a as { turn?: number }).turn ?? 0.6;
      const lp = turnLoop(a.x, a.y, loopB, side, turn);
      const { din, dout } = aloopDirs(side, Math.min(1.25, Math.max(0.12, turn)));
      const lead = join(last, lp[0], dir, din).slice(1);
      marks?.push({ start: pts.length + lead.length - 1, n: lp.length - 1, a: loopB * 0.3, b: loopB });
      pts = pts.concat(lead, lp.slice(1));
      dir = dout;
    } else if (isVLoop(a)) {
      // a loop on a ribbon running down the page (vloop): in and out going straight down
      const lp = vcycloid(a.x, a.y, loopA, loopB, (a as { side?: 1 | -1 }).side ?? -1);
      const lead = join(last, lp[0], dir, "v").slice(1);
      marks?.push({ start: pts.length + lead.length - 1, n: lp.length - 1, a: loopA, b: loopB });
      pts = pts.concat(lead, lp.slice(1));
      dir = "v";
    } else {
      const until = a.until ?? 1;
      const lp = cycloid(a.x, a.y, loopA, loopB, 96, a.squash ?? 1, until);
      const lead = join(last, lp[0], dir, "h").slice(1);
      dir = "h";
      if (until >= 1) marks?.push({ start: pts.length + lead.length - 1, n: lp.length - 1, a: loopA, b: loopB });
      pts = pts.concat(lead, lp.slice(1));
      if (until < 1) break;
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
  const { wmin = 66, wmax = 80, capStart = false, capEnd = false, tipCap = 0.3 } = opts;
  const { loopA, loopB } = openLoop(wmax, opts.loopA, opts.loopB);
  const pts = centreline(anchors, loopA, loopB);
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = acc[acc.length - 1] || 1;
  const tip = Math.min(opts.tip ?? 220, total * tipCap);
  const left: Pt[] = [];
  const right: Pt[] = [];
  const norms: Pt[] = [];
  const hws: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const ln = Math.hypot(dx, dy) || 1;
    const nx = -dy / ln;
    const ny = dx / ln;
    // one swell over the whole ribbon (sin^2), then long tapered tips
    const w = wmin + (wmax - wmin) * swellAt(acc[i] / total, opts.swell);
    const fromStart = capStart ? 1 : acc[i] / tip;
    const fromEnd = capEnd ? 1 : (total - acc[i]) / tip;
    // A sine ease so the tip meets the full width without a kink, with a floor near zero so an uncapped end closes
    // to a point (the old floor of 0.06 left a blunt ~12 px cut on a 70 px ribbon). Same fullness as t^0.6 near the tip.
    const t = Math.min(1, fromStart, fromEnd);
    const taper = Math.max(0.008, Math.sin((t * Math.PI) / 2)) ** 0.75;
    const hw = (w / 2) * taper;
    left.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
    right.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
    norms.push([nx, ny]);
    hws.push(hw);
  }
  const f = (n: number) => n.toFixed(1);
  const outline =
    "M " + left.concat(right.reverse()).map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ") + " Z";
  const centre = "M " + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ");
  // Part of the ribbon, for `progress`: the head runs from the start to past the end (so at 1 the ribbon keeps its own
  // tip), the tail follows the same way, and each moving end tapers over `head` like a tip. Same maths as the 3D shader.
  const head = Math.max(tip, 40);
  const part = (from: number, to: number) => {
    const H = to >= 1 ? Infinity : to * (total + head);
    const T = from <= 0 ? -Infinity : from * (total + head) - head;
    if (H <= 0 || T >= total || H <= T) return "";
    const ease = (v: number) => Math.sin((Math.min(1, Math.max(0, v)) * Math.PI) / 2) ** 0.75;
    const L: Pt[] = [];
    const R: Pt[] = [];
    const at = (i: number, s: number) => {
      // a point at arc length s on segment i-1..i
      const k = (s - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k] as Pt;
    };
    for (let i = 0; i < pts.length; i++) {
      const s = acc[i];
      if (i > 0 && acc[i - 1] < T && s >= T) {
        const p = at(i, T);
        L.push(p);
        R.push(p);
      }
      if (s >= T && s <= H) {
        const w = hws[i] * Math.min(ease((H - s) / head), ease((s - T) / head));
        L.push([pts[i][0] + norms[i][0] * w, pts[i][1] + norms[i][1] * w]);
        R.push([pts[i][0] - norms[i][0] * w, pts[i][1] - norms[i][1] * w]);
      }
      if (i > 0 && acc[i - 1] <= H && s > H) {
        const p = at(i, H);
        L.push(p);
        R.push(p);
        break;
      }
    }
    if (L.length < 2) return "";
    return "M " + L.concat(R.reverse()).map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ") + " Z";
  };
  return { outline, centre, length: total, part };
}

/**
 * The ribbon gradients: Brand Kit pairs at full strength, never tinted, never see-through, never navy (9 Dec 2026,
 * Simone: "different color ribbons based on branding"). Pick per section so the ribbon stands out from its field
 * (no gold-led ribbon on gold, no sky or magenta-ended ribbon on sky or magenta) and neighbouring sections on a page
 * don't repeat a pair. The map of who uses which is D:/PKF/redesign-shots/ribbons-3d/v4/COLOURS.md.
 */
export const RIBBON_GRADIENTS = {
  /** gold into orange: reads on sky, magenta, navy, green and white */
  sun: ["#fdb813", "#f37023"],
  /** sky into magenta through a clear violet: reads on gold, orange, coral, green and white */
  sky: ["#00a3e0", "#d81b60"],
  /** orange into magenta, used on the boss's reference sheet: reads on sky, gold, navy and white */
  ember: ["#f37023", "#d81b60"],
  /** gold into magenta through a bright orange: reads on sky, navy, green and white */
  sunset: ["#fdb813", "#d81b60"],
  /** Pásalo Pa'lante's coral (the @joinpasa colour) into gold: only on sections about Pásalo Pa'lante */
  pasalo: ["#f7583e", "#fdb813"],
} as const;
export type RibbonTone = keyof typeof RIBBON_GRADIENTS;
/** The brand colours a ribbon can run between (10 Dec 2026, `colors` on Ribbon): full strength, never tinted. */
export const RIBBON_COLOURS = { sky: "#00a3e0", orange: "#f37023", gold: "#fdb813", magenta: "#d81b60" } as const;

/**
 * Each gradient's middle, blended the way the 3D ribbon blends it (OKLCH, ribbonMid in ribbon3d/geometry.ts), so the
 * flat fallback runs through the same clear violet or orange instead of a muddy straight-line mix.
 */
export const RIBBON_MIDS: Record<RibbonTone, string> = {
  sun: "#f9961b",
  sky: "#9e61eb",
  ember: "#eb4841",
  sunset: "#fe6a08",
  pasalo: "#ff8800",
};

/**
 * THICKNESS: the widest part of a ribbon on screen, in CSS px, by viewport width (Simone, 24 Nov and 9 Dec 2026:
 * thick, never thin; "make sure mobile friendly"). Phones 22 to 32, tablets 30 to 60, desktops 50 to 92.
 */
export function thickness(vw: number): [number, number] {
  if (vw < 640) return [22, 32];
  if (vw < 1100) return [30, 60];
  return [50, 92];
}
