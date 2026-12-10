import { ArrowRight, Instagram, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { trackEvent } from "@/lib/analytics";
import { FOLLOW, HEARTFULNESS_LOGO, SOURCES } from "./config";
import { useMeditationCopy } from "./copy";
import { phaseAt, useNow } from "./time";
import { ShareRow } from "./PreRegister";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 10. The close ("let's make it even bigger", Simone 10 Dec): the tagline, set huge, and the asks in order: pre-register,
 * follow @passkindnessforward, follow @joinpasa, share the invitation. Then the season's lines and paragraph, where the
 * page's ribbon turns its last loop and ends in a long tapered tip, and the official partner logos and sources.
 */

const LOGOS = [
  { name: "Kindness Forward", src: "/logo-PKF-horizontal-color.png", h: "h-9 md:h-11" },
  { name: "Heartfulness", src: HEARTFULNESS_LOGO, h: "h-8 md:h-10" },
  { name: "HeartMath Institute", src: "/partners/nonprofits_hmi-logo.png", h: "h-10 md:h-12" },
  { name: "InTruth", src: "/partners/corporate_intruth.svg", h: "h-5 md:h-6" },
];

export default function Finale() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const phase = phaseAt(useNow(60_000));
  const [taglineA, taglineB] = (() => {
    const t = m.finale.tagline;
    const i = t.indexOf(". ");
    return i > 0 ? [t.slice(0, i + 1), t.slice(i + 2)] : [t, ""];
  })();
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
    <section id="finale" className="relative overflow-hidden bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        {/* the tagline, huge */}
        <motion.p
          className="font-extrabold text-pkf-navy"
          style={{ fontSize: "clamp(2.6rem, 0.9rem + 5.4vw, 6.4rem)", lineHeight: 1, letterSpacing: "-0.05em" }}
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, margin: "0px 0px -12% 0px" }}
        >
          <span className="block">
            <span className="rise-mask">
              <motion.span className="rise-word hl-heavy" {...line(0)}>
                {taglineA}
              </motion.span>
            </span>
          </span>
          {taglineB && (
            <span className="mt-1 block">
              <span className="rise-mask !overflow-visible">
                <motion.span className="rise-word hl-heavy" {...line(0.14)}>
                  <span className="tag-bar tag-bar--magenta inline-block -rotate-[1.2deg]">{taglineB}</span>
                </motion.span>
              </span>
            </span>
          )}
        </motion.p>

        <div className="mt-10 grid grid-cols-1 gap-8 md:mt-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <motion.h2 {...fade()} className="text-pkf-navy" style={{ fontSize: "clamp(1.8rem, 1rem + 2.2vw, 3rem)", lineHeight: 1.08, letterSpacing: "-0.03em" }}>
              <span className="hl-heavy">{m.finale.h2}</span>
            </motion.h2>
            <motion.p {...fade(0.08)} className="lede mt-5 font-medium">
              {m.finale.body}
            </motion.p>
          </div>

          {/* the asks, in order */}
          <motion.div {...fade(0.12)} className="relative flex flex-col gap-4 rounded-[6px] bg-white p-6 shadow-[0_0_0_2px_#0e234b,0_40px_60px_-40px_rgba(14,35,75,0.7)] md:p-8 lg:col-span-6">
            {phase === "before" && (
              <Magnetic className="self-start">
                <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "finale" })} className="btn-pkf btn-pkf--xl">
                  {m.hero.cta}
                  <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                </a>
              </Magnetic>
            )}
            <ul className="flex flex-col gap-2 border-t-2 border-pkf-hair pt-4 sm:flex-row sm:flex-wrap">
              {FOLLOW.map((f) => (
                <li key={f.handle}>
                  <a href={f.href} target="_blank" rel="noopener noreferrer" className="md-chip" onClick={() => trackEvent("follow_click", { handle: f.handle, placement: "meditation_finale" })}>
                    <Instagram size={17} aria-hidden="true" />
                    {m.finale.follow.replace("{h}", f.handle)}
                  </a>
                </li>
              ))}
            </ul>
            <div className="border-t-2 border-pkf-hair pt-4">
              <button type="button" onClick={() => setSharing((v) => !v)} aria-expanded={sharing} className="btn-pkf-line text-base">
                <Share2 size={18} aria-hidden="true" /> {m.finale.share}
              </button>
              <AnimatePresence initial={false}>
                {sharing && (
                  <motion.div key="share" initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="mt-4">
                    <ShareRow />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        {/* the season: the lines and the paragraph, shorter */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:mt-20 lg:grid-cols-12 lg:gap-12">
          <motion.p {...fade()} className="font-extrabold text-pkf-navy lg:col-span-5" style={{ fontSize: "clamp(1.6rem, 1rem + 1.6vw, 2.4rem)", lineHeight: 1.12, letterSpacing: "-0.03em" }}>
            <span className="hl-light block">{m.finale.l1}</span>
            <span className="block">{m.finale.l2}</span>
            <span className="block text-pkf-magenta">{m.finale.l3}</span>
          </motion.p>
          <motion.div {...fade(0.08)} className="lg:col-span-7">
            <p className="text-base font-medium leading-relaxed text-pkf-navy md:text-lg">{m.finale.season}</p>
            <Link
              to="/commit?utm_source=pasalopalante&utm_medium=meditation_page&utm_campaign=wmd2026"
              onClick={() => trackEvent("pledge_click", { placement: "meditation_finale" })}
              className="group mt-2 inline-flex min-h-11 items-center gap-2 text-base font-extrabold text-pkf-navy underline decoration-pkf-sky decoration-2 underline-offset-4 hover:text-pkf-magenta"
            >
              {m.finale.pledge}
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>

      {/* the ribbon's last loop, ending in its tip */}
      <div ref={band} className="md-band" />

      <div className={`${WRAP} pb-16 md:pb-20`}>
        {/* official logos only, as supplied, straight on the page (never on a white box) */}
        <p className="text-base font-extrabold text-pkf-navy">{m.finale.partners}</p>
        <ul className="mt-5 flex flex-wrap items-center gap-x-10 gap-y-7 border-t-2 border-pkf-hair pt-7 md:gap-x-16">
          {LOGOS.map((l) => (
            <li key={l.name} className="flex items-center">
              <img src={l.src} alt={m.finale.logoAlt.replace("{name}", l.name)} loading="lazy" className={`${l.h} w-auto max-w-full object-contain`} />
            </li>
          ))}
        </ul>

        <div className="mt-10 text-base font-medium leading-relaxed text-pkf-navy/80">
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
              <a href={SOURCES.ani} target="_blank" rel="noopener noreferrer" className="md-tap py-1 underline underline-offset-2 hover:text-pkf-magenta">
                {m.finale.srcAni}
              </a>
            </li>
            <li>
              <a href={SOURCES.estimate} target="_blank" rel="noopener noreferrer" className="md-tap py-1 underline underline-offset-2 hover:text-pkf-magenta">
                {m.finale.srcEstimate}
              </a>
            </li>
            <li className="py-1">{m.finale.srcRelease}</li>
            <li className="py-1">{m.finale.photoCredit}</li>
          </ul>
        </div>
      </div>
      <Thread order={9} band={band} loopAt={0.45} />
    </section>
  );
}
