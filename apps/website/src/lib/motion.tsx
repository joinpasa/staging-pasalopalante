import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// The phone "Get the app" ribbon moves the page down while it is up (InstallPrompt in packages/shared): measure the
// scroll triggers again when it comes and goes, so pinned and scrubbed parts still start where they should. The safe
// refresh waits until any scroll in progress has stopped.
if (typeof window !== "undefined") window.addEventListener("install-ribbon-resize", () => ScrollTrigger.refresh(true));

export { gsap, ScrollTrigger };

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Shared easing for the whole site: quick out, soft landing. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Smooth scrolling with Lenis, kept in step with GSAP ScrollTrigger. Off for people who ask for reduced motion and
 * on touch devices (native scrolling feels better there). Wrap a page's content once.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches) return;
    const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // smoothScrollTo (packages/shared) stops Lenis's coasting through this before it glides the page somewhere
    const w = window as unknown as { __pkfLenis?: Lenis };
    w.__pkfLenis = lenis;
    return () => {
      if (w.__pkfLenis === lenis) delete w.__pkfLenis;
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return <>{children}</>;
}
