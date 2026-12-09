import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import Ribbon from "@/components/brand/Ribbon";
import { useRibbon3D } from "@/components/brand/Ribbon3DLayer";
import { pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { useStoryCopy } from "../copy";
import { InlinePhoto, LoopVideo, StripLabel } from "../ui";

/*
 * The collage is drawn in one 640 x 700 box so the ribbon's viewBox and the two frames share coordinates.
 * Back: two neighbours at La Perla (people, so the ribbon only ever passes behind them). Front: Puerto Rico from
 * above (rooftops, no faces), which the ribbon crosses in front of. So the ribbon is woven through the collage: it
 * starts in the free corner top left, runs over the houses, slips behind the people and comes out on their right.
 * The front frame does not drift on scroll, so the in-front copy of the ribbon stays locked to it.
 *
 * Flat SVG: the in-front copy covers the aerial frame and a margin past its right edge (below the people), so the
 * cut between the two copies lies on plain ground, clear of the frame's gold ring and shadow (the 9 Dec seam).
 * 3D: one ribbon above everything, told to pass the aerial frame in front and the people's frame behind.
 */
const W = 640;
const H = 700;
const BACK = { x: 150, y: 0, w: 450, h: 470 };
const FRONT = { x: 0, y: 330, w: 290, h: 330 };
const RIBBON = [pt(-70, 390), pt(250, 600), pt(720, 250)];
// look B (RIBBON_LOOK in lib/ribbon.ts): it turns over once in the open between the two frames, so it leaves the aerial
// frame on its bright face and goes behind the neighbours on its deeper reverse face; a light shadow on the aerial photo
const ABOUT_SATIN = { twists: [0.53], twistLength: 2.8 };
const FRONT_RECTS = [
  { x: -200, y: FRONT.y - 40, w: FRONT.w + 200, h: 500 },
  { x: FRONT.w, y: BACK.h + 30, w: 80, h: 400 },
];
const pct = (r: { x: number; y: number; w: number; h: number }) => ({
  left: `${(r.x / W) * 100}%`,
  top: `${(r.y / H) * 100}%`,
  width: `${(r.w / W) * 100}%`,
  height: `${(r.h / H) * 100}%`,
});

export default function AboutHero() {
  const t = useStoryCopy();
  const a = t.about;
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const in3D = useRibbon3D();
  // flat pair underneath until the 3D ribbon is drawn (see WrappedPhoto)
  const [live3D, setLive3D] = useState(false);
  const flatStyle = live3D ? { visibility: "hidden" as const } : undefined;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  // hero settle: the back loop eases in a little as the page scrolls away
  const backScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);

  const rise = (delay: number) => ({
    initial: reduce ? false : { y: "110%" },
    animate: { y: "0%" },
    transition: { duration: 0.9, ease: EASE, delay },
  });
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  const ribbonProps = {
    anchors: RIBBON,
    width: W,
    height: H,
    tone: "sky" as const,
    wmin: 66,
    wmax: 86,
    tip: 210,
    // fixed on-screen thickness whatever the box's scale (brief: ribbons around a photo 62 / 40)
    px: 62,
    pxSmall: 28,
    duration: 2.1,
    delay: 0.6,
    preserveAspectRatio: "none",
    className: "absolute inset-0 h-full w-full overflow-visible",
  };

  return (
    <section ref={ref} className="relative overflow-hidden bg-white pb-16 pt-[104px] md:pb-24 md:pt-[128px]">
      {/* the island's own name for the movement, drifting slowly behind everything */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[-0.2em] select-none whitespace-nowrap text-[22vw] font-extrabold leading-none tracking-[-0.05em] text-[#fff3d6]">
        <motion.span
          className="inline-block"
          initial={reduce ? false : { x: "6%" }}
          animate={{ x: "-4%" }}
          transition={{ duration: 18, ease: "linear", repeat: Infinity, repeatType: "mirror" }}
        >
          Pásalo Pa'lante
        </motion.span>
      </div>

      <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-8 lg:px-14">
        <div className="relative z-10 lg:col-span-7">
          <motion.div {...fade(0.05)}>
            <StripLabel className="mb-6">{a.kicker}</StripLabel>
          </motion.div>

          <h1 className="text-pkf-navy" style={{ fontSize: "clamp(2.3rem, 0.9rem + 3.9vw, 4.6rem)", lineHeight: 1.04, letterSpacing: "-0.035em" }}>
            <span className="block text-[0.6em] leading-[1.2]">
              <span className="rise-mask">
                <motion.span className="rise-word hl-light" {...rise(0.15)}>
                  {a.h1a}
                </motion.span>
              </span>
              <InlinePhoto video="umbrella" delay={0.75} width={1.9} objectPosition="50% 40%" />
              <span className="rise-mask">
                <motion.span className="rise-word hl-light" {...rise(0.24)}>
                  {a.h1b}
                </motion.span>
              </span>
            </span>
            <span className="mt-2 block">
              <span className="rise-mask !overflow-visible">
                <motion.span className="rise-word hl-heavy" {...rise(0.34)}>
                  <span className="tag-bar tag-bar--magenta inline-block -rotate-[1.2deg] whitespace-nowrap">{a.h1c}</span>
                </motion.span>
              </span>
            </span>
            <span className="mt-1 block whitespace-nowrap">
              <span className="rise-mask">
                <motion.span className="rise-word hl-heavy" {...rise(0.46)}>
                  {a.h1d}
                </motion.span>
              </span>
              <InlinePhoto src="/story/faces/g05.webp" delay={1.0} width={1.2} objectPosition="50% 35%" />
              <InlinePhoto src="/story/faces/g01.webp" delay={1.1} width={1.2} objectPosition="50% 35%" className="!ms-0 hidden sm:inline-block" />
            </span>
          </h1>

          <motion.p {...fade(0.75)} className="lede mt-7 max-w-[36rem] font-medium">
            {a.lede}
          </motion.p>

          <motion.div {...fade(0.9)} className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <Link to="/#get-involved-inline" className="btn-pkf text-base md:text-[1.05rem]">
                {t.common.pledge}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <a href="#chapters" className="group inline-flex min-h-[44px] items-center gap-2 text-base font-bold text-pkf-navy">
              <span className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-pkf-navy text-[#fdb813] transition-transform duration-300 group-hover:translate-y-1">
                <ArrowDown size={18} aria-hidden="true" />
              </span>
              {a.readStory}
            </a>
          </motion.div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto w-full max-w-[540px]" style={{ aspectRatio: `${W} / ${H}` }}>
            {/* the hero's one block of colour, behind the photos */}
            <motion.span
              aria-hidden="true"
              className="absolute"
              style={{ left: "27%", top: "8%", right: "-7%", bottom: "18%", background: "#fdb813", borderRadius: 6 }}
              initial={reduce ? false : { clipPath: "inset(0 0 0 100%)" }}
              animate={{ clipPath: "inset(0 0 0 0%)" }}
              transition={{ duration: 1, ease: [0.77, 0, 0.18, 1], delay: 0.05 }}
            />
            <Ribbon {...ribbonProps} engine="svg" style={flatStyle} />

            {/* back: neighbours at La Perla, San Juan */}
            <motion.div
              ref={backRef}
              className="photo-card !absolute"
              style={pct(BACK)}
              initial={reduce ? false : { clipPath: "inset(0% 0% 100% 0%)" }}
              animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
              transition={{ duration: 1.2, ease: [0.77, 0, 0.18, 1], delay: 0.15 }}
            >
              <motion.div className="absolute inset-0" style={reduce ? undefined : { scale: backScale }}>
                <LoopVideo name="perla" label={a.heroFrontCaption} objectPosition="45% 40%" />
              </motion.div>
              <span className="absolute end-3 top-3 rounded-[3px] bg-white px-2.5 py-1 text-sm font-bold text-pkf-navy">{a.heroFrontCaption}</span>
            </motion.div>

            {/* front: Puerto Rico from above */}
            <div ref={frontRef} className="!absolute z-[2]" style={pct(FRONT)}>
              <motion.div
                className="photo-card h-full w-full ring-[6px] ring-[#fdb813]"
                initial={reduce ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.45 }}
              >
                <LoopVideo name="aerial" label={a.heroCaption} />
              </motion.div>
            </div>

            {/* the in-front half of the weave, over the rooftops only */}
            <Ribbon {...ribbonProps} engine="svg" className={`${ribbonProps.className} z-[3]`} frontRects={FRONT_RECTS} style={flatStyle} />
            {in3D && (
              <Ribbon
                {...ribbonProps}
                className={`${ribbonProps.className} z-[3]`}
                wraps={[
                  { el: frontRef, over: "front" },
                  { el: backRef, over: "behind" },
                ]}
                satin={ABOUT_SATIN}
                onLive={setLive3D}
              />
            )}

            <span
              className="tag-bar tag-bar--white absolute z-[5] text-sm font-extrabold shadow-[0_10px_20px_-12px_rgba(14,35,75,0.6)]"
              style={{ left: "2.5%", top: `${((FRONT.y + FRONT.h) / H) * 100}%`, transform: "translateY(-55%) rotate(-2deg)" }}
            >
              {a.heroCaption}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
