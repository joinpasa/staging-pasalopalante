import { useEffect, useRef, useState } from "react";
import Ribbon, { type RibbonProps } from "@/components/brand/Ribbon";
import type { RibbonWrap } from "@/components/brand/Ribbon3DLayer";
import type { Anchor } from "@/lib/ribbon";
import type { RingSpec } from "@/lib/ribbon3d/geometry";

type Rect = { x: number; y: number; w: number; h: number };

export interface SectionRibbonProps
  extends Omit<RibbonProps, "anchors" | "width" | "height" | "frontRects" | "preserveAspectRatio"> {
  /** anchors as fractions of this box (0..1; a little outside is fine, the ribbon runs off the edge) */
  anchors: Anchor[];
  /** in-front rectangles, as fractions of this box (the flat SVG wrap; the 3D ribbon ignores this copy) */
  front?: Rect[];
  /**
   * 3D wraps (see Ribbon3D.tsx). `el` is measured live; `rect`, `circle` and `front` are fractions of this box, like the
   * anchors (a circle's radius is a fraction of the box width).
   */
  wraps?: RibbonWrap[];
  /** look B's globe ring (see Ribbon3D.tsx): the globe as fractions of this box (its radius a fraction of the width) */
  ring?: RingSpec;
  /** body widths, tip length and loop size in px for a 1440 px wide box; scaled with the box */
  wmin?: number;
  wmax?: number;
  tip?: number;
  loopA?: number;
  loopB?: number;
  /** the width the sizes above are drawn for (default 1440) */
  base?: number;
  /** smallest scale, so phones still get a thick ribbon (default 0.42) */
  minScale?: number;
}

/**
 * A brand ribbon laid over a whole box (a section, a photo, a card), drawn in that box's real pixels so it keeps
 * its even width at every screen size. Anchors are fractions of the box, so the same ribbon can run off one
 * section's bottom edge and carry on from the next section's top edge at the same point (use capStart / capEnd
 * there so the cut edge is full width, not a tapered tip).
 */
export default function SectionRibbon({
  anchors,
  front,
  wraps,
  wmin = 70,
  wmax = 90,
  tip = 240,
  loopA = 34,
  loopB = 120,
  base = 1440,
  minScale = 0.42,
  className = "",
  style,
  ring,
  ...rest
}: SectionRibbonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      setBox((b) => (b && b.w === w && b.h === h ? b : w > 0 && h > 0 ? { w, h } : null));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const s = box ? Math.min(1.25, Math.max(minScale, box.w / base)) : 1;

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`} style={style}>
      {box && (
        <Ribbon
          {...rest}
          anchors={anchors.map((a) => ({ ...a, x: a.x * box.w, y: a.y * box.h }))}
          frontRects={front?.map((r) => ({ x: r.x * box.w, y: r.y * box.h, w: r.w * box.w, h: r.h * box.h }))}
          wraps={wraps?.map((w) => ({
            ...w,
            rect: w.rect && { x: w.rect.x * box.w, y: w.rect.y * box.h, w: w.rect.w * box.w, h: w.rect.h * box.h },
            circle: w.circle && { cx: w.circle.cx * box.w, cy: w.circle.cy * box.h, r: w.circle.r * box.w },
            front: w.front?.map((r) => ({ x: r.x * box.w, y: r.y * box.h, w: r.w * box.w, h: r.h * box.h })),
          }))}
          ring={ring && { ...ring, cx: ring.cx * box.w, cy: ring.cy * box.h, r: ring.r * box.w }}
          width={box.w}
          height={box.h}
          wmin={wmin * s}
          wmax={wmax * s}
          tip={tip * s}
          loopA={loopA * s}
          loopB={loopB * s}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        />
      )}
    </div>
  );
}
