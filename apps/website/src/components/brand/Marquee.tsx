import type { CSSProperties, ReactNode } from "react";

export interface MarqueeProps {
  /** the items, in order; the list is repeated once so the strip loops without a gap */
  items: ReactNode[];
  /** seconds for one full pass (default 50) */
  duration?: number;
  /** run left to right instead */
  reverse?: boolean;
  /** no faded edges (use on solid colour bands) */
  flat?: boolean;
  /** classes for each item's wrapper (spacing, height) */
  itemClassName?: string;
  className?: string;
  trackClassName?: string;
  /** names the strip for screen readers */
  label?: string;
  style?: CSSProperties;
}

/**
 * A moving strip (logos, words) that pauses on hover or focus. Two copies of the list sit side by side and the
 * track slides by half its width; the second copy is hidden from screen readers. Reduced motion shows one copy,
 * wrapped and centred.
 */
export default function Marquee({
  items,
  duration = 50,
  reverse = false,
  flat = false,
  itemClassName = "",
  className = "",
  trackClassName = "",
  label,
  style,
}: MarqueeProps) {
  return (
    <div
      className={`marquee ${flat ? "marquee--flat" : ""} ${reverse ? "marquee--reverse" : ""} ${className}`}
      style={{ ["--marquee-duration" as string]: `${duration}s`, ...style }}
      role={label ? "region" : undefined}
      aria-label={label}
    >
      <div className={`marquee__track items-center ${trackClassName}`}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 ? true : undefined}>
            {items.map((item, i) => (
              <div key={i} className={`shrink-0 ${itemClassName}`}>
                {item}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
