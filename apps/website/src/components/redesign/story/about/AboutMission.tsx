import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useStoryCopy } from "../copy";
import { FIELD } from "../ui";

/*
 * "Why we exist" (9 Dec 2026, everything-about-us pass). Chin's rule for the homepage holds here too: start with why.
 * Left, the mission in Chin Yao's words, how it began and what we hold to; right, our five names explained (Brand
 * Architecture), each on its own colour bar. One motion moment: the colour bars grow in, one after another.
 */
const NAME_COLOURS = [FIELD.sky, FIELD.magenta, FIELD.gold, FIELD.coral, FIELD.green];
const VALUE_COLOURS = [FIELD.sky, FIELD.gold, FIELD.magenta, FIELD.orange];

export default function AboutMission() {
  const a = useStoryCopy().about;
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="why" aria-labelledby="why-heading" className="relative scroll-mt-[72px] bg-white py-16 text-pkf-navy md:py-24 lg:py-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-14 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="lg:col-span-7">
          <motion.p {...fade(0)} className="text-base font-extrabold text-pkf-magenta">
            {a.missionLabel}
          </motion.p>
          <motion.h2 {...fade(0.06)} id="why-heading" className="display-lg mt-3">
            <span className="hl-light block text-[0.6em] leading-[1.15]">{a.missionH1}</span>
            <span className="hl-heavy block">{a.missionH2}</span>
          </motion.h2>
          <motion.p {...fade(0.14)} className="mt-7 max-w-[38rem] text-[1.06rem] font-medium leading-[1.7] md:text-lg">
            {a.missionBody}
          </motion.p>
          <motion.p {...fade(0.2)} className="mt-4 flex items-center gap-3 text-base font-bold">
            <span className="inline-block h-[3px] w-8 shrink-0" style={{ background: FIELD.magenta }} aria-hidden="true" />
            {a.missionSource}
          </motion.p>

          <motion.div {...fade(0.1)} className="mt-12 max-w-[38rem] border-t-2 border-pkf-navy/10 pt-8">
            <h3 className="text-xl font-extrabold md:text-2xl">{a.beganTitle}</h3>
            <p className="mt-3 text-base font-medium leading-[1.7] md:text-[1.06rem]">{a.beganBody}</p>
          </motion.div>

          <motion.div {...fade(0.1)} className="mt-10 max-w-[38rem]">
            <h3 className="text-xl font-extrabold md:text-2xl">{a.valuesTitle}</h3>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
              {a.values.map((v, i) => (
                <li key={v} className="flex items-center gap-2.5 text-base font-bold">
                  <span className="inline-block h-3 w-3 shrink-0" style={{ background: VALUE_COLOURS[i % VALUE_COLOURS.length], borderRadius: 2 }} aria-hidden="true" />
                  {v}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        <div className="lg:col-span-5">
          <motion.h3 {...fade(0)} className="text-[1.9rem] leading-[1.1] tracking-[-0.02em] md:text-[2.3rem]">
            <span className="hl-light block text-[0.7em]">{a.namesTitle1}</span>
            <span className="hl-heavy block">{a.namesTitle2}</span>
          </motion.h3>
          <dl className="mt-7 flex flex-col gap-3">
            {a.names.map((row, i) => (
              <motion.div
                key={row.n}
                className="relative overflow-hidden bg-white py-4 pe-4 ps-7"
                style={{ borderRadius: 6, boxShadow: "0 0 0 2px #e3eef5" }}
                initial={reduce ? false : "hidden"}
                whileInView="shown"
                viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                variants={{
                  // rise, not slide in from the side: a sideways start made phones scroll sideways (9 Dec)
                  hidden: { opacity: 0, y: 24 },
                  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay: 0.08 * i } },
                }}
              >
                {/* the colour bar grows in with its card (one in-view trigger, so it can't be left behind) */}
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-y-0 start-0 w-[10px] origin-top"
                  style={{ background: NAME_COLOURS[i] }}
                  variants={{
                    hidden: { scaleY: 0 },
                    shown: { scaleY: 1, transition: { duration: 0.7, ease: [0.77, 0, 0.18, 1], delay: 0.2 + 0.1 * i } },
                  }}
                />
                <dt className="text-lg font-extrabold leading-tight md:text-xl">{row.n}</dt>
                <dd className="mt-1 text-base font-medium leading-[1.55]">{row.d}</dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
