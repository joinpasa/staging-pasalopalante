import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useUI } from "@shared/contexts/UIContext";
import { EASE } from "@/lib/motion";
import { useStoryCopy } from "../copy";
import { FIELD } from "../ui";

/*
 * Who runs the movement, set as an ID card on a coral field: the legal facts (kept from the old page, in every
 * language through the existing translation keys), the contact line, and the other ways in.
 */
export default function AboutFacts() {
  const { t } = useLanguage();
  const { openShareModal } = useUI();
  const s = useStoryCopy();
  const tx = t.aboutPage;
  const reduce = useReducedMotion();

  const rows: Array<[string, React.ReactNode]> = [
    [tx.legalOrgLabel, "Te Amo PR"],
    [tx.statusLabel, tx.statusValue],
    ["EIN:", "66-0975633"],
    [tx.addressLabel, "550 Av. de la Constitución #905, San Juan, PR"],
    [
      tx.websiteLabel,
      <a key="w" href="https://teamopr.org" target="_blank" rel="noopener noreferrer" className="link-draw">
        teamopr.org
      </a>,
    ],
  ];

  const links: Array<{ label: string; to?: string; onClick?: () => void }> = [
    { label: tx.commitOrRegisterAs, to: "/commit" },
    { label: tx.shareAnActOf, onClick: () => openShareModal() },
    { label: tx.visitTheWallOf, to: "/wall" },
    { label: tx.donateToSupportThe, to: "/donate" },
    { label: tx.contactUs, to: "/contact" },
  ];

  return (
    <section className="relative overflow-hidden border-t-2 border-pkf-navy/10 bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="lg:col-span-5">
          <motion.h2
            className="display-lg text-pkf-navy"
            initial={reduce ? false : { opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <span className="hl-light block text-[0.6em] leading-[1.15]">{s.about.whoTitle1}</span>
            <span className="hl-heavy block">{s.about.whoTitle2}</span>
          </motion.h2>
          <p className="mt-6 max-w-[32rem] text-[1.05rem] font-medium leading-[1.7] text-pkf-navy">{tx.whoWeAreBody}</p>
          <p className="mt-4 max-w-[32rem] text-[1.05rem] font-medium leading-[1.7] text-pkf-navy">{s.about.whoRelation}</p>

          <h3 className="mt-10 text-lg font-extrabold text-pkf-navy">{s.about.moreLinks}</h3>
          <ul className="mt-3 flex flex-col">
            {links.map((l) => {
              const cls =
                "group flex w-full items-center justify-between gap-4 border-b-2 border-pkf-navy/15 py-3.5 text-start text-[1.05rem] font-bold text-pkf-navy transition-colors hover:border-pkf-magenta hover:text-pkf-magenta";
              const inner = (
                <>
                  {l.label}
                  <ArrowUpRight size={20} className="shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </>
              );
              return (
                <li key={l.label}>
                  {l.to ? (
                    <Link to={l.to} className={cls}>
                      {inner}
                    </Link>
                  ) : (
                    <button type="button" onClick={l.onClick} className={cls}>
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <motion.div
          className="relative lg:col-span-6 lg:col-start-7"
          initial={reduce ? false : { opacity: 0, y: 60, rotate: 4 }}
          whileInView={{ opacity: 1, y: 0, rotate: -1.5 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ type: "spring", stiffness: 90, damping: 16 }}
        >
          {/* a coral block behind the card carries the section's colour */}
          <span aria-hidden="true" className="absolute -bottom-6 -right-4 left-10 top-10 md:-right-8" style={{ background: FIELD.coral, borderRadius: 6, transform: "rotate(2.5deg)" }} />
          <div className="relative overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_40px_70px_-36px_rgba(14,35,75,0.75)]">
            <div className="brand-strip h-2" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="flex items-center justify-between gap-4 px-7 pb-2 pt-7">
              <p className="text-2xl font-extrabold text-pkf-navy">{tx.whoWeAre}</p>
              <span className="url-pill text-sm">501(c)(3)</span>
            </div>
            <dl className="px-7 pb-4">
              {rows.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5 border-b border-pkf-hair py-3.5 last:border-b-0 sm:flex-row sm:gap-5">
                  <dt className="w-40 shrink-0 text-sm font-bold text-pkf-orange">{k.replace(/:$/, "")}</dt>
                  <dd className="text-[1rem] font-semibold text-pkf-navy">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col bg-pkf-sky-wash px-7 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7">
              <a href="mailto:info@passkindnessforward.com" className="inline-flex min-h-[44px] items-center gap-2 font-bold text-pkf-navy hover:text-pkf-magenta">
                <Mail size={18} aria-hidden="true" /> info@passkindnessforward.com
              </a>
              <a href="tel:+17877050778" className="inline-flex min-h-[44px] items-center gap-2 font-bold text-pkf-navy hover:text-pkf-magenta">
                <Phone size={18} aria-hidden="true" /> (787) 705-0778
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
