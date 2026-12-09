import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { useMeditationCopy } from "./copy";
import { phaseAt, useNow } from "./time";

/*
 * Phones: most people open this page from Instagram or WhatsApp, so the Pre-register button stays within thumb reach.
 * It waits until the opening and its own button have scrolled away, steps aside once the form is on screen (and for
 * the close after it), waits while the five-minute pause is running, and goes for good after someone registers.
 * Bottom centre, clear of the back-to-top button on the left and the chat button on the right. It also steps aside
 * while a link or button of the page passes under it, and while one of the page's own Pre-register buttons is on screen.
 */
export default function StickyRegister() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const now = useNow(60_000);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [inReach, setInReach] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [breathing, setBreathing] = useState(false);

  useEffect(() => {
    const onDone = () => setRegistered(true);
    const onPause = (e: Event) => setBreathing(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener("md:registered", onDone);
    window.addEventListener("md:pause", onPause);
    return () => {
      window.removeEventListener("md:registered", onDone);
      window.removeEventListener("md:pause", onPause);
    };
  }, []);

  useEffect(() => {
    const phone = window.matchMedia("(max-width: 767.98px)");
    let raf = 0;
    let timer = 0;
    let lastBlocked = -Infinity;
    // something under the button's spot (bottom centre) that someone might want to tap, or one of the page's own
    // Pre-register buttons already on screen
    const blocked = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      for (const y of [vh - 72, vh - 48, vh - 26])
        for (const x of [vw / 2 - 96, vw / 2, vw / 2 + 96])
          for (const el of document.elementsFromPoint(x, y)) {
            if (wrapRef.current?.contains(el)) continue;
            if (el.closest("a[href], button, input, select, textarea, summary, [role='button']")) return true;
            break; // only what is on top there
          }
      for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href="#register"]')) {
        if (wrapRef.current?.contains(a)) continue;
        const r = a.getBoundingClientRect();
        if (r.height > 0 && r.top >= 0 && r.bottom <= vh) return true;
      }
      return false;
    };
    const check = () => {
      raf = 0;
      const top = document.getElementById("top");
      const form = document.getElementById("register");
      if (!phone.matches || !top || !form) return setInReach(false);
      const passedOpening = top.getBoundingClientRect().bottom < 0;
      const formAhead = form.getBoundingClientRect().top > window.innerHeight * 0.9;
      const now = performance.now();
      if (passedOpening && formAhead && blocked()) lastBlocked = now;
      // a short hold, so the button does not flicker while a row of links scrolls past
      const clear = now - lastBlocked > 350;
      setInReach(passedOpening && formAhead && clear);
      window.clearTimeout(timer);
      if (!clear) timer = window.setTimeout(onScroll, 400);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    phone.addEventListener("change", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      phone.removeEventListener("change", onScroll);
    };
  }, []);

  const show = inReach && !registered && !breathing && phaseAt(now) === "before";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="sticky-register"
          ref={wrapRef}
          className="fixed inset-x-0 z-40 flex justify-center md:hidden"
          style={{ bottom: "max(22px, calc(env(safe-area-inset-bottom) + 12px))", pointerEvents: "none" }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <a
            href="#register"
            onClick={() => trackEvent("meditation_preregister_click", { placement: "sticky_phone" })}
            className="btn-pkf text-base shadow-[0_14px_28px_-12px_rgba(14,35,75,0.55)]"
            style={{ pointerEvents: "auto" }}
          >
            {m.hero.cta}
            <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
