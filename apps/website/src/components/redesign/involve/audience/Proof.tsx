import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { usePartnerDirectory, type PartnerEntry } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { FadeUp } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";
import { featuredFirst, groupsOf, partnersIn, type PartnerGroupKey } from "../partnerGroups";
import ManyMore, { manyMoreLink } from "../partners/ManyMore";

/** A logo we can actually load: a full URL or a path on this site (the sheet has a few bare file names). */
export function hasLogo(p: PartnerEntry) {
  return !!p.logoUrl && /^(https?:\/\/|\/)/.test(p.logoUrl);
}

/** The partner's website as a full link (the sheet stores most without https://). */
export function website(p: PartnerEntry) {
  if (!p.website) return null;
  return /^https?:\/\//.test(p.website) ? p.website : `https://${p.website}`;
}

/** "See every partner" and "Join them" (back up to this page's form) at the end of a wall. */
function WallLinks({ ink }: { ink: "navy" | "white" }) {
  const c = useInvolveCopy();
  return (
    <>
      <Link to="/partners" className={manyMoreLink(ink)}>
        {c.common.seeAllPartners}
        <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
      </Link>
      <button type="button" onClick={() => smoothScrollTo("form")} className={manyMoreLink(ink)}>
        {c.partners.joinThem}
        <ArrowDown size={16} className="transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true" />
      </button>
    </>
  );
}

/**
 * Real partner logos for one audience, read live from the partner directory, major partners first (partnerGroups.ts),
 * in frames of a few different sizes and slight tilts (the coalition look). It is a sample, never the whole list:
 * ten logos fill whole rows at every width, then "and many more" in the audience's colour with the next logos fanned
 * out behind, a link to every partner and a way back up to the form. New partners appear on their own.
 */
export function LogoWall({
  groups,
  heading,
  color,
  ink,
  limit = 10,
}: {
  groups: PartnerGroupKey[];
  heading: string;
  color: string;
  ink: "navy" | "white";
  limit?: number;
}) {
  const c = useInvolveCopy();
  const reduce = useReducedMotion();
  const { data } = usePartnerDirectory();
  const all = useMemo(() => {
    const entries = data ?? [];
    // one group keeps its own order; several groups are merged and ranked together
    const list = groups.length === 1 ? partnersIn(entries, groups[0]) : featuredFirst(entries.filter((p) => groupsOf(p).some((g) => groups.includes(g))));
    return list.filter(hasLogo);
  }, [data, groups]);
  const logos = all.slice(0, limit);
  const more = all.slice(limit);
  if (logos.length === 0) return null;

  return (
    <section className="bg-white py-20 md:py-24">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker text-pkf-orange">{c.common.alreadyWithUs}</p>
          <h2 className="display-md mt-4 max-w-[22ch] text-pkf-navy">{heading}</h2>
        </FadeUp>
        <ul className="mt-12 grid grid-flow-dense grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {logos.map((p, i) => {
            const wide = i % 5 === 0;
            const tilt = [-1.2, 0.8, 0, 1.4, -0.6, 0][i % 6];
            const href = website(p);
            const frame = <img src={p.logoUrl!} alt={p.name} loading="lazy" decoding="async" />;
            const cls = `inv-logo-frame h-28 md:h-32 ${p.dark ? "!bg-pkf-sky" : ""}`;
            return (
              <motion.li
                key={p.id}
                className={wide ? "col-span-2" : ""}
                initial={reduce ? false : { opacity: 0, y: 26, rotate: tilt * 3 }}
                whileInView={{ opacity: 1, y: 0, rotate: tilt }}
                viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                transition={{ duration: 0.7, ease: EASE, delay: (i % 6) * 0.06 + Math.floor(i / 6) * 0.08 }}
              >
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={cls} title={p.name}>
                    {frame}
                  </a>
                ) : (
                  <div className={cls} title={p.name}>
                    {frame}
                  </div>
                )}
              </motion.li>
            );
          })}
        </ul>
        <ManyMore variant="band" color={color} ink={ink} logos={more} title={c.partners.manyMore} body={c.partners.manyMoreBody}>
          <WallLinks ink={ink} />
        </ManyMore>
      </div>
    </section>
  );
}

/**
 * The crests of the municipalities in the directory, as one wall that ripples in from the centre, then "and many
 * more to come" (every town in Puerto Rico is already here, so this one looks ahead).
 */
export function CrestWall({ heading, color, ink }: { heading: string; color: string; ink: "navy" | "white" }) {
  const c = useInvolveCopy();
  const reduce = useReducedMotion();
  const { data } = usePartnerDirectory();
  const towns = useMemo(() => partnersIn(data ?? [], "municipalities").filter(hasLogo), [data]);
  if (towns.length === 0) return null;
  const mid = (towns.length - 1) / 2;

  return (
    <section className="bg-white py-20 md:py-24">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker text-[#2a8f39]">{c.common.alreadyWithUs}</p>
          <h2 className="display-md mt-4 max-w-[26ch] text-pkf-navy">{heading}</h2>
        </FadeUp>
        <ul className="inv-crests mt-12">
          {towns.map((p, i) => (
            <motion.li
              key={p.id}
              className="inv-crest"
              initial={reduce ? false : { opacity: 0, scale: 0.4 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "0px 0px -5% 0px" }}
              transition={{ duration: 0.5, ease: EASE, delay: Math.abs(i - mid) * 0.012 }}
            >
              <img src={p.logoUrl!} alt={p.name} loading="lazy" decoding="async" />
              <span className="inv-crest__name" aria-hidden="true">
                {p.name}
              </span>
            </motion.li>
          ))}
        </ul>
        <ManyMore variant="band" color={color} ink={ink} logos={[]} title={c.partners.manyMoreToCome} body={c.partners.manyMoreBody}>
          <WallLinks ink={ink} />
        </ManyMore>
      </div>
    </section>
  );
}
