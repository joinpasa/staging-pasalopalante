import { useEffect, useRef, useState } from "react";

/**
 * The rendered size of an element, kept up to date with a ResizeObserver. The account pages use it to give a
 * ribbon a viewBox that matches its box exactly, so it is drawn at 1:1 and keeps its real thickness on screen.
 * Returns null until the first measurement.
 */
export function useAccountBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      if (!w || !h) return;
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}
