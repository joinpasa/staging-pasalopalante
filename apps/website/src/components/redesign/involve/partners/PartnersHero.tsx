import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import type { PartnerEntry } from "@/hooks/usePartnerDirectory";
import { usePledgeTotal } from "@/components/home/data";
import { EASE, gsap, prefersReducedMotion } from "@/lib/motion";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import RollingNumber from "@/components/brand/RollingNumber";
import { useInvolveCopy } from "../copy";
import { hasLogo } from "../audience/Proof";
import { featuredFirst } from "../partnerGroups";
import tvMorning from "@/assets/getinvolved-door-3.jpg";
import campus from "@/assets/home/story-06.webp";

const HEIGHTS = ["h-28", "h-36", "h-24", "h-32", "h-28", "h-24", "h-36", "h-28", "h-32", "h-24", "h-28", "h-32"];

type Item = { kind: "logo"; p: PartnerEntry } | { kind: "photo"; src: string; alt: string; position: string };

/**
 * Partners hero, on white: the two-weight headline, one short paragraph, the buttons and two live numbers on the
 * left; on the right a sky block holding three columns of real partner logos and two photos of partners on air, in
 * frames of different heights that drift at different speeds as the page scrolls.
 */
export default function PartnersHero({ partners, loading }: { partners: PartnerEntry[]; loading: boolean }) {
  const { t, lang } = useLanguage();
  const tp = t.partnersPage;
  const c = useInvolveCopy().partners;
  const common = useInvolveCopy().common;
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const sectionRef = useRef<HTMLElement>(null);
  const colRefs = useRef<(HTMLUListElement | null)[]>([]);

  // Organizations with a logo made for a light background, the major partners first (partnerGroups.ts), then a few
  // town crests, spread over three columns, with two real photos of partners on air set among them.
  const columns = useMemo(() => {
    const orgs = featuredFirst(partners.filter((p) => hasLogo(p) && !p.dark && p.category !== "Government"));
    const towns = partners.filter((p) => hasLogo(p) && p.category === "Government").slice(0, 3);
    const pick = [...orgs.slice(0, 8), ...towns];
    const cols: Item[][] = [[], [], []];
    pick.forEach((p, i) => cols[i % 3].push({ kind: "logo", p }));
    cols[0].splice(1, 0, { kind: "photo", src: tvMorning, alt: c.heroPhotoAlt[0], position: "50% 40%" });
    cols[2].splice(2, 0, { kind: "photo", src: campus, alt: c.heroPhotoAlt[1], position: "50% 30%" });
    return cols;
  }, [partners, c.heroPhotoAlt]);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current) return;
    // the columns drift at different speeds on wider screens only; phones keep a still wall for smooth touch scrolling
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const speeds = [-60, 50, -30];
      colRefs.current.forEach((el, i) => {
        if (!el) return;
        gsap.fromTo(
          el,
          { y: 0 },
          { y: speeds[i], ease: "none", scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: true } },
        );
      });
    });
    return () => mm.revert();
  }, [columns]);

  return (
    <section ref={sectionRef} className="relative isolate overflow-hidden bg-white text-pkf-navy">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-x-10 gap-y-12 px-5 pb-20 pt-12 md:px-10 md:pt-16 lg:min-h-[calc(92svh-72px)] lg:grid-cols-12 lg:grid-rows-[1fr_auto] lg:gap-y-0 lg:px-14 lg:py-16">
        <div className="relative z-[2] lg:col-span-6 lg:self-end">
          <FadeUp>
            <p className="inv-kicker">{c.eyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h1"
            play="load"
            className="display-hero mt-6"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <FadeUp delay={0.4}>
            <p className="lede mt-7 max-w-[54ch] font-medium">{tp.intro}</p>
          </FadeUp>
          <FadeUp delay={0.55} className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <Link to="/partners/apply" className="inv-btn-navy">
                {tp.becomePartner}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <button type="button" onClick={() => smoothScrollTo("directory")} className="inline-flex min-h-[44px] items-center gap-2 text-base font-850 underline decoration-pkf-sky decoration-[3px] underline-offset-[6px] hover:decoration-pkf-navy">
              {tp.exploreDirectory}
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          </FadeUp>
        </div>

        <div className="relative lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1 lg:self-center">
          <div className="relative mx-auto h-[420px] max-w-[620px] overflow-visible sm:h-[520px] lg:h-[640px]">
            <div className="absolute inset-0 z-[1] grid grid-cols-3 gap-3 overflow-hidden rounded-[8px] bg-pkf-sky px-3 sm:gap-4 sm:px-5">
              {columns.map((col, ci) => (
                <ul key={ci} ref={(el) => (colRefs.current[ci] = el)} className={`flex flex-col gap-3 sm:gap-4 ${ci === 1 ? "pt-16" : ci === 2 ? "pt-6" : "pt-28"}`}>
                  {col.map((it, i) => (
                    <motion.li
                      key={it.kind === "logo" ? it.p.id : it.src}
                      className={it.kind === "logo" ? `inv-logo-frame ${HEIGHTS[(ci * 4 + i) % HEIGHTS.length]}` : "photo-card relative h-44 shrink-0 sm:h-56"}
                      style={{ rotate: [-1.5, 1, 0.5, -1][(ci + i) % 4] }}
                      initial={reduce ? false : { opacity: 0, y: 40, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.8, ease: EASE, delay: 0.3 + i * 0.12 + ci * 0.08 }}
                    >
                      {it.kind === "logo" ? (
                        <img src={it.p.logoUrl!} alt={it.p.name} decoding="async" />
                      ) : (
                        <img src={it.src} alt={it.alt} decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: it.position }} />
                      )}
                    </motion.li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
        {/* on phones the live numbers follow the logos; on wide screens they sit under the words */}
        <FadeUp delay={0.7} className="relative z-[2] lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:self-start">
            <dl className="grid max-w-[560px] grid-cols-1 border-t-[3px] border-pkf-sky sm:grid-cols-2 lg:mt-12">
              <div className="pe-4 pt-5">
                <dd className="font-850 leading-none tracking-[-0.03em]" style={{ fontSize: "clamp(2.3rem, 1.5rem + 2vw, 3.6rem)" }}>
                  {loading ? " " : <RollingNumber value={partners.length} locale={locale} />}
                </dd>
                <dt className="mt-2 text-sm font-bold leading-snug">{c.statPartners}</dt>
              </div>
              <div className="mt-5 border-t border-pkf-hair pt-5 sm:mt-0 sm:border-s sm:border-t-0 sm:ps-5">
                <dd className="font-850 leading-none tracking-[-0.03em]" style={{ fontSize: "clamp(2.3rem, 1.5rem + 2vw, 3.6rem)" }}>
                  <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" />
                </dd>
                <dt className="mt-2 text-sm font-bold leading-snug">{common.pledgedLabel}</dt>
              </div>
            </dl>
        </FadeUp>

      </div>
    </section>
  );
}
