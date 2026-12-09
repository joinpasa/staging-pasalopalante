import { ArrowDown, ArrowRight, Plus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useUI } from "@shared/contexts/UIContext";
import Ribbon from "@/components/brand/Ribbon";
import { pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { useStoryCopy } from "../copy";
import { FIELD, StripLabel } from "../ui";

/*
 * /wall hero, Dec 2026: white ground, the headline in two weights (given, received and seen are the wall's own three
 * filters), and a collage of two real acts from the 2025 campaign in Puerto Rico (adults) on a coral block, with an
 * empty note pinned beside them that opens the share flow. The ribbon only ever runs behind the photos.
 */
const W = 640;
const H = 640;
const BACK = { x: 210, y: 0, w: 400, h: 500 };
const FRONT = { x: 0, y: 330, w: 372, h: 280 };
const NOTE = { x: 6, y: 52, w: 196 };
const pct = (r: { x: number; y: number; w: number; h?: number }) => ({
  left: `${(r.x / W) * 100}%`,
  top: `${(r.y / H) * 100}%`,
  width: `${(r.w / W) * 100}%`,
  ...(r.h ? { height: `${(r.h / H) * 100}%` } : {}),
});

export default function WallHero() {
  const s = useStoryCopy();
  const w = s.wall;
  const { openShareModal } = useUI();
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section className="relative overflow-hidden bg-white pb-14 pt-[104px] md:pb-20 md:pt-[128px]">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="lg:col-span-6 xl:col-span-6">
          <motion.div {...fade(0)}>
            <StripLabel>{w.label}</StripLabel>
          </motion.div>
          <h1 className="mt-6 leading-[1.02] tracking-[-0.03em] text-pkf-navy" style={{ fontSize: "clamp(2.5rem, 1rem + 4.1vw, 5.2rem)" }}>
            <motion.span className="hl-light block text-[0.62em] leading-[1.15]" {...fade(0.05)}>
              {w.h1a}
            </motion.span>
            <motion.span className="hl-heavy block" {...fade(0.15)}>
              {w.h1b}{" "}
              <motion.span
                className="tag-bar tag-bar--magenta inline-block whitespace-nowrap"
                initial={reduce ? false : { rotate: -9, scale: 0.6, opacity: 0 }}
                animate={{ rotate: -2, scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.45 }}
              >
                {w.h1c}
              </motion.span>
            </motion.span>
          </h1>
          <motion.p className="mt-7 max-w-[44ch] text-[1.08rem] font-medium leading-[1.65] text-pkf-navy md:text-lg" {...fade(0.3)}>
            {w.lede}
          </motion.p>
          <motion.div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4" {...fade(0.4)}>
            <Magnetic>
              <button type="button" onClick={() => openShareModal()} className="btn-pkf text-base">
                {w.share}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </button>
            </Magnetic>
            <a href="#stories" className="link-draw inline-flex items-center gap-2 text-base">
              {w.read}
              <ArrowDown size={17} aria-hidden="true" />
            </a>
          </motion.div>
        </div>

        <div className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
          <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: `${W} / ${H}` }}>
            {/* the hero's one block of colour */}
            <motion.span
              aria-hidden="true"
              className="absolute"
              style={{ left: "22%", top: "9%", right: "-6%", bottom: "14%", background: FIELD.coral, borderRadius: 6 }}
              initial={reduce ? false : { clipPath: "inset(0 0 0 100%)" }}
              animate={{ clipPath: "inset(0 0 0 0%)" }}
              transition={{ duration: 1, ease: [0.77, 0, 0.18, 1], delay: 0.05 }}
            />
            <Ribbon
              anchors={[pt(-70, 590), pt(220, 655), pt(470, 596), pt(720, 640)]}
              width={W}
              height={H}
              tone="sun"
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
              <img src="/story/acts/footcare.webp" alt="" className="h-full w-full object-cover" style={{ objectPosition: "50% 45%" }} />
            </motion.div>

            <div className="!absolute z-[2]" style={pct(FRONT)}>
              <motion.div
                className="photo-card h-full w-full ring-[6px] ring-white"
                initial={reduce ? false : { clipPath: "inset(0% 100% 0% 0%)" }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.45 }}
              >
                <img src="/story/acts/water.webp" alt="" className="h-full w-full object-cover" style={{ objectPosition: "50% 40%" }} />
              </motion.div>
              <span className="tag-bar tag-bar--white absolute -bottom-4 start-3 z-[3] -rotate-2 whitespace-nowrap text-sm font-extrabold shadow-[0_10px_20px_-12px_rgba(14,35,75,0.6)]">
                {w.photoCap}
              </span>
            </div>

            {/* an empty note pinned to the wall: opens the share flow */}
            <motion.button
              type="button"
              onClick={() => openShareModal()}
              className="!absolute z-[4] block bg-white p-4 text-start shadow-[0_0_0_1px_#dcecf5,0_26px_40px_-24px_rgba(14,35,75,0.55)] transition-transform hover:-translate-y-1 md:p-5"
              style={{ ...pct(NOTE), borderRadius: 6 }}
              initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -10 }}
              animate={{ opacity: 1, scale: 1, rotate: -4 }}
              transition={{ type: "spring", stiffness: 220, damping: 16, delay: 1 }}
            >
              <span className="flex h-9 w-9 items-center justify-center text-white" style={{ background: FIELD.magenta, borderRadius: 4 }} aria-hidden="true">
                <Plus size={20} />
              </span>
              <span className="mt-3 block text-[0.95rem] font-extrabold leading-tight text-pkf-navy md:text-base">{w.nextTitle}</span>
              <span className="mt-1.5 hidden text-sm font-semibold leading-snug text-pkf-navy sm:block">{w.nextBody}</span>
              <span className="mt-3 inline-block border-b-2 border-pkf-magenta text-sm font-extrabold text-pkf-magenta">{w.nextCta}</span>
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
