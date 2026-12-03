import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";

export interface DragCarouselProps {
  /** the cards; each is wrapped in a snap point and scaled down a little the further it is from the centre */
  items: ReactNode[];
  /** names the carousel for screen readers */
  label: string;
  prevLabel: string;
  nextLabel: string;
  /** a short line beside the arrows, e.g. "Drag or swipe to see more" */
  hint?: string;
  /** how much smaller the cards away from the centre are (default 0.12, so 88%) */
  shrink?: number;
  className?: string;
  /** padding at either end so the first and last cards can reach the centre */
  edge?: string;
}

/**
 * A row of cards you can drag (mouse), swipe (touch), scroll sideways, step with the arrow buttons, or move with the
 * arrow keys once it has focus. The card nearest the centre is full size and the rest shrink a little; it snaps to
 * the centre card. Reduced motion: no scaling and no smooth scrolling.
 */
export default function DragCarousel({ items, label, prevLabel, nextLabel, hint, shrink = 0.12, className = "", edge = "max(20px, calc(50% - 210px))" }: DragCarouselProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const centreRef = useRef(0);
  const [centre, setCentre] = useState(0);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const reduce = prefersReducedMotion();
    const rect = row.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    let best = 0;
    let bestD = Infinity;
    Array.from(row.children).forEach((child, i) => {
      const r = (child as HTMLElement).getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
      const inner = child.firstElementChild as HTMLElement | null;
      if (inner && !reduce) inner.style.transform = `scale(${1 - Math.min(1, d / (r.width * 1.1)) * shrink})`;
    });
    if (best !== centreRef.current) {
      centreRef.current = best;
      setCentre(best);
    }
  }, [shrink]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    let raf = 0;
    const onScroll = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          measure();
        });
    };
    measure();
    row.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      row.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [measure, items.length]);

  const go = useCallback((i: number) => {
    const row = rowRef.current;
    if (!row) return;
    const n = Math.max(0, Math.min(row.children.length - 1, i));
    const card = row.children[n] as HTMLElement;
    row.scrollTo({ left: card.offsetLeft - (row.clientWidth - card.offsetWidth) / 2, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const row = rowRef.current;
    if (!row) return;
    drag.current = { x: e.clientX, left: row.scrollLeft, moved: false };
    dragged.current = false;
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const row = rowRef.current;
    if (!d || !row) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      row.classList.add("is-dragging");
      row.setPointerCapture(e.pointerId);
    }
    if (d.moved) row.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    dragged.current = true;
    rowRef.current?.classList.remove("is-dragging");
    go(centreRef.current);
  };

  return (
    <div className={className}>
      <div
        ref={rowRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(centreRef.current + 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(centreRef.current - 1);
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (dragged.current) {
            e.preventDefault();
            e.stopPropagation();
            dragged.current = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        className="snap-row relative flex select-none items-center gap-4 overflow-x-auto py-6 focus-visible:outline-offset-[-4px] md:gap-6"
        style={{ paddingInline: edge, scrollPaddingInline: edge }}
      >
        {items.map((item, i) => (
          <div key={i} className="shrink-0" style={{ scrollSnapAlign: "center" }} aria-current={i === centre ? "true" : undefined}>
            <div className="origin-center transition-transform duration-200 ease-out">{item}</div>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-4 flex max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10 lg:px-14">
        {hint ? <p className="text-base font-bold text-pkf-navy">{hint}</p> : <span />}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => go(centre - 1)}
            disabled={centre === 0}
            aria-label={prevLabel}
            className="grid h-14 w-14 place-items-center rounded-[3px] border-2 border-pkf-navy bg-white text-pkf-navy transition-colors hover:bg-pkf-navy hover:text-white disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-pkf-navy"
          >
            <ArrowLeft size={24} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(centre + 1)}
            disabled={centre === items.length - 1}
            aria-label={nextLabel}
            className="grid h-14 w-14 place-items-center rounded-[3px] bg-pkf-magenta text-white transition-colors hover:bg-[#c0174f] disabled:opacity-35"
          >
            <ArrowRight size={24} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
