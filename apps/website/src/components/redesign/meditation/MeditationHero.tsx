import { ArrowRight, Heart, Instagram } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { EVENT_START, FOLLOW, HEARTFULNESS_LOGO, HERO_ZONES, PHOTOS, SOURCES } from "./config";
import { useMeditationCopy } from "./copy";
import { countdown, pad2, phaseAt, useNow, useTimeFormat, useVisitorZone } from "./time";
import { DriftImg } from "./scroll";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * The opening (v2, Simone 10 Dec): universal and inclusive first. The World Meditation Day line beside the official
 * Heartfulness logo, the UN wording, the headline, the three loves, the start time in India, New York and the UK
 * (worked out from EVENT_START, never typed), the lede, and the two asks: pre-register and follow us.
 *
 * No pin and no full-bleed photo any more: the photo is a framed card inside the content width with the sun rising
 * behind it, and the page's ribbon starts here, a long tapered tip in the right-hand margin. A plain section can't fall
 * out of step with the scroll (the old pinned opening did, after a phone's address bar resized it or a fast fling).
 */

const LOVE_COLOURS = ["#fdb813", "#f37023", "#d81b60"];

function Countdown() {
  const m = useMeditationCopy();
  const now = useNow();
  const cd = countdown(EVENT_START - now);
  const tiles: Array<[number, string, string]> = [
    [cd.days, m.hero.days, "#00a3e0"],
    [cd.hours, m.hero.hours, "#fdb813"],
    [cd.mins, m.hero.minutes, "#f37023"],
    [cd.secs, m.hero.seconds, "#d81b60"],
  ];
  return (
    <div role="timer" aria-label={m.hero.timerLabel} className="flex w-full gap-2 sm:gap-2.5">
      {tiles.map(([n, label, bar]) => (
        <div key={label} className="md-tile min-w-0 flex-1 px-1.5 pb-3 pt-5 text-center md:pb-3.5" style={{ ["--md-bar" as string]: bar }}>
          <div className="tabular text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-pkf-navy sm:text-[2.4rem] lg:text-[2.6rem]">{pad2(n)}</div>
          <div className="md-label mt-1.5 text-[0.8rem] font-bold text-pkf-navy/80 sm:text-sm">{label}</div>
        </div>
      ))}
    </div>
  );
}

/** The two accounts to follow, @passkindnessforward first. */
export function FollowChips({ placement, className = "" }: { placement: string; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {FOLLOW.map((f) => (
        <li key={f.handle}>
          <a href={f.href} target="_blank" rel="noopener noreferrer" className="md-chip" onClick={() => trackEvent("follow_click", { handle: f.handle, placement })}>
            <Instagram size={17} aria-hidden="true" />
            {f.handle}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function MeditationHero() {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = !!useReducedMotion();
  const now = useNow(30_000);
  const phase = phaseAt(now);
  const tz = useVisitorZone();
  const tf = useTimeFormat(lang);
  const band = useRef<HTMLDivElement>(null);
  const yourTime = `${tf.time(EVENT_START, tz)} ${tf.zoneName(EVENT_START, tz)}, ${tf.day(EVENT_START, tz)}`;
  const es = lang === "es";

  const rise = (i: number) => ({
    initial: reduce ? false : { y: "110%" },
    animate: { y: "0%" },
    transition: { duration: 1, ease: EASE, delay: 0.12 + i * 0.12 },
  });
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="top" className="relative md-sec bg-white">
      <div className={`${WRAP} pt-[92px] md:pt-[118px] lg:pt-[128px]`}>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            {/* World Meditation Day beside the official Heartfulness logo (as supplied, never on a white box) */}
            <motion.div {...fade(0.05)} className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:flex-nowrap">
              <img src={HEARTFULNESS_LOGO} alt="Heartfulness" width={158} height={43} className="h-8 w-auto shrink-0 sm:h-9 md:h-10" />
              <span className="md-lockup-rule hidden sm:block" aria-hidden="true" />
              <span className="flex min-w-0 flex-col">
                <span className="text-base font-extrabold leading-snug text-pkf-navy md:text-lg">{m.hero.kicker}</span>
                <a href={SOURCES.un} target="_blank" rel="noopener noreferrer" className="-my-3 self-start py-3 text-[0.95rem] font-semibold leading-snug text-pkf-navy/80 underline decoration-pkf-sky decoration-2 underline-offset-[3px] hover:text-pkf-magenta">
                  {/* (the padding gives it a 44 px tap height; the negative margin keeps the layout as it was) */}
                  {m.hero.unNote}
                </a>
              </span>
            </motion.div>

            {phase === "before" && (
              <motion.a
                {...fade(0.2)}
                href="#register"
                onClick={() => trackEvent("meditation_preregister_click", { placement: "hero_guests_teaser" })}
                /* (navy with white words, 10 Dec, to match the top banner: Edith found the gold hard to read) */
                className="tag-bar mt-5 inline-block bg-pkf-navy py-2 text-base font-extrabold text-white md:text-lg"
              >
                {m.hero.guestsTop}
                <ArrowRight size={18} className="ml-1.5 inline-block align-[-3px]" aria-hidden="true" />
              </motion.a>
            )}

            <h1 className="mt-6 text-pkf-navy md:mt-8" style={{ fontSize: es ? "clamp(2rem, 1rem + 2.5vw, 3.6rem)" : "clamp(2.2rem, 1.05rem + 2.75vw, 3.95rem)", lineHeight: 1.04, letterSpacing: "-0.04em" }}>
              <span className="block">
                <span className="rise-mask">
                  <motion.span className="rise-word hl-light" {...rise(0)}>
                    {m.hero.h1a}
                  </motion.span>
                </span>
              </span>
              <span className="block">
                <span className="rise-mask !overflow-visible">
                  <motion.span className="rise-word hl-heavy" {...rise(1)}>
                    <span className="tag-bar tag-bar--sky inline-block -rotate-[1.2deg]">{m.hero.h1b}</span>
                  </motion.span>
                </span>
              </span>
              <span className="mt-1 block">
                <span className="rise-mask">
                  <motion.span className="rise-word hl-heavy" {...rise(2)}>
                    {m.hero.h1c}
                  </motion.span>
                </span>
              </span>
            </h1>

            {/* the three loves */}
            <motion.ul {...fade(0.45)} className="mt-6 flex flex-wrap gap-2 md:mt-7">
              {m.hero.loves.map((l, i) => (
                <li key={l} className="inline-flex min-h-11 items-center gap-2 rounded-[4px] bg-white px-3 py-1.5 text-base font-extrabold text-pkf-navy shadow-[0_0_0_2px_rgba(14,35,75,0.12)]">
                  <Heart size={16} aria-hidden="true" fill={LOVE_COLOURS[i]} stroke={LOVE_COLOURS[i]} />
                  {l}
                </li>
              ))}
            </motion.ul>

            {/* the start time in India, New York and the UK, from EVENT_START */}
            {phase !== "ended" && phase !== "after" && (
              <motion.div {...fade(0.55)} className="mt-6">
                <p className="sr-only">{m.hero.timesLabel}</p>
                <ul className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-pkf-navy">
                  {HERO_ZONES.map((z, i) => (
                    <li key={z.id} className="flex items-baseline gap-x-3">
                      {i > 0 && (
                        <span aria-hidden="true" className="text-pkf-navy/40">
                          ·
                        </span>
                      )}
                      <span className="whitespace-nowrap text-lg">
                        <strong className="tabular font-extrabold">{tf.time(EVENT_START, z.id)}</strong> <span className="font-semibold">{es ? z.es : z.en}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {phase === "before" && (
                  <p className="mt-1 text-base font-semibold text-pkf-navy">
                    {m.hero.yourTime} <strong className="font-extrabold">{yourTime}</strong>
                    <span aria-hidden="true"> · </span>
                    <a href="#when" className="py-[13px] font-bold text-pkf-magenta underline underline-offset-2 hover:text-pkf-navy">
                      {m.hero.otherZones}
                    </a>
                  </p>
                )}
              </motion.div>
            )}

            {/* the teaser (Simone, 10 Dec): special guests are coming, nobody is named; pre-register to hear first */}
            {phase === "before" && (
              <motion.div {...fade(0.7)} className="mt-6 max-w-[40rem] border-l-[6px] border-pkf-magenta bg-white py-1 pl-4">
                <p className="tag-bar tag-bar--gold text-base font-extrabold md:text-lg">{m.hero.guestsKicker}</p>
                <p className="mt-3 font-bold text-pkf-navy" style={{ fontSize: "clamp(1.05rem, 0.95rem + 0.4vw, 1.3rem)", lineHeight: 1.5 }}>
                  {m.hero.guests}
                </p>
              </motion.div>
            )}

            <motion.p {...fade(0.65)} className="mt-6 max-w-[40rem] font-semibold text-pkf-navy" style={{ fontSize: "clamp(1.1rem, 0.95rem + 0.5vw, 1.4rem)", lineHeight: 1.5 }}>
              {phase === "before" ? m.hero.lede : phase === "live" ? m.hero.liveNow : m.hero.ended}
            </motion.p>

            <motion.div {...fade(0.75)} className="mt-7 flex flex-col items-start gap-5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-8">
              {phase === "before" ? (
                <Magnetic>
                  <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "hero" })} className="btn-pkf btn-pkf--xl">
                    {m.hero.cta}
                    <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                  </a>
                </Magnetic>
              ) : (
                <Magnetic>
                  <a href="#watch-live" onClick={() => trackEvent("meditation_replay_click", { placement: "hero" })} className="btn-pkf btn-pkf--xl">
                    {m.replay.cta}
                    <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                  </a>
                </Magnetic>
              )}
              <div>
                <p className="text-base font-extrabold text-pkf-navy">{m.hero.followLabel}</p>
                <FollowChips placement="meditation_hero" className="mt-2" />
              </div>
            </motion.div>
          </div>

          {/* a real moment, framed inside the column, the sun rising behind it */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto w-full max-w-[520px] pt-10 md:pt-12">
              <motion.span
                aria-hidden="true"
                className="md-sun md-sun--breathe absolute block"
                style={{ width: "46%", aspectRatio: "1", right: "7%", top: 0 }}
                initial={reduce ? false : { y: 70, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
              />
              <motion.div
                className="photo-card relative aspect-[4/3] w-full shadow-[0_30px_60px_-36px_rgba(14,35,75,0.7)] lg:aspect-[4/5]"
                initial={reduce ? false : { clipPath: "inset(0 0 100% 0 round 6px)" }}
                animate={{ clipPath: "inset(0 0 0% 0 round 6px)" }}
                transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.2 }}
              >
                <DriftImg
                  src={PHOTOS.hero.src}
                  srcSet={`${PHOTOS.hero.small} 900w, ${PHOTOS.hero.src} 1600w`}
                  sizes="(min-width: 1024px) 520px, 90vw"
                  alt={m.hero.photoAlt}
                  width={PHOTOS.hero.w}
                  height={PHOTOS.hero.h}
                  {...{ fetchpriority: "high" }}
                  decoding="async"
                  zoom={1.12}
                  shift={3}
                  style={{ objectPosition: "64% 40%" }}
                />
              </motion.div>
              {phase === "before" && (
                <motion.div {...fade(0.9)} className="mt-4">
                  <Countdown />
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={0} band={band} loopAt={0.36} />
    </section>
  );
}
