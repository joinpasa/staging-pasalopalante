import { motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { Wipe } from "@/components/redesign/story/ui";
import { HEARTFULNESS_LOGO, PHOTOS } from "./config";
import { useMeditationCopy } from "./copy";
import { DriftImg } from "./scroll";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 5. Heartfulness, our partner (Simone, 10 Dec: "good branding for Heartfulness"). Their official logo as supplied (never
 * redrawn, recoloured or boxed), then last year's meditation in one plain sentence (Simone, 11 Dec) beside Daaji's words.
 */

export default function Heartfulness() {
  const m = useMeditationCopy();
  const h = m.heartfulness;
  const reduce = useReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="heartfulness" className="relative scroll-mt-24 md-sec bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-12">
          <div className="md:col-span-7">
            {/* the official logo, large and straight on the page */}
            <motion.img {...fade()} src={HEARTFULNESS_LOGO} alt="Heartfulness" width={316} height={86} loading="lazy" className="h-12 w-auto md:h-16" />
            <motion.p {...fade(0.05)} className="tag-bar tag-bar--gold mt-6 text-base font-extrabold md:text-lg">
              {h.kicker}
            </motion.p>
            <RiseHeadline className="display-lg mt-4 text-pkf-navy" lines={[{ segs: [{ text: h.h2, className: "hl-heavy" }] }]} />
            <motion.p {...fade(0.08)} className="lede mt-6 font-medium">
              {h.about}
            </motion.p>
            <motion.p {...fade(0.12)} className="mt-4 max-w-[38rem] text-lg font-bold leading-relaxed text-pkf-navy">
              {h.partner}
            </motion.p>
          </div>
          <div className="md:col-span-5">
            <Wipe from="left" className="photo-card aspect-[16/10] w-full md:aspect-[5/6]">
              <DriftImg
                src={PHOTOS.elders.src}
                srcSet={`${PHOTOS.elders.small} 640w, ${PHOTOS.elders.src} 1100w`}
                sizes="(min-width: 768px) 40vw, 90vw"
                alt={h.photoAlt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: "50% 50%" }}
              />
            </Wipe>
          </div>
        </div>

        {/* last year's meditation, and Daaji's words */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:mt-16 md:grid-cols-2 lg:gap-6">
          <motion.div {...fade(0.05)} className="flex flex-col justify-center rounded-[6px] p-6 text-pkf-navy md:p-8" style={{ background: "#fdb813" }}>
            <p className="text-base font-extrabold md:text-lg">{h.estimateLead}</p>
            <p className="mt-1 font-extrabold leading-none tracking-[-0.05em]" style={{ fontSize: "clamp(2.8rem, 1.6rem + 3vw, 4.4rem)" }}>
              {h.estimate}
            </p>
            <p className="mt-3 max-w-[30rem] text-base font-bold leading-relaxed md:text-lg">{h.estimateLabel}</p>
          </motion.div>
          {/* the ribbon tucks in behind this card, so it doesn't fade in */}
          <figure ref={cardRef} className="relative flex flex-col justify-center overflow-hidden rounded-[6px] bg-pkf-sky py-7 pe-6 ps-8 text-pkf-navy md:py-8 md:pe-8 md:ps-10">
            <span className="absolute inset-y-0 start-0 w-[6px] bg-pkf-gold" aria-hidden="true" />
            <blockquote className="font-bold" style={{ fontSize: "clamp(1.3rem, 1rem + 0.8vw, 1.65rem)", lineHeight: 1.3, letterSpacing: "-0.015em" }}>
              <p>“{h.daaji}”</p>
            </blockquote>
            <figcaption className="mt-4 text-base font-extrabold">
              {h.daajiBy}
              {h.daajiNote && <span className="font-semibold"> · {h.daajiNote}</span>}
            </figcaption>
          </figure>
        </div>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={4} band={band} loopAt={0.26} tuck={cardRef} />
    </section>
  );
}
