import { Fragment, useMemo, useState } from "react";
import { ExternalLink, Facebook, Search, Star } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { Skeleton } from "@shared/components/ui/skeleton";
import type { PartnerEntry } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { FadeUp, RiseHeadline } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";
import { hasLogo, website } from "../audience/Proof";

const INITIALS_STOPWORDS = new Set(["and", "of", "the", "&", "de", "la", "el"]);

function initials(name: string) {
  const words = name.split(/\s+/).filter((w) => w && !INITIALS_STOPWORDS.has(w.toLowerCase()));
  return words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

// the colour bar under each tile, and the square behind initials, take turns through the brand colours
const COLORS = ["#00a3e0", "#f37023", "#fdb813", "#d81b60", "#39b54a"];

/** The bare domain of a partner's website for display (the link itself keeps the full address). */
function host(href: string) {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  }
}

function PartnerTile({ partner, index, featured = false }: { partner: PartnerEntry; index: number; featured?: boolean }) {
  const { t } = useLanguage();
  const c = useInvolveCopy().partners;
  const reduce = useReducedMotion();
  const color = COLORS[index % COLORS.length];
  const href = website(partner);

  return (
    <motion.article
      className="inv-tile h-full"
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -6% 0px" }}
      transition={{ duration: 0.6, ease: EASE, delay: (index % 5) * 0.05 }}
    >
      {/* phones: a row (logo square on the left, name and links beside it); wider: a card with the logo on top */}
      <div
        className={`relative flex w-[104px] shrink-0 items-center justify-center p-3 sm:w-auto sm:p-5 ${featured ? "sm:h-40 md:h-56" : "sm:h-28 md:h-40"} ${
          partner.dark ? "bg-pkf-sky" : "bg-white"
        }`}
      >
        {hasLogo(partner) ? (
          <img
            src={partner.logoUrl!}
            alt={partner.name}
            loading="lazy"
            decoding="async"
            className={`max-h-20 w-auto max-w-full object-contain sm:max-w-[86%] ${featured ? "sm:max-h-28 md:max-h-36" : "md:max-h-28"}`}
          />
        ) : (
          <span
            className="flex h-16 w-16 items-center justify-center rounded-[6px] text-xl font-850 text-pkf-navy sm:h-20 sm:w-20 sm:text-2xl"
            style={{ background: color }}
            aria-hidden="true"
          >
            {initials(partner.name)}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 border-s border-pkf-hair px-4 pb-2 pt-4 sm:border-s-0 sm:border-t">
        {(partner.founding || featured) && (
          <div className="mb-1 flex flex-wrap items-start gap-1.5">
            {partner.founding && <span className="tag-bar tag-bar--gold text-sm font-extrabold">{t.partnersPage.foundingBadge}</span>}
            {featured && (
              <span className="tag-bar tag-bar--magenta inline-flex items-center gap-1 text-sm font-extrabold">
                <Star size={12} className="fill-current" aria-hidden="true" />
                {c.featured}
              </span>
            )}
          </div>
        )}
        <h3 className={`font-850 leading-snug text-pkf-navy ${featured ? "text-lg" : "text-[1.02rem]"}`}>{partner.name}</h3>
        {partner.role && <p className="text-sm font-semibold leading-snug text-pkf-navy/80">{partner.role}</p>}
        {(href || partner.facebook) && (
          <div className="mt-auto flex flex-wrap gap-x-5 sm:flex-col">
            {href && (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${partner.name} website (opens in a new tab)`}
                className="inline-flex min-h-[44px] min-w-0 items-center gap-1.5 text-sm font-bold text-pkf-navy underline decoration-pkf-sky decoration-2 underline-offset-4 [overflow-wrap:anywhere] hover:decoration-pkf-navy"
              >
                <span className="min-w-0">{host(href)}</span>
                <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
              </a>
            )}
            {partner.facebook && (
              <a
                href={partner.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${partner.name} on Facebook (opens in a new tab)`}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-pkf-navy underline decoration-pkf-sky decoration-2 underline-offset-4 hover:decoration-pkf-navy"
              >
                <Facebook size={13} className="shrink-0" aria-hidden="true" />
                Facebook
              </a>
            )}
          </div>
        )}
      </div>
      <span className="inv-tile__bar" style={{ background: color }} aria-hidden="true" />
    </motion.article>
  );
}

/**
 * The partner directory, with the same rules as before the redesign: organizations A to Z, then the municipalities
 * A to Z; a featured row only when the sheet marks partners as featured; search by name or website; a loading
 * skeleton; and a friendly empty state with "show all". The search bar sticks to the top while browsing.
 */
export default function Directory({ entries, isLoading }: { entries: PartnerEntry[] | undefined; isLoading: boolean }) {
  const { lang, t } = useLanguage();
  const tp = t.partnersPage;
  const c = useInvolveCopy().partners;
  const locale = lang;
  const [query, setQuery] = useState("");

  // Organizations first A–Z, then the municipalities A–Z, so the long list of towns doesn't bury them.
  const partners = useMemo(() => {
    const all = entries ?? [];
    const byName = (a: PartnerEntry, b: PartnerEntry) => a.name.localeCompare(b.name, locale);
    const orgs = all.filter((p) => p.category !== "Government").sort(byName);
    const towns = all.filter((p) => p.category === "Government").sort(byName);
    return [...orgs, ...towns];
  }, [entries, locale]);
  const totalPartners = partners.length;
  // Sheet order (sort_order, then name); featured partners still also appear in the full directory.
  const featuredPartners = useMemo(() => (entries ?? []).filter((p) => p.featured), [entries]);

  const q = query.trim().toLowerCase();
  const matchesQuery = (p: PartnerEntry) => !q || p.name.toLowerCase().includes(q) || (p.website ?? "").includes(q);

  const items = useMemo(
    () => partners.filter(matchesQuery),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [partners, q],
  );
  const shown = items.length;
  const firstTown = items.findIndex((p) => p.category === "Government");

  return (
    <section id="directory" aria-labelledby="directory-heading" className="bg-white text-pkf-navy">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 pb-10 pt-20 md:px-10 md:pt-28 lg:grid-cols-12 lg:items-end lg:px-14">
        <div className="lg:col-span-7">
          <FadeUp>
            <p className="inv-kicker">{c.directoryEyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h2"
            className="display-lg mt-5"
            lines={[
              { className: "hl-light", segs: [{ text: c.directory1 }] },
              { className: "hl-heavy", segs: [{ text: c.directory2 }] },
            ]}
          />
          <span id="directory-heading" className="sr-only">
            {c.directory1} {c.directory2}
          </span>
        </div>
        <FadeUp delay={0.1} className="lg:col-span-5">
          <p className="border-s-[5px] border-pkf-gold ps-5 text-lg font-semibold leading-relaxed">{tp.updatingNotice}</p>
        </FadeUp>
      </div>

      {featuredPartners.length > 0 && (
        <div className="mx-auto max-w-[1440px] px-5 pb-12 md:px-10 lg:px-14" aria-labelledby="featured-partners">
          <h3 id="featured-partners" className="mb-5 text-2xl font-850">
            {tp.featuredHeading}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 md:gap-5">
            {featuredPartners.map((p, i) => (
              <PartnerTile key={p.id} partner={p} index={i} featured />
            ))}
          </div>
        </div>
      )}

      {/* sticky search bar */}
      <div className="sticky top-0 z-20 border-y border-pkf-hair bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 md:px-10 lg:px-14">
          <div className="relative min-w-[220px] flex-[999_1_320px] md:max-w-[560px]">
            <Search size={20} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-pkf-navy" aria-hidden="true" />
            <label htmlFor="partner-search" className="sr-only">
              {tp.searchPartners}
            </label>
            <input
              id="partner-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tp.searchPartners}
              className="h-14 w-full rounded-[4px] border-2 border-pkf-navy bg-white pe-4 ps-12 text-lg font-semibold text-pkf-navy outline-none placeholder:text-pkf-navy/60 focus:border-pkf-sky focus:ring-4 focus:ring-pkf-sky/25"
            />
          </div>
          <span className="text-base font-bold" aria-live="polite">
            {tp.showing.replace("{shown}", String(shown)).replace("{total}", String(totalPartners))}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 pb-24 pt-10 md:px-10 lg:px-14">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <Skeleton key={i} className="h-56 rounded-[4px]" />
            ))}
          </div>
        ) : shown > 0 ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((p, i) => (
              <Fragment key={p.id}>
                {i === 0 && firstTown !== 0 && !q && (
                  <li className="col-span-full -mb-1">
                    <h3 className="text-2xl font-850">{c.orgsHeading}</h3>
                  </li>
                )}
                {i === firstTown && !q && (
                  <li className="col-span-full -mb-1 mt-10 border-t-[3px] border-pkf-navy pt-6">
                    <h3 className="text-2xl font-850">{c.townsHeading}</h3>
                  </li>
                )}
                <li>
                  <PartnerTile partner={p} index={i} />
                </li>
              </Fragment>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-[6px] bg-white px-6 py-14 shadow-[0_0_0_1px_#dcecf5] md:px-12">
            <h3 className="text-3xl font-850">{tp.noMatchHeading}</h3>
            <p className="text-lg font-semibold">{tp.noMatchBody}</p>
            <button type="button" onClick={() => setQuery("")} className="inv-btn-navy mt-3">
              {tp.showAll}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
