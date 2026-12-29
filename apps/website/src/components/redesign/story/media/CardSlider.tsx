import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useStoryCopy } from "@/components/redesign/story/copy";

/**
 * A row of cards that slides sideways (Argie, 30 Dec 2026: "make it like a sliding template so it won't be crowded"):
 * swipe on a phone, arrows on a computer, the arrow keys once the row has focus. The heading and the arrows share a line.
 * A row that already fits shows no arrows.
 */
export default function CardSlider({ heading, label, itemClassName, children }: { heading: ReactNode; label: string; itemClassName: string; children: ReactNode[] }) {
  const m = useStoryCopy().media;
  const reduce = useReducedMotion();
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const at = Math.abs(el.scrollLeft); // (negative in right-to-left languages)
    setEnds((e) => {
      const next = { start: at < 8, end: at > max - 8 };
      return e.start === next.start && e.end === next.end ? e : next;
    });
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, children.length]);

  const go = (dir: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: dir * rtl * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };

  const arrow =
    "flex h-12 w-12 items-center justify-center rounded-[4px] border-2 border-pkf-navy text-pkf-navy transition-colors duration-200 enabled:hover:bg-pkf-navy enabled:hover:text-white disabled:opacity-30";
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-5">
        <div className="min-w-0 [&_h3]:mb-0">{heading}</div>
        {!(ends.start && ends.end) && (
          <div className="flex shrink-0 gap-2">
            <button type="button" className={arrow} onClick={() => go(-1)} disabled={ends.start} aria-label={m.slideBack}>
              <ArrowLeft size={22} className="rtl:-scale-x-100" aria-hidden="true" />
            </button>
            <button type="button" className={arrow} onClick={() => go(1)} disabled={ends.end} aria-label={m.slideOn}>
              <ArrowRight size={22} className="rtl:-scale-x-100" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <ul
        ref={row}
        tabIndex={0}
        aria-label={label}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain px-5 pb-8 pt-1 [scrollbar-width:none] md:-mx-10 md:scroll-px-10 md:gap-5 md:px-10 lg:-mx-1 lg:scroll-px-1 lg:px-1 [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, i) => (
          <li key={i} className={`shrink-0 snap-start ${itemClassName}`}>
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}
