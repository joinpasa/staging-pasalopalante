import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { usePartnerDirectory } from "@/hooks/usePartnerDirectory";
import Marquee from "@/components/brand/Marquee";
import RollingNumber from "@/components/brand/RollingNumber";
import { EASE } from "@/lib/motion";
import { useHomeCopy } from "./copy";
import { FadeUp } from "./motion";

// Outlets that covered the 2025 campaign: their own logo files (see public/press/logos/SOURCES.md).
const PRESS = [
  { file: "wipr", name: "WIPR" },
  { file: "telemundo-pr", name: "Telemundo Puerto Rico" },
  { file: "wapa-tv", name: "WAPA TV" },
  { file: "teleonce", name: "Teleonce" },
  { file: "noticentro", name: "NotiCentro" },
  { file: "radio-grito", name: "Radio Grito" },
  { file: "la-mega", name: "La Mega 106.9" },
  { file: "vive-la-manana", name: "Vive la Mañana" },
];

/**
 * Proof (#proof, with #story): the 2025 record in the team's agreed wording, set huge on a gold bar that wipes in,
 * where it came from, three numbers that roll, the outlets that covered it and every partner, in two moving strips.
 */
export default function ProofSection() {
  const { lang } = useLanguage();
  const c = useHomeCopy().proof;
  const reduce = useReducedMotion();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const { data: partners } = usePartnerDirectory();
  // Dark-flagged logos are made for a dark background; these strips are white.
  const logos = useMemo(() => (partners ?? []).filter((p) => p.logoUrl && !p.dark), [partners]);

  return (
    <section id="proof" className="relative overflow-hidden bg-white pb-16 pt-20 md:pb-24 md:pt-32">
      <div id="story" className="mx-auto max-w-[1440px] scroll-mt-28 px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="tag-bar tag-bar--magenta tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
        </FadeUp>

        <h2 className="mt-6 text-pkf-navy md:mt-8">
          <span className="hl-light block text-[clamp(2rem,1rem+3.2vw,4.2rem)] leading-[1.02] tracking-[-0.03em]">{c.big1}</span>
          <span className="relative mt-1 inline-block">
            <motion.span
              aria-hidden="true"
              className="absolute inset-x-[-0.12em] inset-y-[0.06em] origin-left bg-pkf-gold"
              initial={reduce ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.9, ease: [0.77, 0, 0.18, 1] }}
            />
            <motion.span
              className="relative block font-black leading-[1] tracking-[-0.045em] xl:whitespace-nowrap"
              // sized to the line's length so it stays on one line on wide screens in English and Spanish
              style={{ fontSize: `clamp(2.7rem, ${(88 / (c.big2.length * 0.6)).toFixed(2)}vw, 9rem)` }}
              initial={reduce ? false : { y: "0.35em", opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.9, ease: EASE, delay: 0.35 }}
            >
              {c.big2}
            </motion.span>
          </span>
          <span className="hl-heavy mt-2 block text-[clamp(2rem,1rem+3.2vw,4.2rem)] leading-[1.02] tracking-[-0.03em]">{c.big3}</span>
        </h2>

        <div className="mt-12 grid gap-10 md:mt-16 lg:grid-cols-12 lg:gap-12">
          <FadeUp className="lg:col-span-4">
            <p className="text-lg font-semibold leading-relaxed text-pkf-navy md:text-xl">{c.body}</p>
          </FadeUp>
          <ul className="grid gap-0 border-t-[3px] border-pkf-navy sm:grid-cols-3 lg:col-span-8">
            {c.stats.map((s, i) => (
              <li key={i} className={`border-b-[3px] border-pkf-navy py-5 sm:border-b-0 sm:py-6 ${i > 0 ? "sm:border-s-[3px] sm:ps-6" : ""} ${i < 2 ? "sm:pe-6" : ""}`}>
                <RollingNumber value={s.value} locale={locale} suffix={s.suffix} className="giant text-[clamp(2.4rem,0.9rem+2.6vw,3.4rem)] text-pkf-navy" />
                <p className="mt-2 text-base font-bold leading-snug text-pkf-navy md:text-lg">{s.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* the outlets that covered it */}
      <div className="mt-16 md:mt-24">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-3 px-5 md:px-10 lg:px-14">
          <p className="text-xl font-extrabold text-pkf-navy md:text-2xl">{c.pressLabel}</p>
          <Link to="/media" className="inline-flex items-center gap-2 text-base font-extrabold text-pkf-navy underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
            {c.pressLink}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <Marquee
          className="mt-6 border-y-[3px] border-pkf-navy py-6 md:py-8"
          duration={34}
          itemClassName="px-8 md:px-12"
          label={c.pressLabel}
          items={PRESS.map((p) => (
            <img key={p.file} src={`/press/logos/${p.file}.png`} alt={p.name} loading="lazy" decoding="async" className="h-12 w-auto max-w-[220px] object-contain md:h-16" />
          ))}
        />
      </div>

      {/* every partner, the other way */}
      {logos.length > 0 && (
        <div className="mt-10 md:mt-14">
          <Marquee
            reverse
            duration={Math.max(50, logos.length * 2.6)}
            itemClassName="px-6 md:px-9"
            label={c.partnersLink}
            items={logos.map((p) => (
              <img key={p.id} src={p.logoUrl!} alt={p.name} loading="lazy" decoding="async" className="h-14 w-auto max-w-[180px] object-contain md:h-[72px]" />
            ))}
          />
          <div className="mx-auto mt-6 max-w-[1440px] px-5 md:px-10 lg:px-14">
            <Link to="/partners" className="inline-flex items-center gap-2 text-base font-extrabold text-pkf-navy underline decoration-2 underline-offset-4 hover:text-pkf-magenta">
              {c.partnersLink}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
