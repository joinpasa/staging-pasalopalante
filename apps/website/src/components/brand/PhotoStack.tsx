import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import SectionRibbon, { type SectionRibbonProps } from "./SectionRibbon";
import { useRibbon3D } from "./Ribbon3DLayer";

type Rect = { x: number; y: number; w: number; h: number };

export interface PhotoStackProps {
  /** the full photo; leave it out to lay the cut-out straight on the colour behind it */
  src?: string;
  srcSet?: string;
  /** the people cut out of that same photo: a transparent image with the same size and framing */
  cut: string;
  cutSrcSet?: string;
  sizes?: string;
  /** describes the picture (put on the bottom image; the cut-out copy is decorative) */
  alt: string;
  /** width / height of the photo; the box always keeps this shape so the layers stay registered */
  aspect: number;
  /**
   * A ribbon laid between the photo and the people, so it passes behind them. Its `front` rectangles (fractions of
   * the box) repeat it on top of the people, so it seems to wrap around an arm or a shoulder. Anchors may run a
   * little outside 0..1 to spill off the photo onto the colour around it.
   */
  ribbon?: Omit<SectionRibbonProps, "front"> & { front?: Rect[] };
  /** soft drop shadow under the people (default true) */
  lift?: boolean;
  /** overlays on top of everything, positioned in the box (tags, a caption) */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
}

/**
 * The 11:11 move as a reusable block: photo, then a ribbon, then the people cut out of the same photo laid back on
 * top (with a soft shadow), then an in-front copy of the ribbon where it crosses over them, then any tags.
 *
 * In 3D (RIBBON_3D) there is one ribbon, above the people, that knows their outline from the cut-out's own pixels: it
 * passes behind them, and in front only where a `front` rectangle says so, changing sides where nobody is in the way,
 * so there is never a seam.
 */
export default function PhotoStack({
  src,
  srcSet,
  cut,
  cutSrcSet,
  sizes,
  alt,
  aspect,
  ribbon,
  lift = true,
  children,
  className = "",
  style,
  eager = false,
}: PhotoStackProps) {
  const loading = eager ? "eager" : "lazy";
  const { front, ...ribbonRest } = ribbon ?? ({} as NonNullable<PhotoStackProps["ribbon"]>);
  const cutRef = useRef<HTMLImageElement>(null);
  const in3D = useRibbon3D(ribbonRest.engine);
  // the flat pair always sits underneath and hides only once the 3D ribbon is drawn, so the ribbon never crosses the
  // person's face while 3D loads or when a phone can't spare a 3D context
  const [live3D, setLive3D] = useState(false);
  const flatStyle = live3D ? { visibility: "hidden" as const } : undefined;
  return (
    <div className={`relative ${className}`} style={{ aspectRatio: aspect, ...style }}>
      {src && (
        <img src={src} srcSet={srcSet} sizes={sizes} alt={alt} loading={loading} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {ribbon && <SectionRibbon {...ribbonRest} engine="svg" className="z-[1]" style={flatStyle} />}
      <img
        ref={cutRef}
        src={cut}
        srcSet={cutSrcSet}
        sizes={sizes}
        alt={src ? "" : alt}
        aria-hidden={src ? true : undefined}
        loading={loading}
        decoding="async"
        className={`absolute inset-0 z-[2] h-full w-full object-cover ${lift ? "cutout-lift" : ""}`}
      />
      {ribbon && front && front.length > 0 && <SectionRibbon {...ribbonRest} engine="svg" front={front} className="z-[3]" style={flatStyle} />}
      {ribbon && in3D && (
        <SectionRibbon
          {...ribbonRest}
          wraps={[{ el: cutRef, shape: "cutout", over: "behind", front }, ...(ribbonRest.wraps ?? [])]}
          onLive={setLive3D}
          className="z-[3]"
        />
      )}
      {children && <div className="pointer-events-none absolute inset-0 z-[4]">{children}</div>}
    </div>
  );
}
