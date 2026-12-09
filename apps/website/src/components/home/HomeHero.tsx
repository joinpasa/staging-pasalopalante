import { useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { usePartnerDirectory, type PartnerEntry } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { useHomeCopy } from "./copy";
import { usePledgeTotal } from "./data";
import { Magnetic } from "./motion";
import Marquee from "@/components/brand/Marquee";
import RollingNumber from "@/components/brand/RollingNumber";

/*
 * The hero, 4 Dec 2026 (fourth version). Simone: "we want the hero to be white-ish coloured or bright and glossy ...
 * find ... a good transition between white and the image", then "I want like showing kindness", "something glossy
 * image and really bright", and "we want a group of ppl" (the two-person shots looked romantic, not wholesome).
 *
 * So the photo is a bright, glossy group being kind together (Pexels stock, models, not PKF participants: the words
 * never say who they are), shot against a white wall, and a soft mask melts it into the white page instead of
 * putting it in a box. On a phone the photo comes first, full width under the navbar, and the words rise over its
 * faded foot, so the moment is the first thing you see. On a computer the words sit on the white at the left and
 * the photo comes in from the right. The live pledge count sits in a small chip above the headline, and the
 * partner logos follow in a slow strip.
 *
 * Simone chose this photo over a group hug the same day ("Keep volunteers").
 */

// the photo, cropped tall for phones and tablets and wide for a computer, with its framing at each size
const PHOTO = { file: "volunteers", pos: { phone: "50% 30%", tablet: "50% 24%", desktop: "100% 40%" } };
// partner logos that don't work on white (a black square) or whose file is missing; hidden from the strip
const SKIP_PARTNERS = new Set(["ahorgah keklebesi foundation", "c-suite network"]);

function orderedLogos(partners: PartnerEntry[] | undefined) {
  const ok = (partners ?? []).filter(
    (p) => p.logoUrl && !p.dark && /^(https?:)?\//.test(p.logoUrl) && !SKIP_PARTNERS.has(p.name.trim().toLowerCase()),
  );
  // recognisable partners first (featured, then education, media, nonprofits, companies), the municipal crests after
  const rank = (p: PartnerEntry) => (p.featured ? 0 : /gov/i.test(p.category) ? 2 : 1);
  return [...ok].sort((a, b) => rank(a) - rank(b));
}

export default function HomeHero() {
  const { lang } = useLanguage();
  const shot = PHOTO;
  const c = useHomeCopy().hero;
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  const { data: partners } = usePartnerDirectory();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const logos = useMemo(() => orderedLogos(partners), [partners]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  // the photo drifts down and in a touch as the hero scrolls away
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 90]);
  const zoom = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [1, 1.07]);

  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.85, ease: EASE, delay } };

  return (
    <section ref={sectionRef} id="top" aria-labelledby="hero-title" className="hero-blend relative isolate mt-[72px] overflow-hidden bg-white">
      <div className="hero-blend__stage relative">
        {/* the photo, with no edges: it melts into the white */}
        <motion.div
          className="hero-blend__photo relative z-[1]"
          style={{ "--pos-phone": shot.pos.phone, "--pos-tablet": shot.pos.tablet, "--pos-desktop": shot.pos.desktop } as CSSProperties}
          {...(reduce
            ? {}
            : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 1.4, ease: EASE, delay: 0.15 } })}
        >
          <motion.div className="h-full w-full" style={{ y: drift }}>
            <motion.picture
              className="block h-full w-full"
              style={{ scale: zoom }}
              {...(reduce ? {} : { initial: { scale: 1.12 }, animate: { scale: 1 }, transition: { duration: 2.6, ease: EASE, delay: 0.1 } })}
            >
              <source
                media="(min-width: 1024px)"
                srcSet={`/home/hero/${shot.file}-wide-960.webp 960w, /home/hero/${shot.file}-wide-1280.webp 1280w, /home/hero/${shot.file}-wide-1920.webp 1920w`}
                sizes="72vw"
              />
              <img
                src={`/home/hero/${shot.file}-tall-900.webp`}
                srcSet={`/home/hero/${shot.file}-tall-640.webp 640w, /home/hero/${shot.file}-tall-900.webp 900w, /home/hero/${shot.file}-tall-1400.webp 1400w`}
                sizes="100vw"
                width={900}
                height={791}
                alt={c.photo}
                decoding="async"
                {...{ fetchpriority: "high" }}
                className="hero-blend__img h-full w-full object-cover"
              />
            </motion.picture>
          </motion.div>
        </motion.div>

        {/* the words: centred on a phone (over the foot of the photo), on the white at the left on a computer */}
        <div className="hero-blend__words relative z-[2] mx-auto max-w-[1240px] px-5 md:px-10 lg:flex lg:min-h-[inherit] lg:items-center lg:pb-16 lg:pt-10">
          <div className="flex flex-col items-center text-center lg:max-w-[min(680px,50%)] xl:max-w-[min(700px,56%)] lg:items-start lg:text-left">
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
              className="mt-4 max-w-[34rem] text-base font-medium leading-relaxed text-pkf-navy/85 md:mt-6 md:text-xl md:leading-relaxed lg:max-w-[26rem] xl:max-w-[30rem]"
              {...rise(0.3)}
            >
              {c.body}
            </motion.p>

            <motion.div
              className="mt-6 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center sm:justify-center md:mt-8 lg:justify-start"
              {...rise(0.4)}
            >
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
              <Link
                to="/wall"
                className="btn-pkf-line btn-pkf--xl inline-flex items-center justify-center whitespace-nowrap border-2 border-pkf-navy bg-white/80 backdrop-blur-sm"
              >
                {c.wall}
              </Link>
            </motion.div>
          </div>
        </div>

      </div>

      {/* the partners: official logos straight on the white, slowly moving */}
      <motion.div
        className="relative z-[2] pb-8 pt-2 md:pb-10 md:pt-4"
        {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.9, delay: 0.9 } })}
      >
        <p className="px-5 text-center text-sm font-extrabold text-pkf-navy md:text-base">{c.partnersLabel}</p>
        <div className="mt-3 min-h-[60px] md:min-h-[72px]">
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
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-extrabold text-pkf-navy underline decoration-2 underline-offset-4 hover:text-pkf-magenta md:text-base"
          >
            {c.partnersLink}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </p>
      </motion.div>
    </section>
  );
}
