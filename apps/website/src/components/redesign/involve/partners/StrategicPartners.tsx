import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useInvolveCopy } from "../copy";

/*
 * Global strategic partners (9 Dec 2026, "everything about us" pass). The old homepage hero showed Te Amo PR,
 * Heartfulness and Yoga Vidya as "Global Strategic Partners"; the redesign had dropped that row. Te Amo PR is the
 * parent nonprofit, so it isn't listed as a partner here. Official logo files already in public/partners, shown on
 * white as they are. `StrategicCards` is also used on /about.
 */
const PARTNERS = [
  { logo: "/partners/faith-based_purity-weaves-destiny-blue-3-1.webp", w: 468, h: 131, colour: "#00a3e0", href: "/meditation-day", external: false },
  { logo: "/partners/faith-based_yoga-vidya.jpg", w: 960, h: 960, colour: "#f37023", href: "/live", external: false },
  { logo: "/partners/corporate_shrm.png", w: 1046, h: 625, colour: "#d81b60", href: "https://shrm.org", external: true },
] as const;

export function StrategicCards({ className = "" }: { className?: string }) {
  const p = useInvolveCopy().partners;
  const reduce = useReducedMotion();
  return (
    <ul className={`grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6 ${className}`}>
      {p.strategicList.map((item, i) => {
        const meta = PARTNERS[i];
        const linkClass =
          "mt-auto inline-flex min-h-[44px] items-center gap-2 pt-4 text-base font-extrabold text-pkf-navy underline-offset-4 hover:text-pkf-magenta hover:underline";
        return (
          <motion.li
            key={item.name}
            className="flex flex-col bg-white p-6 md:p-7"
            style={{ borderRadius: 6, boxShadow: `inset 0 6px 0 ${meta.colour}, 0 0 0 2px #e3eef5` }}
            initial={reduce ? false : { opacity: 0, y: 34 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -8% 0px" }}
            transition={{ duration: 0.7, ease: EASE, delay: i * 0.1 }}
          >
            <span className="mt-2 flex h-20 items-center">
              <img
                src={meta.logo}
                alt={item.name}
                width={meta.w}
                height={meta.h}
                loading="lazy"
                decoding="async"
                className="max-h-full w-auto max-w-[200px] object-contain"
              />
            </span>
            <p className="mt-5 text-base font-extrabold leading-snug text-pkf-magenta">{item.role}</p>
            <p className="mt-2 text-base font-medium leading-[1.65] text-pkf-navy">{item.body}</p>
            {meta.external ? (
              <a href={meta.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {item.link}
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            ) : (
              <Link to={meta.href} className={linkClass}>
                {item.link}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}

/** The /partners section: heading, the three cards, and a jump to the full directory. */
export default function StrategicPartners() {
  const p = useInvolveCopy().partners;
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="strategic-heading" className="bg-white py-16 text-pkf-navy md:py-24">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <motion.div
            className="lg:col-span-7"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <p className="text-base font-extrabold text-pkf-magenta">{p.strategicEyebrow}</p>
            <h2 id="strategic-heading" className="display-lg mt-3">
              <span className="hl-light block text-[0.6em] leading-[1.15]">{p.strategic1}</span>
              <span className="hl-heavy block">{p.strategic2}</span>
            </h2>
          </motion.div>
          <p className="text-base font-medium leading-[1.7] lg:col-span-5 lg:pb-2 md:text-[1.06rem]">{p.strategicBody}</p>
        </div>
        <StrategicCards className="mt-10 md:mt-12" />
        <a href="#directory" className="link-draw mt-8 inline-flex min-h-[44px] items-center gap-2 text-base">
          {p.strategicMore}
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
