import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Instagram } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { usePartnerDirectory } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { useHomeCopy } from "./copy";
import { usePledgeTotal } from "./data";
import { orderedPartnerLogos } from "./partners";
import { Magnetic } from "./motion";
import { HANDLES } from "./socials";
import Marquee from "@/components/brand/Marquee";
import RollingNumber from "@/components/brand/RollingNumber";
import { ThreadPiece } from "./thread";

/*
 * The hero, 10 Dec 2026 (fifth version). Simone: "Change hero to no bleed and change photo to maybe something that is
 * about kindness with children the world or any light photos."
 *
 * So the photo no longer runs off the right edge and melts into the white: it is a framed photo inside the content
 * width (square-ish 6 px corners, never touching the screen's edge), the bright, sunny stock photo of children
 * laughing together that the project already holds (public/home/hero-kids-*, cleared for use; not PKF participants, so
 * the words never say who they are). On a computer the words sit on the white at the left and the photo stands at the
 * right; on a phone or tablet the photo comes first and the words follow.
 *
 * The homepage's background ribbon starts here (thread.tsx, piece 0): it comes in from beyond the screen's edge and
 * sweeps across behind everything, the framed photo included (10 Dec 2026, Simone: a ribbon never covers a picture),
 * so it shows only in the space around the photo and the words. The headline, the pledge button and the follow links
 * are as they were.
 */

// the photo's framing
const KIDS_POS = "object-[50%_42%] sm:object-[50%_46%] lg:object-[57%_50%]";

export default function HomeHero() {
  const { lang } = useLanguage();
  const c = useHomeCopy().hero;
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  const { data: partners } = usePartnerDirectory();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const logos = useMemo(() => orderedPartnerLogos(partners), [partners]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.85, ease: EASE, delay } };
  // the photo fades in (never scaled or moved, so its framing stays put)
  const fade = reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 1.1, ease: EASE, delay: 0.1 } };

  return (
    <section id="top" aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-white">
      {/* the background ribbon: behind the photo and the words */}
      <ThreadPiece k={0} />

      <div className="relative mx-auto max-w-[1240px] px-5 pt-4 md:px-10 md:pt-8 lg:grid lg:min-h-[clamp(600px,calc(100svh-212px),800px)] lg:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center lg:gap-10 lg:pb-[120px] lg:pt-10">
        {/* the framed photo: inside the content width, never touching the screen's edge */}
        <div className="relative lg:order-2">
          <motion.figure
            data-hero-frame=""
            data-hero-photo=""
            className="relative z-0 m-0 aspect-[6/5] overflow-hidden rounded-[6px] sm:aspect-[16/10] lg:aspect-auto lg:h-[clamp(420px,calc(100svh-250px),640px)]"
            {...fade}
          >
            <picture className="block h-full w-full">
              <source media="(min-width: 640px)" srcSet="/home/hero-kids-900.webp 900w, /home/hero-kids-1400.webp 1400w, /home/hero-kids-2000.webp 2000w" sizes="(min-width: 1024px) 48vw, 92vw" />
              <img
                src="/home/hero-kids-m-720.webp"
                srcSet="/home/hero-kids-m-720.webp 720w, /home/hero-kids-m-1080.webp 1080w"
                sizes="92vw"
                width={720}
                height={960}
                alt={c.photo}
                decoding="async"
                {...{ fetchpriority: "high" }}
                className={`block h-full w-full object-cover ${KIDS_POS}`}
              />
            </picture>
          </motion.figure>
        </div>

        {/* the words: centred under the photo on a phone, on the white at the left on a computer */}
        {/* (10 Dec 2026: a little more room under the photo on phones and tablets, and below the photo and the follow row
            on a computer, for the ribbon that comes out from behind the photo) */}
        <div className="relative z-[3] pt-16 md:pt-[88px] lg:order-1 lg:pt-0">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <motion.p
              className="inline-flex items-center gap-2 rounded-md bg-[#e8f6fd] px-3 py-1.5 text-[0.8rem] font-semibold min-[380px]:text-[0.9rem] text-pkf-navy md:px-4 md:py-2 md:text-base"
              {...rise(0)}
            >
              <span className="hero-live inline-block h-2 w-2 shrink-0 rounded-full bg-pkf-magenta" aria-hidden="true" />
              <span className="sr-only">{c.live}:</span>
              <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" className="font-extrabold tabular-nums" />
              <span>{c.counterShort}</span>
            </motion.p>

            <h1
              id="hero-title"
              className="mt-4 max-w-[15ch] text-[clamp(2.05rem,1.1rem+4.4vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-pkf-navy [text-wrap:balance] md:mt-6 lg:max-w-none lg:text-[clamp(2.7rem,0.6rem+3.6vw,4.1rem)]"
            >
              <motion.span className="block" {...rise(0.08)}>
                {c.line1}
              </motion.span>
              <motion.span className="block" {...rise(0.18)}>
                <span className="text-pkf-sky">{c.tag}</span> {c.line2}
              </motion.span>
            </h1>

            <motion.p
              className="mt-4 max-w-[34rem] text-base font-medium leading-relaxed text-pkf-navy/85 md:mt-6 md:text-xl md:leading-relaxed lg:max-w-[28rem] xl:max-w-[30rem]"
              {...rise(0.3)}
            >
              {c.body}
            </motion.p>

            <motion.div className="mt-6 w-full sm:w-auto md:mt-8" {...rise(0.4)}>
              <Magnetic className="w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => smoothScrollTo("get-involved-inline")}
                  className="btn-pkf btn-pkf--xl inline-flex w-full items-center justify-center gap-2 whitespace-nowrap sm:w-auto"
                >
                  {c.cta}
                  <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
                </button>
              </Magnetic>
            </motion.div>

            {/* the second call to action: follow the three accounts (Simone, 9 Dec) */}
            <motion.nav aria-label={c.followLabel} className="mt-4 flex flex-wrap items-center justify-center gap-x-2 md:mt-5 lg:justify-start" {...rise(0.5)}>
              <span className="text-base font-bold text-pkf-navy/80" aria-hidden="true">
                {c.follow}
              </span>
              <ul className="flex flex-wrap items-center justify-center gap-x-1 lg:justify-start">
                {HANDLES.map((h) => (
                  <li key={h.handle}>
                    <a
                      href={h.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${h.handle}, ${h.name}`}
                      className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] px-1.5 text-base font-extrabold text-pkf-navy transition-colors hover:text-pkf-magenta"
                    >
                      <Instagram size={17} className="shrink-0 text-pkf-magenta" aria-hidden="true" />
                      <span className="underline decoration-pkf-sky decoration-2 underline-offset-[5px] group-hover:decoration-pkf-magenta">{h.handle}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </motion.nav>
          </div>
        </div>
      </div>

      {/* the partners: official logos straight on the white, slowly moving */}
      <motion.div
        className="relative z-[2] pb-8 pt-2 md:pb-10 md:pt-4"
        {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.9, delay: 0.9 } })}
      >
        <p className="px-5 text-center text-sm font-extrabold text-pkf-navy md:text-base">{c.partnersLabel}</p>
        {/* the logos load lazily and slide, so the background ribbon keeps clear of the whole row rather than
            showing behind it as a stripe */}
        <div data-thread-avoid className="mt-3 min-h-[60px] md:min-h-[72px]">
          {logos.length > 0 && (
            <Marquee
              duration={Math.max(60, logos.length * 3)}
              itemClassName="px-5 md:px-8"
              className="py-1"
              label={c.partnersLabel}
              items={logos
                .filter((p) => !hidden.has(p.id))
                .map((p) => (
                  <img
                    key={p.id}
                    src={p.logoUrl!}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                    onError={() => setHidden((s) => new Set(s).add(p.id))}
                    className="h-11 w-auto max-w-[140px] object-contain md:h-14 md:max-w-[170px]"
                  />
                ))}
            />
          )}
        </div>
        <p className="mt-3 text-center">
          <Link
            to="/partners"
            className="inline-flex min-h-[44px] items-center gap-2 text-base font-extrabold text-pkf-navy underline decoration-2 underline-offset-4 hover:text-pkf-magenta"
          >
            {c.partnersLink}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </p>
      </motion.div>
    </section>
  );
}
