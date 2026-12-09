import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Scrolls to the element named by the URL hash (e.g. /privacy#sms) once the
 * page has rendered. Pages are lazy-loaded, so the browser's own jump-to-
 * anchor fires before the target exists — this retries briefly until it
 * does. Pair the target with a scroll-margin class so the fixed header
 * doesn't cover it.
 *
 * The jump is instant: with the site's smooth scrolling (html { scroll-behavior:
 * smooth }, on phones and tablets) an animated jump was cut short as the page
 * measured itself while loading, and the visitor was left at the top. Pictures
 * and fonts that arrive afterwards can still move the target, so it is checked
 * again twice and put back in place, unless the visitor has started scrolling.
 */
export function useScrollToHash() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    let timer: number | undefined;
    const later: number[] = [];
    let touched = false;
    const onTouch = () => {
      touched = true;
    };
    const opts = { passive: true } as const;
    window.addEventListener("wheel", onTouch, opts);
    window.addEventListener("touchstart", onTouch, opts);
    window.addEventListener("keydown", onTouch);
    const jump = (el: HTMLElement) => el.scrollIntoView({ behavior: "instant", block: "start" });
    const settle = () => {
      const el = document.getElementById(id);
      // a sticky target sits at its own sticky offset once it has landed: nothing to put right there
      if (!el || touched || getComputedStyle(el).position === "sticky") return;
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - margin) > 4) jump(el);
    };
    const attempt = () => {
      const el = document.getElementById(id);
      if (el) {
        jump(el);
        later.push(window.setTimeout(settle, 600), window.setTimeout(settle, 1500));
        return;
      }
      if (tries++ < 20) timer = window.setTimeout(attempt, 100);
    };
    attempt();
    return () => {
      window.clearTimeout(timer);
      later.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("wheel", onTouch);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("keydown", onTouch);
    };
  }, [hash]);
}
