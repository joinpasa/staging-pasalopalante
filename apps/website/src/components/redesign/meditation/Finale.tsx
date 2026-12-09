import { ArrowRight, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { loop, pt } from "@/lib/ribbon";
import { Magnetic } from "@/components/home/motion";
import { HANDLES } from "@/components/redesign/story/ui";
import { trackEvent } from "@/lib/analytics";
import { HEARTFULNESS_LOGO, SOURCES } from "./config";
import { useMeditationCopy } from "./copy";

/*
 * The close: the tagline ("Meditate for peace. Act with kindness. Pass it forward."), the season it belongs to, and the
 * calls to action in the team's order (Chin, 2 Dec): join the movement; follow and share @joinpasa, @te.amo_pr,
 * @passkindnessforward; register your pledge; amplify through the four ways to take part. A ribbon with its one loop
 * runs underneath, clear of the words. Then the official partner logos and the sources.
 */

// fractions of the tagline-and-actions block (desktop) and of the band (smaller screens)
const RIBBON_WIDE = [pt(1.06, 0.08), pt(0.9, 0.2), loop(0.74, 0.42), pt(0.78, 0.74), pt(1.06, 0.9)];
const RIBBON_BAND = [pt(-0.08, 0.26), pt(0.28, 0.42), loop(0.5, 0.48), pt(0.74, 0.38), pt(1.08, 0.2)];

const LOGOS = [
  { name: "Kindness Forward", src: "/logo-PKF-horizontal-color.png", h: "h-9 md:h-11" },
  { name: "Heartfulness", src: HEARTFULNESS_LOGO, h: "h-8 md:h-10" },
  { name: "HeartMath Institute", src: "/partners/nonprofits_hmi-logo.png", h: "h-10 md:h-12" },
  { name: "InTruth", src: "/partners/corporate_intruth.svg", h: "h-5 md:h-6" },
];

export default function Finale() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  // the actions card: the 3D ribbon knows it passes behind it, so it can turn over out of sight there
  const card = useRef<HTMLDivElement>(null);
  // the in-view trigger sits on the headline: the words start hidden inside their masks, where an observer can't see them
  const line = (delay: number) => ({
    variants: { hidden: { y: "110%" }, show: { y: "0%", transition: { duration: 0.9, ease: EASE, delay } } },
  });
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="finale" className="relative overflow-hidden bg-white pb-16 pt-16 md:pb-20 md:pt-24">
      <div className="relative">
        {/* desktop: the ribbon loops in the open space beside the tagline, then runs behind the actions card and off the
          right edge, clear of every word */}
        <SectionRibbon anchors={RIBBON_WIDE} wraps={[{ el: card, over: "behind" }]} tone="sky" px={68} pxSmall={30} wmin={60} wmax={72} scrub scrubStart="top 85%" scrubEnd="center 35%" className="hidden lg:block" />
        <div className="relative mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
          {/* the tagline across the full width, so each sentence keeps to one line on a laptop */}
          <motion.h2
            className="text-pkf-navy"
            style={{ fontSize: "clamp(2.3rem, 0.9rem + 3.9vw, 4.6rem)", lineHeight: 1.04, letterSpacing: "-0.04em" }}
            initial={reduce ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, margin: "0px 0px -12% 0px" }}
          >
            <span className="block">
              <span className="rise-mask">
                <motion.span className="rise-word hl-light" {...line(0)}>
                  {m.finale.l1}
                </motion.span>
              </span>
            </span>
            <span className="block">
              <span className="rise-mask">
                <motion.span className="rise-word hl-heavy" {...line(0.12)}>
                  {m.finale.l2}
                </motion.span>
              </span>
            </span>
            <span className="mt-1 block">
              <span className="rise-mask !overflow-visible">
                <motion.span className="rise-word hl-heavy" {...line(0.24)}>
                  <span className="tag-bar tag-bar--magenta inline-block -rotate-[1.2deg]">{m.finale.l3}</span>
                </motion.span>
              </span>
            </span>
          </motion.h2>

          <div className="mt-10 grid grid-cols-1 gap-12 md:mt-12 lg:grid-cols-12 lg:gap-10">
            <motion.p {...fade(0.3)} className="lede max-w-[38rem] font-medium lg:col-span-6">
              {m.finale.body}
            </motion.p>

            {/* the calls to action, in order */}
            <motion.div
              ref={card}
              {...fade(0.15)}
              className="relative z-[2] flex flex-col gap-3 rounded-[6px] bg-white p-6 shadow-[0_0_0_2px_#0e234b,0_40px_60px_-40px_rgba(14,35,75,0.7)] md:p-7 lg:col-span-5 lg:col-start-8 lg:self-start"
            >
              <Magnetic className="self-start">
                <Link to="/#get-involved-inline" onClick={() => trackEvent("join_click", { placement: "meditation_finale" })} className="btn-pkf text-base">
                  <span className="tabular opacity-80">1</span> {m.finale.join}
                  <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </Link>
              </Magnetic>
              <div className="border-t-2 border-pkf-hair pt-3">
                <p className="text-base font-extrabold text-pkf-navy">
                  <span className="tabular me-2 text-pkf-magenta">2</span>
                  {m.finale.follow}
                </p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {HANDLES.map((h) => (
                    <li key={h.handle}>
                      <a
                        href={h.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="md-chip"
                        onClick={() => trackEvent("follow_click", { handle: h.handle, placement: "meditation_finale" })}
                      >
                        <Instagram size={17} aria-hidden="true" />
                        {h.handle}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to="/commit?utm_source=pasalopalante&utm_medium=meditation_page&utm_campaign=wmd2026"
                onClick={() => trackEvent("pledge_click", { placement: "meditation_finale" })}
                className="group flex min-h-11 items-center justify-between gap-3 border-t-2 border-pkf-hair pt-3 text-base font-extrabold text-pkf-navy hover:text-pkf-magenta"
              >
                <span>
                  <span className="tabular me-2 text-pkf-magenta">3</span>
                  {m.finale.pledge}
                </span>
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                to="/get-involved"
                className="group flex min-h-11 items-center justify-between gap-3 border-t-2 border-pkf-hair pt-3 text-base font-extrabold text-pkf-navy hover:text-pkf-magenta"
              >
                <span>
                  <span className="tabular me-2 text-pkf-magenta">4</span>
                  {m.finale.amplify}
                </span>
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      {/* phones and tablets: the ribbon has a band of its own between the actions and the logos */}
      <div className="pointer-events-none relative mt-8 h-[300px] md:h-[460px] lg:hidden" aria-hidden="true">
        <SectionRibbon anchors={RIBBON_BAND} tone="sky" px={68} pxSmall={30} wmin={60} wmax={72} scrub scrubStart="top 90%" scrubEnd="bottom 45%" />
      </div>

      <div className="relative mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        {/* official logos only, as supplied, straight on the page (never on a white box) */}
        <div className="relative z-[2] mt-6 md:mt-8 lg:mt-24">
          <p className="text-base font-extrabold text-pkf-navy">{m.finale.partners}</p>
          <ul className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-7 border-t-2 border-pkf-hair pt-7 md:gap-x-16">
            {LOGOS.map((l) => (
              <li key={l.name} className="flex items-center">
                <img src={l.src} alt={m.finale.logoAlt.replace("{name}", l.name)} loading="lazy" className={`${l.h} w-auto max-w-full object-contain`} />
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-[2] mt-10 text-sm font-medium leading-relaxed text-pkf-navy/80">
          <p className="font-extrabold text-pkf-navy">{m.finale.sources}</p>
          <ul className="mt-1 flex flex-col">
            <li>
              <a href={SOURCES.un} target="_blank" rel="noopener noreferrer" className="md-tap py-1 underline underline-offset-2 hover:text-pkf-magenta">
                {m.finale.srcUn}
              </a>
            </li>
            <li>
              <a href={SOURCES.guinness} target="_blank" rel="noopener noreferrer" className="md-tap py-1 underline underline-offset-2 hover:text-pkf-magenta">
                {m.finale.srcGuinness}
              </a>
            </li>
            <li>
              <a href={SOURCES.estimate} target="_blank" rel="noopener noreferrer" className="md-tap py-1 underline underline-offset-2 hover:text-pkf-magenta">
                {m.finale.srcEstimate}
              </a>
            </li>
            <li>{m.finale.srcRelease}</li>
            <li>{m.finale.photoCredit}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
