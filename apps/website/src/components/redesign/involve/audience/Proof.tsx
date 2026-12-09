import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { usePartnerDirectory, type PartnerEntry } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { FadeUp } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";

/** A logo we can actually load: a full URL or a path on this site (the sheet has a few bare file names). */
export function hasLogo(p: PartnerEntry) {
  return !!p.logoUrl && /^(https?:\/\/|\/)/.test(p.logoUrl);
}

/** The partner's website as a full link (the sheet stores most without https://). */
export function website(p: PartnerEntry) {
  if (!p.website) return null;
  return /^https?:\/\//.test(p.website) ? p.website : `https://${p.website}`;
}

/**
 * Real partner logos for one audience, in frames of a few different sizes and slight tilts (the coalition look),
 * read live from the partner directory. Frames drop in one after another when the wall comes into view.
 */
export function LogoWall({ categories, heading, limit = 18 }: { categories: string[]; heading: string; limit?: number }) {
  const c = useInvolveCopy().common;
  const reduce = useReducedMotion();
  const { data } = usePartnerDirectory();
  const logos = useMemo(
    () => (data ?? []).filter((p) => hasLogo(p) && categories.includes(p.category)).slice(0, limit),
    [data, categories, limit],
  );
  if (logos.length === 0) return null;

  return (
    <section className="bg-white py-20 md:py-24">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <FadeUp>
            <p className="inv-kicker text-pkf-orange">{c.alreadyWithUs}</p>
            <h2 className="display-md mt-4 max-w-[22ch] text-pkf-navy">{heading}</h2>
          </FadeUp>
          <FadeUp delay={0.1}>
            <Link to="/partners" className="link-draw inline-flex min-h-[44px] items-center gap-1.5 text-[0.98rem]">
              {c.seeAllPartners}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </FadeUp>
        </div>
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
      </div>
    </section>
  );
}

/** The crests of the municipalities in the directory, as one wall that ripples in from the centre. */
export function CrestWall({ heading }: { heading: string }) {
  const c = useInvolveCopy().common;
  const reduce = useReducedMotion();
  const { data } = usePartnerDirectory();
  const towns = useMemo(
    () => (data ?? []).filter((p) => p.category === "Government" && hasLogo(p)).sort((a, b) => a.name.localeCompare(b.name, "es")),
    [data],
  );
  if (towns.length === 0) return null;
  const mid = (towns.length - 1) / 2;

  return (
    <section className="bg-white py-20 md:py-24">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker text-[#2a8f39]">{c.alreadyWithUs}</p>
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
      </div>
    </section>
  );
}
