const NAVBAR_OFFSET = 96;

/** The longest step one frame may take, in ms: about two frames at 60 fps. */
const MAX_FRAME_STEP = 34;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** The website's smooth scrolling (Lenis, apps/website/src/lib/motion.tsx) registers itself here while it runs. */
type SmoothScroller = { reset?: () => void };

/** Stops the glide in progress, if any. */
let stopCurrent: (() => void) | null = null;

/** Soft, eased scroll to an element id, offset for the fixed navbar. Never
 *  uses scrollIntoView or CSS scroll-behavior — duration scales with
 *  distance so short and long scrolls both feel unhurried but not slow.
 *
 *  The glide moves by frames, not by the clock: a slow frame (a long list
 *  appearing, big pictures being painted) used to make the page leap ahead
 *  in one go. Any smooth-scroll coasting from the visitor's own last wheel
 *  turn is stopped first, so the two never pull the page different ways,
 *  and the visitor scrolling, touching or pressing a key ends the glide
 *  (Simone, 14 Dec 2026: the partners page jumped when picking a group). */
export function smoothScrollTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;

  stopCurrent?.();
  (window as unknown as { __pkfLenis?: SmoothScroller }).__pkfLenis?.reset?.();

  const startY = window.scrollY;
  const targetY = startY + el.getBoundingClientRect().top - NAVBAR_OFFSET;
  const distance = targetY - startY;
  const duration = Math.min(1600, Math.max(900, Math.abs(distance) * 0.55));

  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, targetY);
    return;
  }

  let played = 0;
  let last = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
    if (stopCurrent === stop) stopCurrent = null;
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  stopCurrent = stop;

  function step(now: number) {
    played += Math.min(MAX_FRAME_STEP, Math.max(0, now - last));
    last = now;
    const t = Math.min(1, played / duration);
    window.scrollTo(0, startY + distance * easeInOutCubic(t));
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  }
  frame = requestAnimationFrame(step);
}
