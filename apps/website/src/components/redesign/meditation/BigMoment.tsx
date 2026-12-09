import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { Magnetic, RiseHeadline } from "@/components/home/motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { RollingNumber, Wipe } from "@/components/redesign/story/ui";
import { PHOTOS, SHOW_COUNT_FROM, SOURCES } from "./config";
import { useMeditationCopy } from "./copy";
import { useRegistrationCount } from "./data";
import { phaseAt, useNow } from "./time";
import { DriftImg, Parallax } from "./scroll";

/*
 * "Talk about how big this is" (Chin). Heartfulness's 2025 numbers, each with its source: the Guinness World Records
 * title (theirs) rolls in as the section's one motion moment; the 20 million is always their estimate and sits on its
 * own card, never next to the word Guinness. Then Heartfulness's pledge for Global Kindness Season and Daaji's words
 * (their press release, 28 Nov 2026), and this year's ask: bigger, with your help.
 */

const srcLink = "font-bold underline underline-offset-2 hover:text-pkf-magenta";

export default function BigMoment() {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = useReducedMotion();
  const { data: count } = useRegistrationCount();
  const phase = phaseAt(useNow(60_000));
  const showCount = count != null && count >= SHOW_COUNT_FROM;
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="big" className="relative scroll-mt-24 overflow-hidden bg-white py-20 md:py-28">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <RiseHeadline
              className="display-lg text-pkf-navy"
              lines={[
                { segs: [{ text: m.big.h2a, className: "hl-light" }], className: "text-[0.62em] leading-[1.25]" },
                { segs: [{ text: m.big.h2b, className: "hl-heavy" }] },
              ]}
            />

            {/* Heartfulness's Guinness World Records title, rolling in */}
            <div className="mt-12">
              <p className="font-extrabold leading-none tracking-[-0.05em] text-pkf-magenta" style={{ fontSize: "clamp(3.6rem, 1.2rem + 8.4vw, 9rem)" }}>
                <RollingNumber value={357635} locale={lang === "es" ? "es-PR" : "en-US"} placeholder="357,635" />
              </p>
              <p className="mt-3 max-w-[30rem] text-xl font-extrabold leading-snug text-pkf-navy md:text-2xl">{m.big.recordLabel}</p>
              <p className="mt-3 max-w-[34rem] text-sm font-medium leading-relaxed text-pkf-navy/80 md:text-[0.95rem]">
                {m.big.recordNote}{" "}
                <a href={SOURCES.guinness} target="_blank" rel="noopener noreferrer" className={`${srcLink} text-pkf-navy`}>
                  {m.hero.source}
                </a>
              </p>
            </div>

            {/* Heartfulness's estimate: always theirs, on its own card */}
            <motion.div
              {...fade(0.1)}
              className="mt-12 max-w-[560px] -rotate-[0.8deg] rounded-[6px] px-6 py-7 text-pkf-navy shadow-[0_30px_50px_-34px_rgba(14,35,75,0.7)] md:px-8 md:py-8"
              style={{ background: "#fdb813" }}
            >
              <p className="text-[2.8rem] font-extrabold leading-none tracking-[-0.04em] md:text-[3.8rem]">{m.big.estimate}</p>
              <p className="mt-2 text-lg font-extrabold leading-snug md:text-xl">{m.big.estimateLabel}</p>
              <p className="mt-2 text-sm font-semibold leading-relaxed md:text-[0.95rem]">
                {m.big.estimateNote}{" "}
                <a href={SOURCES.estimate} target="_blank" rel="noopener noreferrer" className={srcLink}>
                  {m.hero.source}
                </a>
              </p>
            </motion.div>
          </div>

          {/* two real moments of people meditating together, layered */}
          <div className="relative lg:col-span-5">
            <div className="relative mx-auto aspect-[5/6] w-full max-w-[520px] lg:mt-6">
              {/* three depths: the magenta block drifts slowest, the far photo a little faster, the near one fastest */}
              <Parallax className="!absolute" style={{ left: "18%", top: "6%", right: "-4%", bottom: "20%" }} from={-30} to={30}>
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{ background: "#d81b60", borderRadius: 6 }}
                  initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
                  whileInView={{ clipPath: "inset(0 0 0% 0)" }}
                  viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                  transition={{ duration: 1, ease: [0.77, 0, 0.18, 1] }}
                />
              </Parallax>
              <Parallax className="!absolute" style={{ left: "0%", top: "0%", width: "92%", height: "52%" }} from={50} to={-50}>
                <Wipe from="right" className="photo-card h-full w-full">
                  <DriftImg
                    src={PHOTOS.circle.src}
                    srcSet={`${PHOTOS.circle.small} 640w, ${PHOTOS.circle.src} 1100w`}
                    sizes="(min-width: 1024px) 480px, 88vw"
                    alt={m.big.photoCircle}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: "50% 40%" }}
                  />
                </Wipe>
              </Parallax>
              <Parallax className="!absolute z-[1]" style={{ left: "10%", top: "48%", width: "84%", height: "48%" }} from={130} to={-90}>
                <Wipe from="bottom" delay={0.25} className="photo-card h-full w-full ring-[6px] ring-white">
                  <DriftImg
                    src={PHOTOS.elders.src}
                    srcSet={`${PHOTOS.elders.small} 640w, ${PHOTOS.elders.src} 1100w`}
                    sizes="(min-width: 1024px) 440px, 80vw"
                    alt={m.big.photoElders}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: "50% 55%" }}
                  />
                </Wipe>
              </Parallax>
            </div>
          </div>
        </div>

        {/* Heartfulness in Global Kindness Season: its pledge, and Daaji's words (Heartfulness press release, 28 Nov 2026) */}
        <div className="mt-20 grid grid-cols-1 gap-10 border-t-[3px] border-pkf-navy pt-10 lg:grid-cols-12 lg:gap-10">
          <motion.div {...fade()} className="text-pkf-navy lg:col-span-6">
            <p className="text-sm font-extrabold text-pkf-magenta md:text-base">{m.big.partnerLabel}</p>
            <p className="mt-4">
              <span className="block text-lg font-bold md:text-xl">{m.big.partnerMore}</span>
              <span
                className="block font-extrabold leading-[0.95] tracking-[-0.045em] text-pkf-orange"
                style={{ fontSize: "clamp(3.1rem, 1.6rem + 4.2vw, 5.8rem)" }}
              >
                {m.big.partnerNumber}
              </span>
              <span className="mt-2 block text-xl font-extrabold leading-snug md:text-2xl">{m.big.partnerUnit}</span>
            </p>
            <p className="mt-4 max-w-[36rem] text-base font-medium leading-relaxed md:text-[1.05rem]">{m.big.partnerBody}</p>
          </motion.div>
          <motion.figure
            {...fade(0.1)}
            className="relative self-center overflow-hidden rounded-[6px] bg-pkf-sun-wash py-8 pe-7 ps-9 text-pkf-navy md:py-10 md:pe-10 md:ps-12 lg:col-span-6"
          >
            <span className="absolute inset-y-0 start-0 w-[6px] bg-pkf-gold" aria-hidden="true" />
            <blockquote className="font-bold" style={{ fontSize: "clamp(1.4rem, 1rem + 1.15vw, 2rem)", lineHeight: 1.28, letterSpacing: "-0.02em" }}>
              <p>“{m.big.quote}”</p>
            </blockquote>
            <figcaption className="mt-5 text-base font-extrabold">
              {m.big.quoteBy}
              {m.big.quoteNote && <span className="font-medium text-pkf-navy/75"> · {m.big.quoteNote}</span>}
            </figcaption>
          </motion.figure>
        </div>

        {/* this year: bigger, with your help */}
        {phase === "before" && (
          <motion.div {...fade()} className="mt-16 grid grid-cols-1 items-end gap-8 lg:grid-cols-12 lg:gap-10 md:mt-20">
            <h3 className="text-pkf-navy lg:col-span-6" style={{ fontSize: "clamp(1.9rem, 1rem + 2.4vw, 3.3rem)", lineHeight: 1.05, letterSpacing: "-0.03em" }}>
              <span className="hl-light block">{m.big.biggerA}</span>
              <span className="hl-heavy block">{m.big.biggerB}</span>
            </h3>
            <div className="flex flex-col items-start gap-6 lg:col-span-6">
              <p className="lede font-medium">{m.big.biggerBody}</p>
              {showCount && (
                <p className="flex items-baseline gap-3 text-pkf-navy">
                  <span className="text-4xl font-extrabold tracking-[-0.03em] md:text-5xl">
                    <RollingNumber value={count} locale={lang === "es" ? "es-PR" : "en-US"} placeholder="0,000" />
                  </span>
                  <span className="text-base font-bold">{m.big.count}</span>
                </p>
              )}
              <Magnetic>
                <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "bigger" })} className="btn-pkf text-base">
                  {m.hero.cta}
                  <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </a>
              </Magnetic>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
