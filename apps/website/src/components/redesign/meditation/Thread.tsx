import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { RIBBON_COLOURS, loop, openLoop, pt, type Anchor } from "@/lib/ribbon";

/*
 * The page's ribbon (Simone, 10 Dec: "wrapping around stuff, maybe left to right, even just in the background of the
 * whole site, just ribbons there and stuff and swirls"; ribbons never visibly end; they never cover anything).
 *
 * Every section has one piece, in the background, behind all of its content:
 *  - it comes in from beyond the left edge of the screen, sweeps across the section's band (the empty strip at its
 *    foot, `.md-band`) in a gentle S with one open loop, and either runs off the right edge of the screen or rises and
 *    tucks in behind a solid card above the band (the counter, the form, a Heartfulness card), like ribbon round a
 *    present. So no end is ever on screen, and nothing is ever under it but empty page or a solid card in front of it;
 *  - it keeps to the band and the space behind solid cards: never behind words (they would show it through), never
 *    down the edge of the screen, never a stripe or a block;
 *  - the pieces are one ribbon in colour: each leaves in the colour the next one comes in with (it goes off the right
 *    edge and comes back from the left one section down), all full-strength warm Brand Kit colours.
 * The whole ribbon is simply there (no drawing on, whose moving head would be a visible end). Phones get the flat
 * ribbon, as the homepage does.
 */

const { orange, gold, magenta } = RIBBON_COLOURS;
/** the colour at each change-over, top to bottom: piece n runs from J[n] to J[n + 1]. Warm pairs only: the engine
 * blends sky into magenta or orange through violet, which isn't a Brand Kit colour, and sky would vanish on the sky
 * section. */
const J = [gold, orange, magenta, gold, orange, magenta, gold, orange, magenta, gold, orange] as const;

/** Widest part of the ribbon on screen, CSS px, by viewport width (inside Simone's thickness rule for each size). */
function threadWidth(vw: number) {
  if (vw < 640) return 26;
  if (vw < 1024) return 34;
  if (vw < 1100) return 44;
  if (vw < 1440) return 52;
  if (vw < 1800) return 58;
  return 64;
}

type Box = { left: number; top: number; right: number; bottom: number };
type Geo = { anchors: Anchor[]; w: number; rib: number; loopA: number; loopB: number; tucked: boolean };

function build(W: number, H: number, vw: number, band: Box, loopAt: number, tuck: Box | null): Geo {
  const rib = threadWidth(vw);
  const b = 2.62 * rib; // the loop's radius: at least 2.6 x the width, so it stays open
  const { loopA, loopB } = openLoop(rib, 0.26 * b, b);
  const bt = band.top;
  const bh = Math.max(0, band.bottom - band.top);
  // the loop fills the band's height, with air above it (the content's last line or button) and a little below
  const k = Math.min(0.7, Math.max(0.3, (bh - 34 - rib) / (2 * loopB)));
  const cy = bt + 26 + rib / 2 + loopB * k;
  const yLow = cy + loopB * k; // where the ribbon runs through the foot of its loop
  const reach = 0.82 * loopB + rib; // half the loop's width, plus room
  const off = 3 * rib; // how far past the screen's edge the ends lie
  const v = (x: number, y: number) => pt(x / W, y / H, "v");
  const p = (x: number, y: number) => pt(x / W, y / H);

  let tx = 0;
  let ty = 0;
  if (tuck) {
    // the hidden end: well inside the card, up from its foot, clear of its sides
    const tw = tuck.right - tuck.left;
    tx = Math.min(tuck.right - 1.6 * rib, Math.max(tuck.left + 1.6 * rib, tuck.left + tw * 0.64));
    ty = tuck.bottom - Math.max(1.8 * rib + 30, Math.min(0.4 * (tuck.bottom - tuck.top), 120));
  }
  const maxCx = tuck ? tx - reach - 2.2 * rib : W - reach - rib;
  const cx = Math.min(maxCx, Math.max(reach + rib, loopAt * W));
  const lp = loop(cx / W, cy / H, k);

  const anchors: Anchor[] = [p(-off, yLow - 0.85 * loopB * k), lp];
  if (tuck) {
    // up from the band and in behind the card, arriving upright
    anchors.push(v(tx, ty));
  } else {
    // a soft crest, then off the right edge a little lower
    anchors.push(p(cx + (W - cx) * 0.55, yLow - 1.15 * loopB * k), p(W + off, yLow - 0.25 * loopB * k));
  }
  return { anchors, w: W, rib, loopA, loopB, tucked: !!tuck };
}

export default function Thread({
  order,
  band,
  loopAt = 0.5,
  tuck,
  colors,
  flat = false,
}: {
  /** position down the page: 0 = hero, then each section in turn (sets the colours) */
  order: number;
  /** the empty strip at the section's foot where the ribbon sweeps across */
  band: RefObject<HTMLElement>;
  /** where the loop sits across the width (0..1) */
  loopAt?: number;
  /** a solid card above the band that the ribbon tucks in behind (its end is hidden there) */
  tuck?: RefObject<HTMLElement>;
  /** its two colours, left to right (otherwise set by `order`) */
  colors?: readonly [string, string];
  /** the light, flat ribbon at every size, not just on phones */
  flat?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<(Geo & { key: string }) | null>(null);
  const [phone, setPhone] = useState(false);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const rel = (r: DOMRect, o: DOMRect): Box => ({ left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top });
    const measure = () => {
      const bandEl = band.current;
      const W = Math.round(el.clientWidth);
      const H = Math.round(el.clientHeight);
      if (!W || !H || !bandEl) return;
      const o = el.getBoundingClientRect();
      const bx = rel(bandEl.getBoundingClientRect(), o);
      const t = tuck?.current;
      // a card only counts if it is on the page and above the band
      const tr = t && t.offsetParent ? rel(t.getBoundingClientRect(), o) : null;
      const tb = tr && tr.bottom <= bx.top + 1 && tr.right - tr.left > 120 ? tr : null;
      const vw = window.innerWidth;
      const key = [W, H, vw, ...Object.values(bx).map(Math.round), ...(tb ? Object.values(tb).map(Math.round) : [])].join(",");
      setPhone(vw < 768);
      setGeo((g) => (g && g.key === key ? g : { ...build(W, H, vw, bx, loopAt, tb), key }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (band.current) ro.observe(band.current);
    if (tuck?.current) ro.observe(tuck.current);
    window.addEventListener("resize", measure);
    const late = window.setTimeout(measure, 1200); // after fonts and images settle
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.clearTimeout(late);
    };
  }, [band, tuck, loopAt]);

  return (
    // z-0: behind the section's content (which is z-[1]), above the section's own colour
    <div ref={box} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" data-thread={order}>
      {geo && (
        <SectionRibbon
          // rebuild cleanly when the size class or the route's shape changes
          key={`${geo.rib}-${geo.tucked}`}
          anchors={geo.anchors}
          colors={colors ?? [J[order % (J.length - 1)], J[(order % (J.length - 1)) + 1]]}
          px={geo.rib}
          pxSmall={geo.rib}
          base={geo.w}
          minScale={0.01}
          wmax={geo.rib}
          wmin={geo.rib * 0.84}
          loopA={geo.loopA}
          loopB={geo.loopB}
          // both ends are out of sight (off the screen or behind a card), so they are cut square: no tip anywhere
          capStart
          capEnd
          draw={false}
          // no visible twist: at this size its neck reads as a kink in the ribbon
          twists="none"
          satin={{ twists: [] }}
          engine={phone || flat ? "svg" : "auto"}
          viewAmount={0}
        />
      )}
    </div>
  );
}
