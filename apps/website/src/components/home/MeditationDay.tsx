import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useHomeCopy } from "./copy";
import { FadeUp, FieldWipe, Magnetic, RiseHeadline, useScrubEach } from "./motion";
import "./home-golive.css";
import { ThreadPiece } from "./thread";

/*
 * World Meditation Day, 21 December 2026 (Chin, 8 Dec; wording from the team, 9 Dec): a slim bar at the very top of
 * the homepage and a bold call to action high on the page, both pointing at /meditation-day (the pre-registration
 * page). World Meditation Day was proclaimed by the UN General Assembly; we never show the UN emblem and never call
 * it an official UN event or a partnership with the UN. Both hide themselves once 22 December is over in Puerto Rico.
 */

export const MEDITATION_PATH = "/meditation-day";
// the event: Monday 21 December 2026, 10:30 AM Puerto Rico time (UTC-4 all year)
const EVENT_AT = new Date("2026-12-21T10:30:00-04:00");
// the first moment after 22 December in Puerto Rico
const HIDE_FROM = new Date("2026-12-23T00:00:00-04:00");
const DISMISS_KEY = "pkf-meditation-day-2026-bar";

/** True until the end of 22 December 2026, Puerto Rico time. */
export function meditationDayOn(now = new Date()) {
  return now < HIDE_FROM;
}

/** Days until 21 December in Puerto Rico (0 on the day itself). */
function daysToGo(now = new Date()) {
  const dayPR = (d: Date) => Math.floor((d.getTime() - 4 * 3_600_000) / 86_400_000);
  return Math.max(0, dayPR(EVENT_AT) - dayPR(now));
}

/** The slim bar above the hero: dismissible, and the choice is remembered on this device. */
export function MeditationBanner() {
  const c = useHomeCopy().meditation;
  const reduce = useReducedMotion();
  // decided on the first paint, so the bar is part of the page from the start: sliding it in a moment later pushed the
  // whole page down under the visitor's thumb (and every scroll-linked part below it out of place until re-measured)
  const [show, setShow] = useState(() => {
    if (!meditationDayOn()) return false;
    try {
      return window.localStorage.getItem(DISMISS_KEY) !== "1";
    } catch {
      return true; // storage blocked: show it
    }
  });

  const dismiss = () => {
    setShow(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.aside
          key="bar"
          aria-label={c.barLabel}
          /* (navy with white words, 10 Dec: Edith found the gold bar hard to read and asked for the dark look) */
          className="relative overflow-hidden bg-pkf-navy text-white"
          initial={reduce ? false : { height: 0 }}
          animate={{ height: "auto" }}
          exit={reduce ? { opacity: 0 } : { height: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 py-2 pe-1 ps-5 md:ps-10 lg:ps-14">
            {/* a dot that breathes in and out, slow, like the meditation itself */}
            <span className="meditate-dot relative hidden h-3 w-3 shrink-0 rounded-full bg-pkf-magenta sm:block" aria-hidden="true" />
            <Link
              to={MEDITATION_PATH}
              className="group flex min-h-[44px] min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 text-base leading-snug"
            >
              <strong className="font-extrabold">{c.barTitle}</strong>
              <span className="med-bar-body hidden font-semibold lg:inline">{c.barBody}</span>
              {/* phones, tablets and short computer screens (home-golive.css): the body is too long, so just the
                  teaser, kept to one line */}
              <span className="med-bar-kicker hidden whitespace-nowrap font-semibold min-[350px]:inline lg:hidden">{c.guestsKicker}</span>
              <span className="inline-flex items-center gap-1 font-extrabold text-pkf-gold underline decoration-2 underline-offset-4 group-hover:text-white">
                {c.cta}
                <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-[3px] transition-colors hover:bg-white/15"
              aria-label={c.barClose}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

/**
 * The bold call to action, right after the "why" story: a full-bleed sky field with a gold disc that breathes in and
 * out (four seconds each way, the pace of a calm breath) around the date, and the invitation beside it.
 */
/** the sealed guest circles: solid brand colours, each with a question mark */
const GUEST_TONES = ["bg-pkf-magenta text-white", "bg-pkf-orange text-white", "bg-pkf-gold text-pkf-navy", "bg-pkf-navy text-white", "bg-pkf-sky text-white"];

export function MeditationDayCta() {
  const [on] = useState(() => meditationDayOn());
  return on ? <MeditationDayCtaBody /> : null;
}

function MeditationDayCtaBody() {
  const c = useHomeCopy().meditation;
  const reduce = useReducedMotion();
  const days = daysToGo();
  // the date's disc rolls in and grows as the section comes up the screen (scrubbed; the breathing runs inside it)
  const ref = useRef<HTMLElement>(null);
  useScrubEach(ref, "[data-disc]", { scale: 0.45, rotation: -40, xPercent: -18 }, { scale: 1, rotation: 0, xPercent: 0 }, { start: "top 100%", end: "top 25%" });

  return (
    <section ref={ref} id="meditation-day" aria-labelledby="meditation-title" className="relative isolate overflow-hidden bg-white text-pkf-navy">
      {/* the sky field wipes in from the left as the story's last white page hands over */}
      <FieldWipe tone="bg-pkf-sky" from="left" />
      {/* the page's long ribbon (thread.tsx, piece 2) */}
      <ThreadPiece k={2} />
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-16 md:px-10 md:py-20 lg:grid-cols-12 lg:gap-12 lg:px-14 lg:py-24">
        {/* the date inside a breathing disc */}
        {/* (data-thread-avoid, 10 Dec: the disc grows and turns as it rolls in, and breathes, so a ribbon end tucked
            behind it showed as a cut end while it was small; the background ribbon now keeps clear of it) */}
        <div data-disc data-thread-avoid className="relative mx-auto mb-10 grid aspect-square w-[min(78vw,360px,38svh)] place-items-center md:w-[min(400px,38svh)] lg:col-span-5 lg:mb-0 lg:w-[min(36vw,480px,58svh)]">
          <span className={`breath-disc absolute inset-0 rounded-full bg-pkf-gold ${reduce ? "" : "breath-disc--on"}`} aria-hidden="true" />
          <span className={`breath-ring absolute inset-[-7%] rounded-full border-[3px] border-white ${reduce ? "" : "breath-ring--on"}`} aria-hidden="true" />
          <p className="relative text-center leading-none">
            <span className="giant block text-[clamp(7rem,4rem+12vw,13rem)] tracking-[-0.06em]">21</span>
            <span className="mt-1 block text-2xl font-extrabold md:text-3xl">{c.month}</span>
          </p>
          {!reduce && (
            // (data-thread-avoid: the words swap as the disc breathes, so the background ribbon keeps clear of the whole line)
            <p data-thread-avoid className="breath-words absolute -bottom-12 inset-x-0 text-center text-base font-bold md:text-lg" aria-hidden="true">
              <span className="breath-in">{c.breatheIn}</span>
              <span className="breath-out">{c.breatheOut}</span>
            </p>
          )}
        </div>

        <div className="lg:col-span-7">
          <FadeUp>
            <p className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h2"
            className="mt-6 text-[clamp(2.3rem,1rem+3.4vw,4.3rem)] leading-[1.03] tracking-[-0.035em]"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <span id="meditation-title" className="sr-only">
            {c.eyebrow}
          </span>
          <FadeUp delay={0.1}>
            <p className="tag-bar tag-bar--gold tag-tilt-r mt-7 text-lg font-extrabold md:text-xl">{c.when}</p>
            <p className="mt-5 max-w-[44ch] text-lg font-semibold leading-snug md:text-xl">{c.body}</p>
          </FadeUp>
          {/* the teaser (Simone, 10 Dec: people should think "who are these people, I have to sign up"): guests are
              coming, nobody is named; five sealed circles wait to be revealed */}
          <FadeUp delay={0.14} className="mt-7">
            <div data-guests className="max-w-[640px] rounded-[6px] bg-white p-5 md:p-6">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <ul className="flex" aria-hidden="true">
                  {GUEST_TONES.map((t, i) => (
                    <li
                      key={i}
                      className={`guest-seal grid h-11 w-11 place-items-center rounded-full border-[3px] border-white text-xl font-black md:h-12 md:w-12 ${t} ${i ? "-ms-2.5" : ""}`}
                      style={{ animationDelay: `${i * 0.35}s` }}
                    >
                      ?
                    </li>
                  ))}
                </ul>
                <p className="text-lg font-extrabold leading-tight md:text-xl">{c.guestsKicker}</p>
              </div>
              <p className="mt-3 text-base font-semibold leading-snug md:text-lg">{c.guests}</p>
            </div>
          </FadeUp>
          <FadeUp className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4" delay={0.18}>
            <Magnetic>
              <Link to={MEDITATION_PATH} className="btn-pkf btn-pkf--xl btn-pkf--white">
                {c.cta}
                <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            {days > 0 && (
              <p className="text-lg font-extrabold">
                {days === 1 ? c.oneDay : c.daysToGo.replace("{n}", String(days))}
              </p>
            )}
          </FadeUp>
          <p className="mt-3 max-w-[48ch] text-base font-bold">{c.linkNote}</p>
          <p className="mt-6 max-w-[52ch] text-base font-semibold">{c.note}</p>
        </div>
      </div>
    </section>
  );
}
