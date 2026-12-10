/**
 * Lays out "My ripple": you in the middle, then one ring per generation of people reached
 * (ring 1 = joined with your link or a hand-off, ring 2 = the people they brought, …).
 *
 * The counts are exact; the dots are an illustration of them. We don't know who brought whom
 * further out, so each dot is linked to the nearest dot on the ring inside it, which reads as a
 * branching tree without claiming specific links. A ring with more people than fit shows a full
 * ring of dots and the exact number on its label.
 */

export const RIPPLE_SIZE = 600;
export const RIPPLE_C = RIPPLE_SIZE / 2;
export const RIPPLE_R0 = 46;
const R_MAX = 276;
const MAX_RINGS = 5;

/** Full-strength brand colours, ring 1 outwards. */
export const RING_COLORS = ["#f37023", "#00a3e0", "#d81b60", "#fdb813", "#0e234b"];
const DOT_R = [9.5, 7.5, 6.2, 5.2, 4.6];
const DOT_GAP = [7, 5.2, 4.2, 3.6, 3.2];

export interface RippleRing {
  ring: number;
  radius: number;
  count: number;
  shown: number;
  color: string;
  /** The ring label sits at the top of the ring. */
  labelY: number;
}

export interface RippleDot {
  key: string;
  ring: number;
  x: number;
  y: number;
  r: number;
  color: string;
  /** Index of the dot it branches from on the ring inside, or -1 for you. */
  parent: number;
  px: number;
  py: number;
  /** Quadratic control point for the branch line. */
  qx: number;
  qy: number;
  /** Order within its ring, for the stagger. */
  order: number;
}

export interface RippleLayout {
  rings: RippleRing[];
  ghostRadii: number[];
  dots: RippleDot[];
  /** Paths from you to dots on the outer ring (dot indices), for the travelling spark. */
  chains: number[][];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const polar = (r: number, a: number) => ({ x: RIPPLE_C + r * Math.cos(a), y: RIPPLE_C + r * Math.sin(a) });

/** Rough width of a ring label in viewBox units (bold numerals). */
export function labelWidth(text: string, fontSize: number) {
  return Math.round(text.length * fontSize * 0.66 + fontSize * 1.3);
}

/** Drop empty outer generations and fold anything past the fifth ring into the fifth. */
export function normaliseRings(counts: number[]): number[] {
  const clean = counts.map((n) => Math.max(0, Math.floor(Number(n) || 0)));
  while (clean.length && clean[clean.length - 1] === 0) clean.pop();
  if (clean.length <= MAX_RINGS) return clean;
  const head = clean.slice(0, MAX_RINGS - 1);
  const tail = clean.slice(MAX_RINGS - 1).reduce((a, b) => a + b, 0);
  return [...head, tail];
}

export function layoutRipple(rawCounts: number[], opts: { labelFont: number; dotScale?: number }): RippleLayout {
  const counts = normaliseRings(rawCounts);
  const n = counts.length;
  const span = Math.max(n, 3);
  const radius = (k: number) => RIPPLE_R0 + ((R_MAX - RIPPLE_R0) * k) / span;
  const step = (R_MAX - RIPPLE_R0) / span;
  const scale = opts.dotScale ?? 1;

  const rings: RippleRing[] = [];
  const dots: RippleDot[] = [];
  const ringDotIdx: number[][] = [];

  for (let k = 1; k <= n; k++) {
    const r = radius(k);
    const count = counts[k - 1];
    const color = RING_COLORS[k - 1] ?? RING_COLORS[RING_COLORS.length - 1];
    const dotR = (DOT_R[k - 1] ?? 4.6) * scale;
    const gap = (DOT_GAP[k - 1] ?? 3.2) * scale;
    const label = count.toLocaleString("en");
    const gapAngle = (labelWidth(label, opts.labelFont) + 18 * scale) / r;
    const arc = Math.PI * 2 - gapAngle;
    const capacity = Math.max(1, Math.floor((arc * r) / (dotR * 2 + gap)));
    const shown = Math.min(count, capacity);
    rings.push({ ring: k, radius: r, count, shown, color, labelY: RIPPLE_C - r });

    const rand = mulberry32(k * 7919 + count * 31);
    const angStep = arc / Math.max(shown, 1);
    const start = -Math.PI / 2 + gapAngle / 2;
    const idx: number[] = [];
    const radialJitter = k === 1 ? 2.5 : Math.min(step * 0.16, 9);
    for (let i = 0; i < shown; i++) {
      const a = start + angStep * (i + 0.5) + (rand() - 0.5) * angStep * (shown > 2 ? 0.38 : 0);
      const rr = r + (rand() - 0.5) * 2 * radialJitter;
      const p = polar(rr, a);

      let parent = -1;
      let px = RIPPLE_C;
      let py = RIPPLE_C;
      let qx = RIPPLE_C;
      let qy = RIPPLE_C;
      if (k === 1) {
        // a spoke from the edge of your circle
        const edge = polar(RIPPLE_R0 + 4, a);
        px = edge.x;
        py = edge.y;
        qx = (px + p.x) / 2;
        qy = (py + p.y) / 2;
      } else {
        const inner = ringDotIdx[k - 2];
        let best = inner[0];
        let bestD = Infinity;
        for (const j of inner) {
          const d = Math.abs(Math.atan2(Math.sin(a - angleOf(dots[j])), Math.cos(a - angleOf(dots[j]))));
          if (d < bestD) {
            bestD = d;
            best = j;
          }
        }
        parent = best;
        px = dots[best].x;
        py = dots[best].y;
        // leave the parent heading outwards, then bend round to the child
        const pa = angleOf(dots[best]);
        const c = polar(radius(k - 1) + step * 0.55, pa + (a - pa) * 0.35);
        qx = c.x;
        qy = c.y;
      }
      idx.push(dots.length);
      dots.push({ key: `${k}-${i}`, ring: k, x: p.x, y: p.y, r: dotR, color, parent, px, py, qx, qy, order: i });
    }
    ringDotIdx.push(idx);
  }

  const ghostRadii: number[] = [];
  for (let k = n + 1; k <= 3; k++) ghostRadii.push(radius(k));

  // chains for the spark: from you to a spread of dots on the outer ring
  const chains: number[][] = [];
  const outer = ringDotIdx[ringDotIdx.length - 1] ?? [];
  const picks = Math.min(outer.length, 12);
  for (let p = 0; p < picks; p++) {
    let j = outer[Math.floor(((p * 5) % picks) * (outer.length / picks))];
    const chain: number[] = [];
    while (j !== undefined && j >= 0) {
      chain.unshift(j);
      j = dots[j].parent;
    }
    chains.push(chain);
  }

  return { rings, ghostRadii, dots, chains };
}

function angleOf(d: { x: number; y: number }) {
  return Math.atan2(d.y - RIPPLE_C, d.x - RIPPLE_C);
}
