import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { FadeUp, RiseHeadline } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";

const DAYS = 92;
// day of the season for each mark: 1 Nov, 11 Nov, 21 Dec, 27 Jan, 31 Jan
const MARK_DAYS = [1, 11, 51, 88, 92];
// marks whose label sits on the lower row (with a longer tick), so neighbouring labels never collide
const LOW = [0, 4];

/** Where today falls in the Global Kindness Season (1 November to 31 January), worked out in the visitor's browser. */
function seasonDay(now: Date): number | null {
  const m = now.getMonth();
  const year = m >= 10 ? now.getFullYear() : m === 0 ? now.getFullYear() - 1 : null;
  if (year === null) return null;
  const start = new Date(year, 10, 1);
  const day = Math.floor((now.getTime() - start.getTime()) / 86400000) + 1;
  return Math.min(DAYS, Math.max(1, day));
}

const pos = (day: number) => ((day - 1) / (DAYS - 1)) * 100;

/**
 * The Global Kindness Season as one bar on a gold field: 92 days, the season's moments marked along it, and a navy
 * fill that runs to today when the section comes into view (the section's one motion).
 */
export default function Season() {
  const c = useInvolveCopy().programs;
  const reduce = useReducedMotion();
  const day = useMemo(() => seasonDay(new Date()), []);
  const fill = day ? pos(day) / 100 : 0;
  const todayLabel = day ? `${c.today} · ${c.dayOf.replace("{d}", String(day))}` : c.before;

  return (
    <section className="overflow-hidden bg-pkf-gold py-20 text-pkf-navy md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <FadeUp>
              <p className="inv-kicker">{c.seasonEyebrow}</p>
            </FadeUp>
            <RiseHeadline
              as="h2"
              className="display-lg mt-5"
              lines={[
                { className: "hl-light", segs: [{ text: c.season1 }] },
                { className: "hl-heavy", segs: [{ text: c.season2 }] },
              ]}
            />
          </div>
          <FadeUp delay={0.1} className="lg:col-span-5">
            <p className="lede font-medium">{c.seasonBody}</p>
          </FadeUp>
        </div>

        {/* the bar */}
        <div className="relative mt-16 md:mt-24 md:pb-48 md:pt-16">
          <motion.p
            className="mb-4 text-lg font-850 md:absolute md:top-0 md:mb-0 md:-translate-x-1/2 md:whitespace-nowrap"
            style={{ left: `${Math.min(88, Math.max(6, fill * 100))}%` }}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: EASE, delay: 1.3 }}
          >
            <span className="tag-bar tag-bar--white">{todayLabel}</span>
          </motion.p>

          <div className="inv-season-bar" role="img" aria-label={todayLabel}>
            <motion.div
              className="inv-season-fill"
              style={{ width: `${fill * 100}%` }}
              initial={reduce ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 1.4, ease: [0.77, 0, 0.18, 1], delay: 0.2 }}
            />
            {day && (
              <motion.span
                aria-hidden="true"
                className="absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-[4px] border-[3px] border-pkf-navy bg-white"
                style={{ left: `${fill * 100}%` }}
                initial={reduce ? false : { scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 300, damping: 18, delay: 1.5 }}
              />
            )}
            {MARK_DAYS.map((d, i) => (
              <span
                key={d}
                aria-hidden="true"
                className={`absolute top-full h-4 w-[3px] -translate-x-1/2 bg-pkf-navy ${LOW.includes(i) ? "md:h-[116px]" : "md:h-6"}`}
                style={{ left: `${pos(d)}%` }}
              />
            ))}
          </div>

          {/* labels: under their marks on wide screens, a plain list on phones */}
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-0 md:block">
            {c.marks.map(([date, label], i) => {
              const left = pos(MARK_DAYS[i]);
              const align = i === 0 ? "md:-translate-x-[2px]" : i >= MARK_DAYS.length - 2 ? "md:-translate-x-full md:text-right" : "md:-translate-x-1/2 md:text-center";
              const low = LOW.includes(i);
              return (
                <li
                  key={date}
                  className={`border-s-[3px] border-pkf-navy ps-3 md:absolute md:w-[170px] md:border-0 md:ps-0 lg:w-[260px] ${align} ${low ? "md:top-[200px]" : "md:top-[108px]"}`}
                  style={{ left: `${left}%` }}
                >
                  <p className="text-xl font-850 leading-tight">{date}</p>
                  <p className="mt-0.5 text-base font-semibold leading-snug md:text-sm lg:text-base">{label}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
