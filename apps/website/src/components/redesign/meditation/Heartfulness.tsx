import { ExternalLink } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { RollingNumber, Wipe } from "@/components/redesign/story/ui";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { HEARTFULNESS_LOGO, PHOTOS, SOURCES } from "./config";
import { useMeditationCopy } from "./copy";
import { DriftImg } from "./scroll";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 5. Heartfulness, our partner (Simone, 10 Dec: "good branding for Heartfulness", and last year's record in their own
 * media's words). Their official logo as supplied (never redrawn, recoloured or boxed). Their 2025 headline appears only
 * as a quotation with its attribution and source, because it joins the Guinness title (357,635 viewers) and their own
 * estimate (20 million in 175 countries); the two figures stand apart below it, each with its own source.
 */

const srcLink = "md-tap inline-flex items-center gap-1.5 font-bold underline decoration-2 underline-offset-[3px] hover:text-pkf-magenta";

export default function Heartfulness() {
  const m = useMeditationCopy();
  const h = m.heartfulness;
  const { lang } = useLanguage();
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

        {/* their 2025 headline, as a quotation */}
        <motion.figure {...fade()} className="relative mt-14 md:mt-20">
          <span aria-hidden="true" className="block select-none font-extrabold leading-[0.6] text-pkf-magenta" style={{ fontSize: "clamp(5rem, 3rem + 6vw, 9rem)" }}>
            {lang === "es" ? "«" : "“"}
          </span>
          <blockquote className="mt-2 max-w-[62rem] font-extrabold text-pkf-navy" style={{ fontSize: "clamp(1.75rem, 1rem + 2.6vw, 3.4rem)", lineHeight: 1.12, letterSpacing: "-0.03em" }}>
            <p>
              {h.quote}
              <span aria-hidden="true" className="text-pkf-magenta">
                {lang === "es" ? "»" : "”"}
              </span>
            </p>
          </blockquote>
          <figcaption className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-base font-semibold text-pkf-navy">
            <span className="h-[4px] w-10 rounded-[2px] bg-pkf-gold" aria-hidden="true" />
            <span className="font-extrabold">{h.quoteSource}</span>
            {h.quoteNote && <span className="text-pkf-navy/80">{h.quoteNote}</span>}
            <a href={SOURCES.ani} target="_blank" rel="noopener noreferrer" className={`${srcLink} text-pkf-navy`}>
              {h.srcAni} <ExternalLink size={15} aria-hidden="true" />
            </a>
          </figcaption>
        </motion.figure>

        {/* the two figures, each with its own source, and Daaji's words */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:mt-16 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          <motion.div {...fade(0.05)} className="flex flex-col rounded-[6px] bg-white p-6 text-pkf-navy shadow-[0_0_0_2px_#0e234b] md:p-7">
            <p className="font-extrabold leading-none tracking-[-0.05em] text-pkf-magenta" style={{ fontSize: "clamp(2.8rem, 1.6rem + 3vw, 4.4rem)" }}>
              <RollingNumber value={357635} locale={lang === "es" ? "es-PR" : "en-US"} placeholder="357,635" />
            </p>
            <p className="mt-3 text-base font-bold leading-relaxed">{h.recordLabel}</p>
            <a href={SOURCES.guinness} target="_blank" rel="noopener noreferrer" className={`${srcLink} mt-auto self-start pt-2`}>
              {m.hero.source}: {h.srcGuinness} <ExternalLink size={15} aria-hidden="true" />
            </a>
          </motion.div>
          <motion.div {...fade(0.12)} className="flex flex-col rounded-[6px] p-6 text-pkf-navy md:p-7" style={{ background: "#fdb813" }}>
            <p className="font-extrabold leading-none tracking-[-0.05em]" style={{ fontSize: "clamp(2.8rem, 1.6rem + 3vw, 4.4rem)" }}>
              {h.estimate}
            </p>
            <p className="mt-3 text-base font-bold leading-relaxed">{h.estimateLabel}</p>
            <a href={SOURCES.estimate} target="_blank" rel="noopener noreferrer" className={`${srcLink} mt-auto self-start pt-2`}>
              {m.hero.source}: {h.srcEstimate} <ExternalLink size={15} aria-hidden="true" />
            </a>
          </motion.div>
          {/* the ribbon tucks in behind this card, so it doesn't fade in */}
          <figure ref={cardRef} className="relative flex flex-col justify-center overflow-hidden rounded-[6px] bg-pkf-sky py-7 pe-6 ps-8 text-pkf-navy md:col-span-2 md:py-8 md:pe-8 md:ps-10 lg:col-span-1">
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
