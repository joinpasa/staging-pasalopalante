import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import Ribbon from "@/components/brand/Ribbon";
import { pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { useStoryCopy } from "../copy";
import { FIELD, StripLabel } from "../ui";

/*
 * /ideas hero, Dec 2026: white ground, a two-weight headline, and two real acts from the 2025 campaign in Puerto Rico
 * (a meal handed over in the street, a blood donation; adults) on a sky block, with the first real idea from the
 * list below pinned beside them. The ribbon threads behind the back photo, never over a face.
 */
const W = 640;
const H = 680;
const BACK = { x: 220, y: 0, w: 380, h: 520 };
const FRONT = { x: 0, y: 300, w: 330, h: 345 };
const NOTE = { x: 352, y: 486, w: 262 };
const pct = (r: { x: number; y: number; w: number; h?: number }) => ({
  left: `${(r.x / W) * 100}%`,
  top: `${(r.y / H) * 100}%`,
  width: `${(r.w / W) * 100}%`,
  ...(r.h ? { height: `${(r.h / H) * 100}%` } : {}),
});

export default function IdeasHero() {
  const s = useStoryCopy();
  const d = s.ideas;
  const { t } = useLanguage();
  const firstIdea = t.inspiration.ideas.words?.[0];
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    // the navigation carries the page's jump bar (SubNav) under it here, hence the deeper top
    <section className="relative overflow-hidden bg-white pb-16 pt-[140px] md:pb-24 md:pt-[172px]">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="lg:col-span-6">
          <motion.div {...fade(0)}>
            <StripLabel>{d.label}</StripLabel>
          </motion.div>
          <h1 className="mt-6 leading-[1.02] tracking-[-0.03em] text-pkf-navy" style={{ fontSize: "clamp(2.5rem, 1rem + 4.1vw, 5.2rem)" }}>
            <motion.span className="hl-light block text-[0.62em] leading-[1.15]" {...fade(0.05)}>
              {d.h1a}
            </motion.span>
            <motion.span className="hl-heavy block" {...fade(0.15)}>
              {d.h1b}{" "}
              <motion.span
                className="tag-bar tag-bar--sky inline-block whitespace-nowrap"
                initial={reduce ? false : { rotate: -9, scale: 0.6, opacity: 0 }}
                animate={{ rotate: -2, scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.45 }}
              >
                {d.h1c}
              </motion.span>
            </motion.span>
          </h1>
          <motion.p className="mt-7 max-w-[46ch] text-[1.08rem] font-medium leading-[1.65] text-pkf-navy md:text-lg" {...fade(0.3)}>
            {d.lede}
          </motion.p>
          <motion.div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4" {...fade(0.4)}>
            <Magnetic>
              <a href="#ideas" className="btn-pkf text-base">
                {d.browse}
                <ArrowDown size={18} aria-hidden="true" />
              </a>
            </Magnetic>
            <Link to="/#get-involved-inline" className="link-draw relative inline-flex items-center gap-2 text-base before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-['']">
              {s.common.pledge}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </motion.div>
        </div>

        <div className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
          <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: `${W} / ${H}` }}>
            <motion.span
              aria-hidden="true"
              className="absolute"
              style={{ left: "24%", top: "8%", right: "-6%", bottom: "11%", background: FIELD.sky, borderRadius: 6 }}
              initial={reduce ? false : { clipPath: "inset(100% 0 0 0)" }}
              animate={{ clipPath: "inset(0% 0 0 0)" }}
              transition={{ duration: 1, ease: [0.77, 0, 0.18, 1], delay: 0.05 }}
            />
            <Ribbon
              anchors={[pt(-70, 200), pt(720, 340)]}
              width={W}
              height={H}
              tone="ember"
              wmin={64}
              wmax={84}
              tip={200}
              px={62}
              pxSmall={40}
              duration={2}
              delay={0.7}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
            />

            <motion.div
              className="photo-card !absolute"
              style={pct(BACK)}
              initial={reduce ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
              animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
              transition={{ duration: 1.2, ease: [0.77, 0, 0.18, 1], delay: 0.15 }}
            >
              <img src="/story/acts/food.webp" alt="" className="h-full w-full object-cover" style={{ objectPosition: "72% 50%" }} />
            </motion.div>

            <div className="!absolute z-[2]" style={pct(FRONT)}>
              <motion.div
                className="photo-card h-full w-full ring-[6px] ring-white"
                initial={reduce ? false : { clipPath: "inset(0% 100% 0% 0%)" }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.45 }}
              >
                <img src="/story/acts/blood.webp" alt="" className="h-full w-full object-cover" style={{ objectPosition: "60% 50%" }} />
              </motion.div>
              {/* on a phone the caption wraps inside the photo, clear of the idea note beside it */}
              <span className="tag-bar tag-bar--white absolute -bottom-4 start-3 z-[3] max-w-[calc(100%-1.5rem)] -rotate-2 text-sm font-extrabold leading-tight shadow-[0_10px_20px_-12px_rgba(14,35,75,0.6)] sm:max-w-none sm:whitespace-nowrap">
                {d.photoCap}
              </span>
            </div>

            {firstIdea && (
              <motion.a
                href="#ideas"
                className="!absolute z-[4] block p-4 text-start text-pkf-navy shadow-[0_26px_40px_-24px_rgba(14,35,75,0.6)] transition-transform hover:-translate-y-1 md:p-5"
                style={{ ...pct(NOTE), background: FIELD.gold, borderRadius: 6 }}
                initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: 10 }}
                animate={{ opacity: 1, scale: 1, rotate: 3 }}
                transition={{ type: "spring", stiffness: 220, damping: 16, delay: 1 }}
              >
                <span className="inline-block bg-white px-2 py-0.5 text-sm font-extrabold" style={{ borderRadius: 2 }}>
                  {d.ideaTag}
                </span>
                <span className="mt-2.5 block text-[0.98rem] font-extrabold leading-tight md:text-lg">{firstIdea.title}</span>
                <span className="mt-1.5 hidden text-sm font-semibold leading-snug sm:block">{firstIdea.why}</span>
              </motion.a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
