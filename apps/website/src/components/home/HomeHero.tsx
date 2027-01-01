import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Instagram } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { usePartnerDirectory } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { useHomeCopy } from "./copy";
import { LAST_KNOWN, seasonDaysLeft, usePledgeTotal } from "./data";
import { orderedPartnerLogos } from "./partners";
import { Magnetic } from "./motion";
import { HANDLES } from "./socials";
import Marquee from "@/components/brand/Marquee";
import RollingNumber from "@/components/brand/RollingNumber";
import { ThreadPiece } from "./thread";
import TodayKindness from "./TodayKindness";

/*
 * The hero, 10 Dec 2026 (sixth version). Simone: "the kids aren't really in white background ... find something else
 * and make it bigger ... I'm scared we won't be able to read the words ... then add swirls and ribbons and stuff there
 * too."
 *
 * A big picture banner (Pexels 8813511, children arm in arm on a sunny lawn; stock models, not PKF participants, so the
 * words never say who they are), nearly the full height of the first screen, inset from the screen's edges with small
 * corners. The words never sit on the photo: they are on a solid white panel that overlaps the photo's bottom edge
 * (lower left on a computer, under the photo on a phone), over grass and legs only, never a face. No dark overlay.
 *
 * The background ribbon (thread.tsx, piece 0) comes out from behind the photo and swirls in the white round the panel.
 */

// the photo's framing: the faces stay in view at the top (the panel covers only grass and legs)
const KIDS_POS = "object-[50%_30%] sm:object-[50%_20%] lg:object-[50%_15%]";

export default function HomeHero() {
  const { lang } = useLanguage();
  const c = useHomeCopy().hero;
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  const { data: partners } = usePartnerDirectory();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const logos = useMemo(() => orderedPartnerLogos(partners), [partners]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const wrapRef = useRef<HTMLDivElement>(null);

  // 10 Dec 2026 (round 5b): on a computer the whole headline and the pledge button are on the first screen, with
  // the meditation bar showing, from 1280 by 720 up. The photo's height is worked out from the screen: what is left
  // once the bar, the panel's words and button are counted (the panel overlaps the photo's foot by 28%). The photo
  // keeps a little room above the tallest head, so no head is ever cut at the top.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const photo = wrap.querySelector<HTMLElement>("[data-hero-photo]");
      const panel = wrap.querySelector<HTMLElement>("[data-hero-panel]");
      const img = photo?.querySelector("img");
      if (!photo || !panel || !img) return;
      if (window.innerWidth < 1024) {
        wrap.style.removeProperty("--hero-h");
        img.style.removeProperty("object-position");
        return;
      }
      // where the headline and the button end, from the panel's top (offsets: the words may still be rising in)
      const below = (el: HTMLElement) => {
        let y = 0;
        let n: HTMLElement | null = el;
        while (n && n !== panel) {
          y += n.offsetTop;
          n = n.offsetParent as HTMLElement | null;
        }
        return y + el.offsetHeight;
      };
      const need = Math.max(...Array.from(panel.querySelectorAll<HTMLElement>("h1,[data-hero-cta]")).map(below));
      const top = photo.getBoundingClientRect().top + window.scrollY;
      const h = Math.round(Math.min(780, Math.max(300, (window.innerHeight - 16 - need - top) / 0.72)));
      wrap.style.setProperty("--hero-h", `${h}px`);
      // the photo (3:2) fills the banner's width; its tallest head starts 8% down, so show from 5% down where it can
      const imgH = (photo.clientWidth * 1602) / 2400;
      const pos = imgH > h ? Math.min(0.15, (0.05 * imgH) / (imgH - h)) : 0.15;
      img.style.objectPosition = `50% ${(pos * 100).toFixed(1)}%`;
    };
    fit();
    window.addEventListener("resize", fit);
    // (the bar closing, fonts arriving, the live count's width)
    const ro = new ResizeObserver(fit);
    ro.observe(document.body);
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => {
      window.removeEventListener("resize", fit);
      ro.disconnect();
    };
  }, []);

  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.85, ease: EASE, delay } };
  // the photo fades in (never scaled or moved, so its framing stays put)
  const fade = reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 1.1, ease: EASE, delay: 0.1 } };

  return (
    <section id="top" aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-white">
      {/* the background ribbon: it comes out from behind the photo and swirls in the white round the panel */}
      <ThreadPiece k={0} />
      {/* (round 5b) a second one, kept to the lane under the panel (thread.tsx, PIECE 14 `band`), so a computer gets a
          swirl beside the panel and another below it, and a phone gets the one below */}
      <ThreadPiece k={14} />

      {/* (hero-fit: the photo's height is set from the screen, above; home-golive.css sets the words a size smaller
          on a short computer screen) */}
      <div ref={wrapRef} className="hero-fit relative mx-auto max-w-[1680px] px-3 pt-3 [--hero-h:clamp(480px,calc(100svh-250px),780px)] sm:px-4 md:px-5 md:pt-4">
        {/* the photo: a big banner, inset from the screen's edges with small corners, never bleeding off the page */}
        <motion.figure
          data-hero-frame=""
          data-hero-photo=""
          className="relative z-0 m-0 aspect-square overflow-hidden rounded-[6px] sm:aspect-[16/10] lg:aspect-auto lg:h-[var(--hero-h)]"
          {...fade}
        >
          <picture className="block h-full w-full">
            <source
              media="(min-width: 640px)"
              srcSet="/home/hero-friends-1000.webp 1000w, /home/hero-friends-1600.webp 1600w, /home/hero-friends-2400.webp 2400w"
              sizes="100vw"
            />
            <img
              src="/home/hero-friends-m-720.webp"
              srcSet="/home/hero-friends-m-720.webp 720w, /home/hero-friends-m-1080.webp 1080w"
              sizes="96vw"
              width={720}
              height={720}
              alt={c.photo}
              decoding="async"
              {...{ fetchpriority: "high" }}
              className={`block h-full w-full object-cover ${KIDS_POS}`}
            />
          </picture>
        </motion.figure>

        {/* the words, on a solid white panel that overlaps the photo's bottom edge (never straight on the photo, never
            over a face: the faces are all in the photo's upper half). On a computer it sits at the lower left. */}
        <div
          data-hero-panel=""
          className="relative z-[3] -mt-12 rounded-[6px] bg-white px-3.5 pb-6 pt-6 shadow-[0_24px_60px_-34px_rgba(14,35,75,0.55)] min-[400px]:px-5 sm:mx-8 sm:-mt-24 md:px-10 md:pb-9 md:pt-9 lg:mx-0 lg:ms-[clamp(24px,3.4vw,64px)] lg:mt-[calc(var(--hero-h)*-0.28)] lg:w-[min(1120px,calc(100%-2*clamp(24px,3.4vw,64px)))] lg:px-10 lg:pb-8 lg:pt-8"
        >
          <div className="flex flex-col items-center text-center lg:grid lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:items-start lg:gap-x-12 lg:text-start">
           <div className="flex flex-col items-center lg:items-start">
            <motion.p
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#e8f6fd] px-3 py-1.5 text-[0.78rem] font-semibold min-[400px]:text-[0.9rem] text-pkf-navy md:px-4 md:py-2 md:text-base"
              {...rise(0)}
            >
              <span className="hero-live inline-block h-2 w-2 shrink-0 rounded-full bg-pkf-magenta" aria-hidden="true" />
              <span className="sr-only">{c.live}:</span>
              <RollingNumber value={pledged} locale={locale} placeholder={LAST_KNOWN.acts.toLocaleString(locale)} className="font-extrabold tabular-nums" />
              <span>{c.counterShort}</span>
            </motion.p>

            <h1
              id="hero-title"
              className="mt-4 max-w-[15ch] text-[clamp(2.05rem,1.1rem+4.4vw,4rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-pkf-navy [text-wrap:balance] md:mt-6 lg:max-w-none lg:text-[clamp(2.4rem,0.8rem+2.4vw,3.4rem)]"
            >
              <motion.span className="block" {...rise(0.08)}>
                {c.line1}
              </motion.span>
              <motion.span className="block" {...rise(0.18)}>
                <span className="text-pkf-sky">{c.tag}</span> {c.line2}
              </motion.span>
            </h1>
           </div>

           <div className="flex flex-col items-center lg:items-start lg:pt-1">
            <motion.p
              className="mt-4 max-w-[34rem] text-base font-medium leading-relaxed text-pkf-navy/85 md:mt-6 md:text-xl md:leading-relaxed lg:mt-0 lg:max-w-none lg:text-lg lg:leading-relaxed"
              {...rise(0.3)}
            >
              {seasonDaysLeft() > 0 ? c.body : c.bodyAfter}
            </motion.p>

            {/* two ways in (30 Dec 2026): the pledge, and today's idea a little further down the page */}
            <motion.div data-hero-cta="" className="mt-6 flex w-full flex-col items-center gap-1.5 sm:w-auto md:mt-8 lg:mt-5 lg:items-start" {...rise(0.4)}>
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
              <button
                type="button"
                onClick={() => smoothScrollTo("today")}
                className="group inline-flex min-h-[44px] items-center gap-2 px-1 text-base font-extrabold text-pkf-navy transition-colors hover:text-pkf-magenta md:text-lg"
              >
                <span className="underline decoration-pkf-gold decoration-[3px] underline-offset-[6px] group-hover:decoration-pkf-magenta">{c.ctaToday}</span>
                <ArrowDown size={19} className="shrink-0" aria-hidden="true" />
              </button>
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
      </div>

      {/* the partners: official logos straight on the white, slowly moving (round 5b: below the first screen, a lane of
          white above them where the page's ribbon swirls out from behind the panel, Simone: "swirls and ribbons and
          stuff there too") */}
      <motion.div
        className="relative z-[2] pb-8 pt-44 md:pb-10 md:pt-52 lg:pt-60"
        {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.9, delay: 0.9 } })}
      >
        {/* today's idea, above the partners (30 Dec 2026) */}
        <TodayKindness className="mb-14 md:mb-16" />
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
