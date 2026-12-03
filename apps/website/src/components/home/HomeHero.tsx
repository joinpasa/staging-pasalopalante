import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { pt, type Anchor } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { useHomeCopy } from "./copy";
import { usePledgeTotal } from "./data";
import { Magnetic } from "./motion";
import RollingNumber from "@/components/brand/RollingNumber";
import SectionRibbon from "@/components/brand/SectionRibbon";

/*
 * The hero, on white (Dec 2026, after Simone: "more white", adults, "some info"). The headline is one sentence,
 * "Join us in sparking 1 billion acts of kindness", with "1 billion" set giant in sky: it starts on the white and
 * runs into a big photo block on the right, BEHIND the people (the 11:11 move: the people are cut out of the same
 * photo and laid back on top of it, with a soft shadow, so the word passes between the photo and the people).
 * A gold ribbon comes up from the white, passes behind the volunteers and leaves over the white margin on the right. Then one short paragraph, two buttons and the live ticker.
 *
 * Layers (one stacking context, the section): photo z1, word z2, ribbon z3, people z4,
 * text z5, ticker z6. Nothing that wraps the word or the photo may create its own stacking context (no transform,
 * opacity or z-index on those wrappers), or the word would no longer sit between the photo and the people.
 *
 * Photo: intro kit "volunteer" (park clean-up), with the matte tightened so no light fringe shows where the word
 * passes behind hair. Source frame 2400 x 1350; the block shows it with object-fit cover.
 */

const SRC_W = 2400;
const SRC_H = 1350;
const PHOTO = "/home/hero-vol-1000.webp 1000w, /home/hero-vol-1600.webp 1600w, /home/hero-vol-2400.webp 2400w";
const CUT = "/home/hero-vol-cut-1000.webp 1000w, /home/hero-vol-cut-1600.webp 1600w, /home/hero-vol-cut-2400.webp 2400w";
// where the crop sits (object-position), so the main volunteer stays in the block
const POS = { desktop: [1, 0.5], mobile: [0.62, 0] } as const;

// The ribbon, in source-photo pixels (inside the photo) and section fractions (on the white).
const RIBBON_SRC = { enter: [1000, 1250], behind: [1560, 930], arm: [1860, 820] };
// Desktop: the word ends here (source x), so its last letter tucks only partly behind the volunteer at the back
// and still reads; any further and her shoulder hides the whole last stroke ("n" turns into "r").
const WORD_END_SRC = 1400;

const MQ = "(max-width: 1023px)";

type Box = { x: number; y: number; w: number; h: number };
type Geo = { mobile: boolean; W: number; H: number; block: Box; font: number };

export default function HomeHero() {
  const { lang } = useLanguage();
  const c = useHomeCopy().hero;
  const reduce = useReducedMotion();
  const { data: pledged, dataUpdatedAt } = usePledgeTotal();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const asOf = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }) : "";

  const sectionRef = useRef<HTMLElement>(null);
  const blockRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const [mobile, setMobile] = useState(() => (typeof window !== "undefined" ? window.matchMedia(MQ).matches : false));
  const [geo, setGeo] = useState<Geo | null>(null);

  const measure = useCallback(() => {
    const sec = sectionRef.current;
    const block = blockRef.current;
    if (!sec || !block) return;
    const isMobile = window.matchMedia(MQ).matches;
    setMobile(isMobile);
    const W = sec.clientWidth;
    const H = sec.clientHeight;
    const ratio = measureRef.current ? measureRef.current.offsetWidth / 100 : lang === "es" ? 5.6 : 4.26;
    const s = sec.getBoundingClientRect();
    const b = block.getBoundingClientRect();
    let font: number;
    if (isMobile) {
      font = Math.min(W * 0.235, (W - 40) / ratio);
    } else {
      // the word runs from the text margin into the photo and stops at WORD_END_SRC (through object-fit: cover)
      const k = Math.max(b.width / SRC_W, b.height / SRC_H);
      const endX = b.left - s.left + (b.width - SRC_W * k) * POS.desktop[0] + WORD_END_SRC * k;
      const left = wordRef.current ? wordRef.current.getBoundingClientRect().left - s.left : 56;
      font = Math.min(W * 0.16, (endX - left) / ratio, 248);
    }
    const next: Geo = { mobile: isMobile, W, H, font, block: { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height } };
    setGeo((g) =>
      g && g.mobile === next.mobile && g.W === W && g.H === H && Math.abs(g.font - font) < 0.5 && Math.abs(g.block.y - next.block.y) < 1 && Math.abs(g.block.h - next.block.h) < 1
        ? g
        : next,
    );
  }, [lang]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (sectionRef.current) ro.observe(sectionRef.current);
    if (blockRef.current) ro.observe(blockRef.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  // source-photo pixels -> section pixels, through the block's object-fit: cover
  const pos = mobile ? POS.mobile : POS.desktop;
  const toSection = (sx: number, sy: number) => {
    if (!geo) return [0, 0];
    const { block } = geo;
    const k = Math.max(block.w / SRC_W, block.h / SRC_H);
    const ox = (block.w - SRC_W * k) * pos[0];
    const oy = (block.h - SRC_H * k) * pos[1];
    return [block.x + ox + sx * k, block.y + oy + sy * k];
  };

  let anchors: Anchor[] = [];
  if (geo) {
    const { W, H } = geo;
    const f = (p: number[]) => pt(p[0] / W, p[1] / H);
    const enter = toSection(RIBBON_SRC.enter[0], RIBBON_SRC.enter[1]);
    const behind = toSection(RIBBON_SRC.behind[0], RIBBON_SRC.behind[1]);
    const arm = toSection(RIBBON_SRC.arm[0], RIBBON_SRC.arm[1]);
    anchors = geo.mobile
      ? [pt(-0.08, enter[1] / H), f(behind), f(arm), pt(1.1, (arm[1] - geo.block.h * 0.12) / H)]
      : [
          // from the white below the buttons, up into the photo, behind the volunteers, over the arm, out right
          pt(0.1, (H - 58 - 46) / H),
          f(enter),
          f(behind),
          f(arm),
          pt(1.04, (arm[1] - geo.block.h * 0.2) / H),
        ];
  }

  const ribbonProps = {
    anchors,
    tone: "sun" as const,
    wmin: 60,
    wmax: 72,
    tip: 220,
    px: 68,
    pxSmall: 42,
    base: 1440,
    minScale: 1,
    duration: 1.9,
    delay: 0.8,
  };

  const font = geo?.font ?? 200;
  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease: EASE, delay } };

  const imgClass = `absolute inset-0 h-full w-full object-cover ${reduce ? "" : "hero-settle"}`;
  const objectPosition = `${pos[0] * 100}% ${pos[1] * 100}%`;

  return (
    <section ref={sectionRef} id="top" aria-labelledby="hero-title" className="hero-white relative isolate mt-[72px] overflow-hidden bg-white">
      {/* measures the word's width in em once Montserrat has loaded */}
      <span ref={measureRef} aria-hidden="true" className="hero-number pointer-events-none invisible absolute left-0 top-0" style={{ fontSize: 100 }}>
        {c.tag}
      </span>

      <div className="relative mx-auto max-w-[1440px] px-5 pt-8 md:px-10 lg:flex lg:min-h-[inherit] lg:flex-col lg:justify-center lg:px-14 lg:pb-[calc(var(--ticker-h)+40px)] lg:pt-10">
        <h1 id="hero-title" className="text-pkf-navy">
          <motion.span className="hl-light relative z-[5] block text-[clamp(1.9rem,1rem+2.4vw,3.4rem)] leading-[1.05] tracking-[-0.03em]" {...rise(0.1)}>
            {c.line1}
          </motion.span>
          {/* the giant word: z2, between the photo and the people */}
          <span
            ref={wordRef}
            className="hero-number relative z-[2] mt-1 block text-pkf-sky"
            style={{ fontSize: font, height: font * 0.98, ["--word" as string]: `${font}px` }}
          >
            {Array.from(c.tag).map((ch, i) => (
              <motion.span
                key={`${lang}-${i}`}
                className="inline-block"
                {...(reduce
                  ? {}
                  : { initial: { y: "0.5em", opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 1.1, ease: EASE, delay: 0.25 + i * 0.05 } })}
              >
                {ch === " " ? " " : ch}
              </motion.span>
            ))}
          </span>

          {/* the photo block: right of the words on desktop, under the word on phones (the word's lower part overlaps it) */}
          <span
            ref={blockRef}
            aria-hidden="true"
            className="hero-block pointer-events-none block"
            style={mobile ? { marginTop: -(font * 0.61) } : undefined}
          >
            <img src="/home/hero-vol-1600.webp" srcSet={PHOTO} sizes="(min-width: 1024px) 56vw, 100vw" alt="" width={SRC_W} height={SRC_H} decoding="async" {...{ fetchpriority: "high" }} className={`${imgClass} z-[1]`} style={{ objectPosition }} />
            <img src="/home/hero-vol-cut-1600.webp" srcSet={CUT} sizes="(min-width: 1024px) 56vw, 100vw" alt="" width={SRC_W} height={SRC_H} decoding="async" className={`${imgClass} hero-people z-[4]`} style={{ objectPosition }} />
          </span>

          <motion.span className="relative z-[5] mt-3 block lg:mt-1" {...rise(0.55)}>
            <span className="tag-bar tag-bar--magenta tag-tilt-r inline-block text-[clamp(1.7rem,0.9rem+2vw,3rem)] font-extrabold leading-none">{c.line2}</span>
          </motion.span>
        </h1>
        <span className="sr-only">{c.photoAlt}</span>

        <motion.p className="relative z-[5] mt-6 max-w-[33rem] text-lg font-semibold leading-snug text-pkf-navy md:text-xl lg:max-w-[min(36vw,34rem)]" {...rise(0.75)}>
          {c.body}
        </motion.p>

        <motion.div className="relative z-[5] mt-7 flex flex-wrap items-center gap-3 pb-10 lg:pb-0" {...rise(0.9)}>
          <Magnetic>
            <button type="button" onClick={() => smoothScrollTo("get-involved-inline")} className="btn-pkf btn-pkf--xl whitespace-nowrap">
              {c.cta}
              <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
            </button>
          </Magnetic>
          <Link to="/wall" className="btn-pkf-line btn-pkf--xl whitespace-nowrap border-2 border-pkf-navy">
            {c.wall}
          </Link>
        </motion.div>
      </div>

      {/* the ribbon: from the white, behind the people, out over the white again */}
      {geo && anchors.length > 0 && <SectionRibbon key={`r-${geo.mobile}`} {...ribbonProps} className="z-[3]" />}

      {/* the ticker: the live count, then the season, the record and the hashtag */}
      <motion.div
        className="hero-ticker relative z-[6] flex items-stretch bg-pkf-gold text-pkf-navy lg:absolute lg:inset-x-0 lg:bottom-0"
        {...(reduce ? {} : { initial: { y: "100%" }, animate: { y: 0 }, transition: { duration: 0.8, ease: EASE, delay: 0.5 } })}
      >
        <div className="flex shrink-0 items-center gap-3 bg-white px-4 py-2 md:px-6" title={asOf ? `${c.asOf} ${asOf}` : undefined}>
          <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" className="text-[1.15rem] font-black md:text-[1.5rem]" />
          <span className="hidden flex-col text-sm font-bold leading-tight sm:flex">
            {c.counterLabel}
            {asOf && <span className="text-xs font-semibold">{c.asOf} {asOf}</span>}
          </span>
        </div>
        <div className="marquee marquee--flat min-w-0 flex-1" style={{ ["--marquee-duration" as string]: "38s" }}>
          <div className="marquee__track h-full items-center">
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1 ? true : undefined}>
                {[c.counterGoal, ...c.ticker].map((item, i) => (
                  <li key={`${copy}-${i}`} className="flex items-center whitespace-nowrap text-[0.95rem] font-extrabold md:text-base">
                    <span className="mx-6 inline-block h-2 w-2 bg-pkf-navy md:mx-8" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
