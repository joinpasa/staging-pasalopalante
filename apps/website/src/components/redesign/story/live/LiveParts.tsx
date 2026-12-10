import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import Ribbon from "@/components/brand/Ribbon";
import { pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { usePledgeTotal } from "@/components/home/data";
import { Magnetic } from "@/components/home/motion";
import { useStoryCopy } from "../copy";
import { FIELD, LoopVideo, RollingNumber } from "../ui";

/* /live, Dec 2026: the hero's photo block and the live pledge band. Real broadcast footage only: the singing hall at
 * Yoga Vidya in Germany and the faces of Global Kindness Ambassadors from the 11.11 recap (adults). */

const FACES = ["g00", "anja", "g02", "braxton", "g04", "carmen", "g06", "jill", "g08", "salette", "g10", "g11"];

/**
 * The hall loop in a big frame on a sky block, with a wall of ambassadors' faces popping in over its lower corner
 * like the broadcast's own grid of cameras.
 */
export function LiveVisual() {
  const s = useStoryCopy();
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto aspect-[640/600] w-full max-w-[600px]">
      <motion.span
        aria-hidden="true"
        className="absolute"
        style={{ left: "14%", top: "0%", right: "-5%", bottom: "16%", background: FIELD.sky, borderRadius: 6 }}
        initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
        animate={{ clipPath: "inset(0 0 0% 0)" }}
        transition={{ duration: 1, ease: [0.77, 0, 0.18, 1], delay: 0.05 }}
      />
      <motion.div
        className="photo-card !absolute"
        style={{ left: "0%", top: "8%", width: "88%", height: "58%" }}
        initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.25 }}
      >
        <LoopVideo name="hall" label={s.live.hallCap} />
        <span className="absolute start-3 top-3 rounded-[3px] bg-white px-2.5 py-1 text-sm font-bold text-pkf-navy">{s.live.hallCap}</span>
      </motion.div>
      <Ribbon
        anchors={[pt(-60, 470), pt(300, 560), pt(700, 420)]}
        width={640}
        height={600}
        tone="sunset"
        px={62}
        pxSmall={40}
        tip={200}
        duration={1.8}
        delay={0.8}
        preserveAspectRatio="none"
        className="absolute inset-0 z-[1] h-full w-full overflow-visible"
      />
      <ul className="absolute bottom-0 end-[4%] z-[2] grid w-[64%] grid-cols-4 gap-1.5 bg-white p-1.5 shadow-[0_0_0_1px_#dcecf5,0_30px_50px_-28px_rgba(14,35,75,0.7)] sm:gap-2 sm:p-2" style={{ borderRadius: 6 }} aria-label={s.live.visualCap}>
        {FACES.slice(0, 8).map((f, i) => (
          <motion.li
            key={f}
            className="aspect-square overflow-hidden"
            style={{ borderRadius: 3 }}
            initial={reduce ? false : { opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.9 + i * 0.07 }}
          >
            <img src={`/story/faces/${f}.webp`} alt="" loading="eager" decoding="async" className="h-full w-full object-cover" />
          </motion.li>
        ))}
      </ul>
      <p className="absolute -bottom-9 end-[4%] z-[2] text-sm font-bold text-pkf-navy/80">{s.live.visualCap}</p>
    </div>
  );
}

/** Gold band: the live count of acts pledged this season, rolling, with its source. One of the page's colour moments. */
export function PledgedBand() {
  const s = useStoryCopy();
  const { lang } = useLanguage();
  const { data } = usePledgeTotal();
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden py-16 md:py-20" style={{ background: FIELD.gold }}>
      <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 items-end gap-8 px-5 md:px-10 lg:grid-cols-12 lg:px-14">
        <div className="lg:col-span-7">
          <p className="font-extrabold leading-none tracking-[-0.04em] text-pkf-navy" style={{ fontSize: "clamp(3rem, 1rem + 6.6vw, 7.4rem)" }}>
            <RollingNumber value={data} locale={lang === "es" ? "es-PR" : "en-US"} placeholder="39,000,000" />
          </p>
          <p className="mt-3 text-xl font-extrabold text-pkf-navy md:text-2xl">{s.common.pledgedLabel}</p>
          <p className="mt-1 text-sm font-semibold text-pkf-navy/80">{s.common.pledgedSource}</p>
        </div>
        <motion.div
          className="flex flex-col gap-5 lg:col-span-5"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <h2 className="text-2xl leading-tight text-pkf-navy md:text-[2rem]">
            <span className="hl-light block">{s.live.bandTitle1}</span>
            <span className="hl-heavy block">{s.live.bandTitle2}</span>
          </h2>
          <div>
            <Magnetic>
              <Link to="/#get-involved-inline" className="btn-pkf text-base">
                {s.common.pledge}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
