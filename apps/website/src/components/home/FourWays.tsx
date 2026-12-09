import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { useAmbassadors } from "@/hooks/useAmbassadors";
import { EASE } from "@/lib/motion";
import { pt, type RibbonTone } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import photoIndividuals from "@/assets/home/way-individuals.webp";
import photoAmbassadors from "@/assets/home/way-ambassadors.webp";
import photoOrganizations from "@/assets/home/way-organizations.webp";
import photoChampions from "@/assets/home/way-champions.webp";
import { useHomeCopy } from "./copy";
import { FieldWipe, RiseHeadline } from "./motion";

type Card = {
  key: string;
  photo: string;
  alt: string;
  position: string;
  badge?: string;
  block: string;
  text: string;
  bullet: string;
  btn: string;
  title: string;
  subtitle: string;
  bullets: string[];
  cta: (cls: string, arrow: ReactNode) => ReactNode;
};

const strip = (s: string) => s.replace(/^→\s*/, "");

// A band of ribbon that draws across the bottom of the photo when a card is hovered, like a ribbon round a gift.
const BAND = [pt(-0.08, 0.8), pt(0.35, 0.93), pt(0.7, 0.8), pt(1.08, 0.9)];
// the hover band's colours, card by card (their blocks are sky, orange, gold, magenta): each reads on its card
const BAND_TONES: RibbonTone[] = ["sunset", "sky", "sky", "sun"];

/**
 * Four ways to take part (#join): four big cards, each a real photo over a solid block of brand colour
 * (Individuals sky, Ambassadors orange, Organizations gold, Kindness Champions magenta), with their links. The
 * Ambassadors card carries the live ambassador count.
 */
export default function FourWays() {
  const { t } = useLanguage();
  const c = useHomeCopy().ways;
  const tp = t.twoPaths;
  const reduce = useReducedMotion();
  const { data: ambassadors } = useAmbassadors();
  const ambassadorCount = ambassadors?.length ?? 0;
  const [hover, setHover] = useState<string | null>(null);

  const cards: Card[] = [
    {
      key: "individuals",
      photo: photoIndividuals,
      alt: "Volunteers handing out water to a driver",
      position: "50% 45%",
      block: "bg-white",
      text: "text-pkf-navy",
      bullet: "bg-pkf-sky",
      btn: "",
      title: tp.indTitle,
      subtitle: tp.indSubtitle,
      bullets: [tp.indBullet1, tp.indBullet2, tp.indBullet3, tp.indBullet4].map(strip),
      cta: (cls, arrow) => (
        <button type="button" onClick={() => smoothScrollTo("get-involved-inline")} className={cls}>
          {tp.indCta}
          {arrow}
        </button>
      ),
    },
    {
      key: "ambassadors",
      photo: photoAmbassadors,
      alt: "Kindness ambassadors together at a community event",
      position: "50% 40%",
      badge: ambassadorCount > 0 ? `${ambassadorCount}+ ${t.leadTheWave.statLabel}` : undefined,
      block: "bg-pkf-orange",
      text: "text-pkf-navy",
      bullet: "bg-pkf-navy",
      btn: "btn-pkf--white",
      title: tp.ambTitle,
      subtitle: tp.ambSubtitle,
      bullets: [tp.ambBullet1, tp.ambBullet2, tp.ambBullet3, tp.ambBullet4].map(strip),
      cta: (cls, arrow) => (
        <Link to="/get-involved/ambassadors" className={cls}>
          {tp.ambCta}
          {arrow}
        </Link>
      ),
    },
    {
      key: "organizations",
      photo: photoOrganizations,
      alt: "Volunteers packing bags together under a tent",
      position: "50% 35%",
      block: "bg-pkf-gold",
      text: "text-pkf-navy",
      bullet: "bg-pkf-navy",
      btn: "btn-pkf--white",
      title: tp.grpTitle,
      subtitle: tp.grpSubtitle,
      bullets: [tp.grpBullet1, tp.grpBullet2, tp.grpBullet3, tp.grpBullet4].map(strip),
      cta: (cls, arrow) => (
        <Link to="/get-involved/companies" className={cls}>
          {tp.grpCta}
          {arrow}
        </Link>
      ),
    },
    {
      key: "champions",
      photo: photoChampions,
      alt: "A reporter holding up a Pásalo Pa'lante kindness card in a TV studio",
      position: "60% 35%",
      block: "bg-pkf-magenta",
      text: "text-white",
      bullet: "bg-pkf-gold",
      btn: "btn-pkf--white",
      title: tp.champTitle,
      subtitle: tp.champSubtitle,
      bullets: [tp.champBullet1, tp.champBullet2, tp.champBullet3, tp.champBullet4].map(strip),
      cta: (cls, arrow) => (
        <Link to="/commit?role=champion" className={cls}>
          {tp.champCta}
          {arrow}
        </Link>
      ),
    },
  ];

  const arrow = <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />;

  return (
    <section id="join" className="relative isolate scroll-mt-[72px] bg-white pb-20 pt-16 md:pb-28 md:pt-24">
      {/* a sky field wipes in from the left after the white pledge form; the first card's block turns white on it */}
      <FieldWipe tone="bg-pkf-sky" from="left" />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <RiseHeadline
            className="display-xl text-pkf-navy lg:col-span-7"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <p className="max-w-xl text-lg font-semibold leading-snug text-pkf-navy md:text-xl lg:col-span-5 lg:pb-3">{tp.body}</p>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-5 md:mt-16 md:grid-cols-2 md:gap-6">
          {cards.map((card, i) => (
            <motion.li
              key={card.key}
              initial={reduce ? false : { opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -12% 0px" }}
              transition={{ duration: 0.9, ease: EASE, delay: (i % 2) * 0.12 }}
              className="group flex flex-col overflow-hidden rounded-[4px] shadow-[0_40px_70px_-44px_rgba(14,35,75,0.65)]"
              onMouseEnter={() => setHover(card.key)}
              onMouseLeave={() => setHover((h) => (h === card.key ? null : h))}
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-pkf-navy">
                <motion.img
                  src={card.photo}
                  alt={card.alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out-soft group-hover:scale-[1.05]"
                  style={{ objectPosition: card.position }}
                  initial={reduce ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
                  whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.1 + (i % 2) * 0.12 }}
                />
                {!reduce && hover === card.key && (
                  <SectionRibbon anchors={BAND} tone={BAND_TONES[i % BAND_TONES.length]} wmin={44} wmax={56} tip={160} px={50} base={640} minScale={0.7} duration={0.9} delay={0} viewAmount={0} glint={false} className="hidden md:block" />
                )}
                {card.badge && <span className="tag-bar tag-bar--white tag-tilt-l absolute start-4 top-4 text-base font-extrabold md:text-lg">{card.badge}</span>}
              </div>
              <div className={`flex flex-1 flex-col px-6 pb-7 pt-6 md:px-9 md:pb-9 md:pt-8 ${card.block} ${card.text}`}>
                <h3 className="display-md font-extrabold">{card.title}</h3>
                <p className="mt-2 text-lg font-semibold leading-snug md:text-xl">{card.subtitle}</p>
                <ul className="mb-8 mt-5 grid gap-x-6 gap-y-2.5 sm:max-md:grid-cols-2 xl:grid-cols-2">
                  {/* a phone shows the first two of each, so the four cards don't stall the scroll (the button leads to the rest) */}
                  {card.bullets.map((b, k) => (
                    <li key={b} className={`flex gap-3 text-base font-medium leading-snug ${k >= 2 ? "max-md:hidden" : ""}`}>
                      <span className={`mt-[0.45em] h-2.5 w-2.5 shrink-0 ${card.bullet}`} aria-hidden="true" />
                      {b}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto">{card.cta(`btn-pkf btn-pkf--xl ${card.btn} w-full !justify-between sm:max-md:w-auto xl:w-auto`, arrow)}</div>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
