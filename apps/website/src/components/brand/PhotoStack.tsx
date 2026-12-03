import type { CSSProperties, ReactNode } from "react";
import SectionRibbon, { type SectionRibbonProps } from "./SectionRibbon";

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
  return (
    <div className={`relative ${className}`} style={{ aspectRatio: aspect, ...style }}>
      {src && (
        <img src={src} srcSet={srcSet} sizes={sizes} alt={alt} loading={loading} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {ribbon && <SectionRibbon {...ribbonRest} className="z-[1]" />}
      <img
        src={cut}
        srcSet={cutSrcSet}
        sizes={sizes}
        alt={src ? "" : alt}
        aria-hidden={src ? true : undefined}
        loading={loading}
        decoding="async"
        className={`absolute inset-0 z-[2] h-full w-full object-cover ${lift ? "cutout-lift" : ""}`}
      />
      {ribbon && front && front.length > 0 && <SectionRibbon {...ribbonRest} front={front} className="z-[3]" />}
      {children && <div className="pointer-events-none absolute inset-0 z-[4]">{children}</div>}
    </div>
  );
}
