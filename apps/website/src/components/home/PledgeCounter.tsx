import { useCallback, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import RollingNumber from "@/components/brand/RollingNumber";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { useRibbon3D } from "@/components/brand/Ribbon3DLayer";
import { loop, pt, ribbonLook } from "@/lib/ribbon";
import { normalizeCountry } from "@/lib/countryNames";
import LiveGlobe from "./LiveGlobe";
import LatestPledges, { type GlobePulse } from "./LatestPledges";
import { useHomeCopy } from "./copy";
import { LAST_KNOWN, useCountryCounts, usePledgeTotal } from "./data";
import { Magnetic } from "./motion";
import { ThreadPiece } from "./thread";

/*
 * The world's kindness count (#count), right after the hero's partner logos. Simone, 10 Dec 2026: "a big gamified
 * counter of the pledges ... with a bar there and the globe is there interactive instead of being below, then a big
 * pledge button, then the story of disconnection."
 *
 * The huge number is the live pledge total (the same read as the hero chip and the live numbers), rolling up when it
 * comes into view. Under it, a thick bar to one billion with milestones that light up once they are reached, how far
 * along the season is, the next milestone, and the number the visitor's own pledge could be. Beside it (under it on a
 * phone), the live globe that used to have its own section further down (WaveMap, now gone): every country with
 * pledges is gold, and the latest pledges along the foot light their countries up one by one. Then the big button.
 * A navy field with white words (10 Dec: Edith found the gold hard to read and asked for the dark look). The globe (three.js) loads only when the section comes near.
 */
/*
 * The ribbon tied round the world (wide screens, the 3D look only), moved here with the globe from its old section: a
 * tilted ring a little wider than the globe, its front half crossing the globe's lower half and its back half behind
 * it, turning slowly. A closed ring, so it has no ends; it shows whole once it is drawn (no flat stand-in, whose tip
 * would show). In fractions of the square globe box (the sphere the globe's camera shows has radius 0.381).
 */
const GLOBE = { cx: 0.5, cy: 0.5, r: 0.381 };
const RING_Y = GLOBE.cy + 0.15 * GLOBE.r;
const RING = [pt(-0.1, RING_Y + 0.6 * GLOBE.r), loop(GLOBE.cx, RING_Y, 0.324, 0.75)];
const RING_B = { cx: GLOBE.cx, cy: GLOBE.cy, r: GLOBE.r };
const RING_B_SATIN = { twists: [0.5] };

const GOAL = 1_000_000_000;
const MILESTONES = [100_000_000, 250_000_000, 500_000_000, 750_000_000, GOAL];

export default function PledgeCounter() {
  const { lang } = useLanguage();
  const c = useHomeCopy().counter;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });
  const onScreen = useInView(ref);
  const barRef = useRef<HTMLDivElement>(null);
  const barSeen = useInView(barRef, { once: true, margin: "0px 0px -12% 0px" });

  const { data: total } = usePledgeTotal(onScreen);
  const { data: rows } = useCountryCounts(near, onScreen);
  const countries = useMemo(() => (rows ? new Set(rows.map((r) => normalizeCountry(r.country))).size : undefined), [rows]);
  const [pulse, setPulse] = useState<GlobePulse | null>(null);
  const ring3D = useRibbon3D();
  const [look] = useState(ribbonLook);
  const [ringLive, setRingLive] = useState(false);
  const onPulse = useCallback((p: GlobePulse) => setPulse(p), []);

  const share = total ? Math.min(1, total / GOAL) : 0;
  const next = MILESTONES.find((m) => !total || total < m);
  const pct = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(share);
  const short = (m: number) =>
    m === GOAL && lang === "es" ? `${(1000).toLocaleString(locale)} M` : new Intl.NumberFormat(locale, { notation: "compact" }).format(m);
  const long = (m: number) =>
    m === GOAL
      ? lang === "es"
        ? "mil millones"
        : "one billion"
      : new Intl.NumberFormat(locale, { notation: "compact", compactDisplay: "long" }).format(m);

  return (
    <section ref={ref} id="count" aria-labelledby="count-title" className="pledge-count relative isolate overflow-hidden bg-pkf-navy text-white">
      {/* the page's ribbon (thread.tsx, piece 7) */}
      <ThreadPiece k={7} />
      {/* (round 5: on phones and tablets a taller top, where the page's ribbon swirls on the gold before the count; the
          globe takes the full width lower down, so there is no other room. Computers get the ribbon round the globe.) */}
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 px-5 pb-14 pt-60 md:px-10 md:pb-20 md:pt-72 lg:grid-cols-12 lg:items-center lg:gap-x-10 lg:px-14 lg:pt-24">
        {/* the count and the bar */}
        <div className="relative z-[2] lg:col-span-7">
          <p className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">
            <span className="live-dot me-2 inline-block h-2.5 w-2.5 rounded-full bg-pkf-magenta align-middle" aria-hidden="true" />
            {c.eyebrow}
          </p>
          <h2 id="count-title" className="mt-6 md:mt-8">
            <RollingNumber
              value={total}
              locale={locale}
              placeholder={LAST_KNOWN.acts.toLocaleString(locale)}
              className="count-num giant block text-[clamp(3rem,0.4rem+10.5vw,9.5rem)] lg:text-[clamp(4rem,1rem+5.4vw,7.6rem)]"
            />
            <span className="mt-2 block text-2xl font-extrabold leading-tight md:text-3xl">{c.label}</span>
          </h2>

          {/* the bar to one billion */}
          <div ref={barRef} className="mt-9 md:mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="text-lg font-extrabold md:text-xl">{c.progress.replace("{p}", pct)}</p>
              <p className="text-base font-bold md:text-lg">{c.goal}</p>
            </div>
            <div
              className="relative mt-3 h-8 rounded-[4px] bg-white md:h-10"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(share * 1000) / 10}
              aria-valuetext={c.progress.replace("{p}", pct)}
            >
              <motion.span
                className="absolute inset-y-0 start-0 block origin-left rounded-[4px] bg-gradient-to-r from-pkf-magenta to-pkf-orange"
                style={{ width: `${Math.max(share * 100, total ? 1.5 : 0)}%` }}
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: barSeen || reduce ? 1 : 0 }}
                transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
              />
              {/* the milestones: a notch across the bar at each one */}
              {MILESTONES.slice(0, -1).map((m) => (
                <span key={m} className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-pkf-navy" style={{ left: `${(m / GOAL) * 100}%` }} aria-hidden="true" />
              ))}
            </div>
            <ol className="relative mt-3 h-[52px] md:h-[56px]">
              {MILESTONES.map((m, i) => {
                const lit = !!total && total >= m;
                const last = i === MILESTONES.length - 1;
                return (
                  <li
                    key={m}
                    className={`absolute top-0 flex flex-col ${last ? "end-0 items-end" : "-translate-x-1/2 items-center"}`}
                    style={last ? undefined : { left: `${(m / GOAL) * 100}%` }}
                  >
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full border-[3px] border-white md:h-6 md:w-6 ${lit ? "bg-pkf-magenta" : "bg-pkf-navy"}`}
                      aria-hidden="true"
                    />
                    <span className={`mt-1 whitespace-nowrap text-sm md:text-base ${lit ? "font-black" : "font-bold text-white/80"}`}>
                      {short(m)}
                      {lit && <span className="sr-only"> {c.reached}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
              {next && <p className="text-base font-extrabold md:text-lg">{c.next.replace("{m}", long(next))}</p>}
              {total ? (
                <p className="rounded-[4px] bg-white px-3 py-1.5 text-base font-extrabold text-pkf-navy md:text-lg">
                  {c.yours.replace("{n}", (total + 1).toLocaleString(locale))}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* the live globe */}
        <div className="relative z-[1] mt-10 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:mt-0">
          <div data-count-globe className="relative mx-auto aspect-square w-full max-w-[560px]">
            {near && rows && (
              <LiveGlobe
                countries={rows}
                pulse={pulse}
                label={c.globeHint}
                className="absolute inset-0"
                fallback={<div className="absolute inset-[18%] rounded-full bg-pkf-sky" aria-hidden="true" />}
              />
            )}
            {near && rows && ring3D && look === "B" && (
              <div className="hidden lg:contents">
                <SectionRibbon
                  anchors={RING}
                  tone="sky"
                  reverse
                  wmin={54}
                  wmax={62}
                  tip={200}
                  loopA={169}
                  loopB={705}
                  minScale={0.5}
                  px={62}
                  draw={false}
                  ring={RING_B}
                  satin={RING_B_SATIN}
                  onLive={setRingLive}
                  className="z-[2] transition-opacity duration-700"
                  style={{ opacity: ringLive ? 1 : 0 }}
                />
              </div>
            )}
          </div>
          <div className="mx-auto mt-2 flex max-w-[560px] items-end justify-center gap-3 text-center lg:justify-start lg:text-start">
            <RollingNumber value={countries} locale={locale} placeholder={String(LAST_KNOWN.countries)} className="giant text-[clamp(3rem,2rem+3vw,4.6rem)]" />
            <p className="max-w-[16ch] pb-2 text-start text-lg font-extrabold leading-tight md:text-xl">{c.countries}</p>
          </div>
          <p className="mx-auto mt-2 max-w-[560px] text-center text-base font-semibold leading-snug lg:text-start">{c.globeHint}</p>
        </div>

        {/* the big button */}
        <div className="relative z-[2] mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:col-span-7 lg:row-start-2 lg:mt-10 lg:justify-start">
          <Magnetic className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => smoothScrollTo("get-involved-inline")}
              className="btn-pkf btn-pkf--xl count-cta inline-flex w-full items-center justify-center gap-2 whitespace-nowrap sm:w-auto"
            >
              {c.cta}
              <ArrowRight size={24} className="btn-arrow" aria-hidden="true" />
            </button>
          </Magnetic>
          <p className="text-lg font-extrabold">{c.ctaNote}</p>
        </div>
      </div>

      {/* the latest pledges, lighting up the globe one by one */}
      {near && <LatestPledges enabled={onScreen} onPulse={onPulse} />}
    </section>
  );
}
