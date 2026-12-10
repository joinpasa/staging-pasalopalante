import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { StrategicCards } from "@/components/redesign/involve/partners/StrategicPartners";
import { useStoryCopy } from "../copy";
import { FIELD } from "../ui";

/*
 * "This season" (9 Dec 2026, everything-about-us pass): the goal and dates of Global Kindness Season, its three global
 * moments (11 November, 21 December, 27 January, from the Global Kindness Deck v3) as three colour cards that deal in
 * like cards on a table, then who is with us, using the same strategic-partner cards as /partners.
 */
const MOMENTS = [
  { href: "/live", bg: FIELD.sky, ink: FIELD.navy, tilt: -1.5 },
  { href: "/meditation-day", bg: FIELD.gold, ink: FIELD.navy, tilt: 1 },
  { href: "/get-involved/schools", bg: FIELD.orange, ink: FIELD.navy, tilt: -0.8 },
] as const;

export default function AboutSeason() {
  const a = useStoryCopy().about;
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="season" aria-labelledby="season-heading" className="relative scroll-mt-[72px] bg-white pb-12 pt-16 text-pkf-navy md:pb-16 md:pt-24">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <motion.p {...fade(0)} className="text-base font-extrabold text-pkf-magenta">
              {a.seasonLabel}
            </motion.p>
            <motion.h2 {...fade(0.06)} id="season-heading" className="display-lg mt-3">
              <span className="hl-light block text-[0.6em] leading-[1.15]">{a.seasonH1}</span>
              <span className="hl-heavy block">{a.seasonH2}</span>
            </motion.h2>
          </div>
          <motion.p {...fade(0.14)} className="text-base font-medium leading-[1.7] md:text-[1.06rem] lg:col-span-5 lg:pb-2">
            {a.seasonBody}
          </motion.p>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-5 md:mt-12 md:grid-cols-3 md:gap-6">
          {a.moments.map((m, i) => {
            const meta = MOMENTS[i];
            return (
              <motion.li
                key={m.t}
                className="flex"
                initial={reduce ? false : { opacity: 0, y: 60, rotate: meta.tilt * 4 }}
                whileInView={{ opacity: 1, y: 0, rotate: meta.tilt }}
                viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                transition={{ type: "spring", stiffness: 90, damping: 15, delay: i * 0.12 }}
              >
                <Link
                  to={meta.href}
                  className="group flex w-full flex-col p-6 transition-transform duration-300 hover:-translate-y-1 md:p-7"
                  style={{ background: meta.bg, color: meta.ink, borderRadius: 6, boxShadow: "0 26px 40px -30px rgba(14,35,75,0.6)" }}
                >
                  <span className="tabular text-[2.6rem] font-extrabold leading-none tracking-[-0.04em] md:text-[3rem]">{m.date}</span>
                  <span className="mt-5 block text-xl font-extrabold leading-tight">{m.t}</span>
                  <span className="mt-2 block text-base font-medium leading-[1.6]">{m.d}</span>
                  <span className="mt-auto inline-flex min-h-[44px] items-center gap-2 pt-5 text-base font-extrabold">
                    {m.cta}
                    <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </Link>
              </motion.li>
            );
          })}
        </ol>

        <div className="mt-16 grid grid-cols-1 items-end gap-4 md:mt-20 lg:grid-cols-12 lg:gap-10">
          <motion.h3 {...fade(0)} className="text-[1.9rem] font-extrabold leading-[1.1] tracking-[-0.02em] md:text-[2.3rem] lg:col-span-5">
            {a.partnersTitle}
          </motion.h3>
          <motion.p {...fade(0.08)} className="text-base font-medium leading-[1.7] md:text-[1.06rem] lg:col-span-7">
            {a.partnersBody}
          </motion.p>
        </div>
        <StrategicCards className="mt-8" />
        <Link to="/partners" className="link-draw mt-8 inline-flex min-h-[44px] items-center gap-2 text-base">
          {a.partnersCta}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
