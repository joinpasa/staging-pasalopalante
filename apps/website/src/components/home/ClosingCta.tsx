import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { EASE } from "@/lib/motion";
import { loop, pt } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import RollingNumber from "@/components/brand/RollingNumber";
import friends900 from "@/assets/home/friends-cut-900.webp";
import friends1600 from "@/assets/home/friends-cut-1600.webp";
import { useHomeCopy } from "./copy";
import { usePledgeTotal } from "./data";
import { FieldWipe, Magnetic } from "./motion";

/*
 * The finale ribbon, behind everything in the section (fractions of the section box, desktop only): it comes in low
 * from the left, rises into its one loop beside the pledge button, half hidden behind the friends, and runs off to
 * the right behind them.
 */
// starts with its own tapered tip low in the open space right of the donate link (it used to run along the very
// bottom and was cut flat by the section's edge), loops once beside the pledge button and runs off the right edge
const CLOSE = [pt(0.24, 0.92), loop(0.5, 0.6), pt(1.06, 0.7)];

/**
 * The finale (#pledge-now): a full sky field, the call to action set giant in navy with four friends standing in
 * front of it, a gold ribbon that loops beside the pledge button and runs behind them, the live count, the magenta URL pill, the
 * hashtag, and donating as the quieter second option.
 */
export default function ClosingCta() {
  const { lang } = useLanguage();
  const home = useHomeCopy();
  const c = home.closing;
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  const locale = lang === "es" ? "es-PR" : "en-US";

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { y: "0.5em", opacity: 0 },
          whileInView: { y: 0, opacity: 1 },
          viewport: { once: true, amount: 0.5 },
          transition: { duration: 1, ease: EASE, delay },
        };

  return (
    <section id="pledge-now" className="relative isolate scroll-mt-[72px] overflow-hidden bg-white text-pkf-navy">
      {/* the last field: sky wipes across from the right, after the gold stories */}
      <FieldWipe tone="bg-pkf-sky" from="right" />
      <SectionRibbon
        anchors={CLOSE}
        tone="ember"
        wmin={66}
        wmax={84}
        tip={240}
        px={72}
        loopB={210}
        base={1440}
        minScale={0.75}
        scrub
        scrubStart="top 75%"
        scrubEnd="bottom 95%"
        className="z-0 hidden lg:block"
      />
      <div className="relative mx-auto max-w-[1440px] px-5 pt-16 md:px-10 md:pt-24 lg:min-h-[min(100svh,980px)] lg:px-14">
        <p className="tag-bar tag-bar--white tag-tilt-l relative z-[2] text-base font-extrabold md:text-lg">{c.tagline}</p>

        {/* the words, behind the friends */}
        <h2 className="relative z-[1] mt-5 font-black leading-[0.86] tracking-[-0.05em] md:mt-6" style={{ fontSize: "clamp(3.6rem, 0.4rem + 11.2vw, 11.5rem)" }}>
          <motion.span className="block" {...rise(0)}>
            {c.big1}
          </motion.span>
          <motion.span className="block lg:text-end" {...rise(0.12)}>
            {c.big2}
          </motion.span>
        </h2>

        {/* the friends: in front of the words, standing on the bottom edge */}
        <img
          src={friends1600}
          srcSet={`${friends900} 900w, ${friends1600} 1600w`}
          sizes="(min-width: 1024px) 54vw, 100vw"
          width={1600}
          height={1025}
          alt={c.photoAlt}
          loading="lazy"
          decoding="async"
          className="cutout-lift pointer-events-none relative z-[3] mx-[-5vw] mt-[-3vw] block w-[110vw] max-w-none lg:absolute lg:bottom-0 lg:end-[-1vw] lg:mx-0 lg:mt-0 lg:w-[min(54vw,800px)]"
        />

        {/* the pledge cluster, inside the ribbon's loop */}
        <div className="relative z-[2] pb-16 pt-8 lg:max-w-[36%] lg:pb-36 lg:pt-10">
          <p className="max-w-[34ch] text-lg font-semibold leading-snug md:text-xl">{c.body}</p>

          <div className="mt-10 md:mt-12">
            <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" className="text-[clamp(2.4rem,1.4rem+2.6vw,3.6rem)] font-black tracking-[-0.03em]" />
            <p className="mt-1 text-base font-extrabold md:text-lg">{home.hero.counterLabel}</p>
            <div className="mt-6 flex flex-col items-start gap-4">
              <Magnetic>
                <button type="button" onClick={() => smoothScrollTo("get-involved-inline")} className="btn-pkf btn-pkf--xl">
                  {home.hero.cta}
                  <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
                </button>
              </Magnetic>
              <span className="url-pill text-lg md:text-xl">{c.url}</span>
            </div>
          </div>

          <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-semibold">
            {c.donateLead}
            <Link to="/donate" className="inline-flex min-h-[44px] items-center gap-1.5 font-extrabold underline decoration-2 underline-offset-4 hover:text-white">
              {c.donate}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
