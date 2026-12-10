import { ArrowRight, Heart } from "lucide-react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { EASE } from "@/lib/motion";
import { Magnetic, RiseHeadline } from "@/components/home/motion";
import { RollingNumber, Wipe } from "@/components/redesign/story/ui";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { MILESTONES, PHOTOS, SHOW_COUNT_FROM } from "./config";
import { useMeditationCopy } from "./copy";
import { useRegistrationCount } from "./data";
import { phaseAt, useNow } from "./time";
import { DriftImg } from "./scroll";
import { FollowChips } from "./MeditationHero";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 2. The broadcast ("this is going to be huge", Simone 10 Dec): exciting but generic, "may feature" for guests, and the
 * two asks, follow us and pre-register. Then the counter: a big completion bar that fills toward the next milestone.
 */

/** Where the count sits between milestones: the one just passed, the next, and how far along the bar is. */
function milestoneState(n: number | null) {
  if (n == null || n < SHOW_COUNT_FROM) return { show: false, prev: 0, next: 1000, passed: [] as number[], frac: 0 };
  const next = MILESTONES.find((x) => x > n) ?? MILESTONES[MILESTONES.length - 1];
  const passed = MILESTONES.filter((x) => x <= n);
  const prev = passed.length ? passed[passed.length - 1] : 0;
  const frac = next > prev ? Math.min(1, (n - prev) / (next - prev)) : 1;
  return { show: true, prev, next, passed, frac };
}

/**
 * The counter. With no count (the database function isn't live yet) or under SHOW_COUNT_FROM it never shows a number:
 * the bar waits at the start with its first goal, "Be one of the first 1,000 hearts".
 */
export function Counter({ placement }: { placement: string }) {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = useReducedMotion();
  const { data: count } = useRegistrationCount();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const st = milestoneState(count ?? null);
  const fmt = new Intl.NumberFormat(lang === "es" ? "es-PR" : "en-US");
  // no count yet: the bar is a 0 to 1,000 track with its first marks, and only a sliver is filled
  const marks = st.show ? [] : [100, 250, 500];
  const fill = st.show ? Math.max(0.04, st.frac) : 0.035;
  const width = reduce || seen ? fill : 0;
  const [before, after] = m.counter.sofar.split("{n}");

  return (
    <div ref={ref} className="relative rounded-[6px] bg-white p-6 shadow-[0_0_0_2px_#0e234b,0_40px_60px_-40px_rgba(14,35,75,0.7)] md:p-9">
      {st.show ? (
        <p className="text-pkf-navy">
          {before && <span className="block text-lg font-extrabold md:text-xl">{before}</span>}
          <span className="block font-extrabold leading-[0.95] tracking-[-0.05em] text-pkf-magenta" style={{ fontSize: "clamp(3.4rem, 1.6rem + 6vw, 7rem)" }}>
            <RollingNumber value={count ?? 0} locale={lang === "es" ? "es-PR" : "en-US"} placeholder="000,000" />
          </span>
          <span className="mt-1 block text-xl font-extrabold leading-snug md:text-2xl">{after.trim()}</span>
        </p>
      ) : (
        <p className="font-extrabold leading-[1.02] tracking-[-0.04em] text-pkf-navy" style={{ fontSize: "clamp(2.1rem, 1.2rem + 3vw, 3.8rem)" }}>
          {m.counter.first}
        </p>
      )}

      {/* the bar */}
      <div className="relative mt-7 md:mt-9">
        <div
          className="md-meter"
          role="progressbar"
          aria-label={m.counter.barLabel}
          aria-valuemin={st.prev}
          aria-valuemax={st.next}
          aria-valuenow={st.show ? (count ?? undefined) : undefined}
        >
          <span className="md-meter__fill" style={{ width: `${width * 100}%` }} />
          {marks.map((x) => (
            <span key={x} aria-hidden="true" className="absolute top-1/2 h-[46%] w-[3px] -translate-y-1/2 rounded-[2px] bg-pkf-navy/25" style={{ left: `${(x / 1000) * 100}%` }} />
          ))}
        </div>
        {/* the heart at the head of the fill, beating */}
        <span
          aria-hidden="true"
          className="md-meter__head absolute top-1/2 flex h-11 w-11 items-center justify-center rounded-[6px] bg-white shadow-[0_0_0_3px_#d81b60,0_10px_20px_-10px_rgba(14,35,75,0.6)] md:h-14 md:w-14"
          style={{ left: `clamp(22px, ${width * 100}%, calc(100% - 22px))`, transform: "translate(-50%, -50%)", transition: "left 1.4s cubic-bezier(0.22, 1, 0.36, 1)" }}
        >
          <Heart size={22} fill="#d81b60" stroke="#d81b60" />
        </span>
        {/* the goal at the end of the bar */}
        <span aria-hidden="true" className="absolute -right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[6px] bg-pkf-gold md:h-14 md:w-14">
          <Heart size={22} fill="#0e234b" stroke="#0e234b" />
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-pkf-navy">
        {st.show && <p className="text-base font-extrabold md:text-lg">{m.counter.next.replace("{m}", fmt.format(st.next))}</p>}
        {st.show && st.passed.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-hidden="true">
            {st.passed.map((x) => (
              <li key={x} className="inline-flex items-center gap-1 rounded-[4px] bg-white px-2 py-1 text-sm shadow-[0_0_0_2px_#d81b60] font-extrabold text-pkf-magenta">
                <Heart size={13} fill="#d81b60" stroke="#d81b60" /> {fmt.format(x)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-4 text-lg font-bold leading-snug text-pkf-navy md:text-xl">{m.counter.help}</p>
      <Magnetic className="mt-5 inline-block">
        <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement })} className="btn-pkf text-base md:text-[1.05rem]">
          {m.hero.cta}
          <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
        </a>
      </Magnetic>
    </div>
  );
}

export default function Broadcast() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const phase = phaseAt(useNow(60_000));
  // the counter card only once the total is big (SHOW_COUNT_FROM, Simone 10 Dec); until then nothing shows here
  const { data: count } = useRegistrationCount();
  const showCounter = phase === "before" && count != null && count >= SHOW_COUNT_FROM;
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="broadcast" className="relative scroll-mt-24 md-sec bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <motion.p {...fade()} className="tag-bar tag-bar--gold text-base font-extrabold md:text-lg">
              {m.broadcast.kicker}
            </motion.p>
            <RiseHeadline className="display-lg mt-4 text-pkf-navy" lines={[{ segs: [{ text: m.broadcast.h2, className: "hl-heavy" }] }]} />
            <motion.p {...fade(0.08)} className="lede mt-6 max-w-[40rem] font-medium">
              {m.broadcast.body1}
            </motion.p>
            <motion.p {...fade(0.14)} className="mt-5 max-w-[36rem] text-xl font-extrabold leading-snug text-pkf-navy md:text-2xl">
              {m.broadcast.body2}
            </motion.p>
            <motion.div {...fade(0.2)} className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center">
              {phase === "before" && (
                <a href="#register" onClick={() => trackEvent("meditation_preregister_click", { placement: "broadcast" })} className="btn-pkf text-base">
                  {m.hero.cta}
                  <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </a>
              )}
              <FollowChips placement="meditation_broadcast" />
            </motion.div>
          </div>
          <div className="lg:col-span-5">
            <Wipe from="right" className="photo-card aspect-[4/3] w-full">
              <DriftImg
                src={PHOTOS.circle.src}
                srcSet={`${PHOTOS.circle.small} 640w, ${PHOTOS.circle.src} 1100w`}
                sizes="(min-width: 1024px) 440px, 90vw"
                alt={m.broadcast.photoAlt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: "50% 72%" }}
              />
            </Wipe>
          </div>
        </div>
        {showCounter && (
          // the ribbon tucks in behind this card, so it doesn't fade in (it would show through)
          <div ref={counterRef} className="relative mt-12 md:mt-16">
            <Counter placement="counter" />
          </div>
        )}
      </div>
      <div ref={band} className="md-band" />
      <Thread order={1} band={band} loopAt={0.28} tuck={counterRef} />
    </section>
  );
}
