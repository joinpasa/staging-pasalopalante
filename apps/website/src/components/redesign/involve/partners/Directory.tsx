import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink, Facebook, Search, Star } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { Skeleton } from "@shared/components/ui/skeleton";
import type { PartnerEntry } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";
import { FadeUp, RiseHeadline } from "@/components/home/motion";
import { useNavTucked } from "@/components/redesign/story/ui";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { useInvolveCopy } from "../copy";
import { hasLogo, website } from "../audience/Proof";
import { GROUP_STYLE, groupPartners, type PartnerGroupKey } from "../partnerGroups";
import ManyMore, { manyMoreLink } from "./ManyMore";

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

type Tab = "all" | PartnerGroupKey;

/** How many partners a group shows before "and many more": the sample fills whole rows at every width. */
const SAMPLE = 9;
// 5 on phones (one per row), 8 at three columns, 7 at four, 9 at five; the "and many more" card always ends the row
function sampleClass(i: number) {
  if (i < 5) return "";
  if (i < 7) return "hidden sm:block";
  if (i === 7) return "hidden sm:block lg:hidden xl:block";
  return "hidden xl:block";
}

const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5";

/** "See the full list" only at the widths where the sample above hides someone. */
function seeAllClass(n: number) {
  return [n > 5 ? "inline-flex" : "hidden", n > 8 ? "sm:inline-flex" : "sm:hidden", n > 7 ? "lg:inline-flex" : "lg:hidden", n > 9 ? "xl:inline-flex" : "xl:hidden"].join(" ");
}

/**
 * One partner group: its name on a tag bar in the group's colour, one line about who is in it, the major partners
 * first, then a sample of the rest, and always "and many more" at the end, with the full list and a way to join.
 */
function GroupBlock({
  k,
  partners,
  sample,
  first,
  onSeeAll,
}: {
  k: PartnerGroupKey;
  partners: PartnerEntry[];
  sample: boolean;
  first: boolean;
  onSeeAll: () => void;
}) {
  const c = useInvolveCopy().partners;
  const g = c.groups[k];
  const style = GROUP_STYLE[k];
  const shown = sample ? partners.slice(0, SAMPLE) : partners;
  const more = partners.slice(SAMPLE).filter(hasLogo);
  const canSeeAll = sample && partners.length > 5;
  const seeAll = seeAllClass(partners.length);

  return (
    <div className={first ? "" : "mt-16 md:mt-24"} aria-labelledby={`group-${k}`}>
      <div className="mb-7 flex flex-col gap-3 border-t-[3px] border-pkf-navy pt-7 md:flex-row md:items-end md:justify-between md:gap-8">
        <div>
          <h3 id={`group-${k}`} className="font-850 leading-[1.05] tracking-[-0.03em]" style={{ fontSize: "clamp(1.7rem, 1.1rem + 1.6vw, 2.6rem)" }}>
            <span className="tag-bar rotate-[-1.2deg]" style={{ background: style.color, color: style.ink === "white" ? "#fff" : "#0e234b" }}>
              {g.label}
            </span>
          </h3>
          <p className="mt-3 text-lg font-semibold leading-snug">{g.blurb}</p>
        </div>
        {canSeeAll && (
          <button type="button" onClick={onSeeAll} className={`link-draw ${seeAll} min-h-[44px] shrink-0 items-center gap-1.5 self-start text-[0.98rem] md:self-auto`}>
            {c.seeFullList}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <ul className={GRID}>
        {shown.map((p, i) => (
          <li key={p.id} className={sample ? sampleClass(i) : ""}>
            <PartnerTile partner={p} index={i} />
          </li>
        ))}
        <li>
          <ManyMore
            variant="tile"
            color={style.color}
            ink={style.ink}
            logos={more}
            title={sample ? c.manyMore : c.manyMoreToCome}
            body={c.manyMoreBody}
          >
            {canSeeAll && (
              <button type="button" onClick={onSeeAll} className={`${manyMoreLink(style.ink)} ${seeAll}`}>
                {c.seeFullList}
              </button>
            )}
            <Link to={style.join} className={manyMoreLink(style.ink)}>
              {c.joinThem}
              <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </ManyMore>
        </li>
      </ul>
    </div>
  );
}

/**
 * The partner directory, grouped by type (Chin, 8 Dec 2026): Education, nonprofits and faith communities, companies,
 * media and municipalities. Each group leads with its major partners (partnerGroups.ts), shows a sample and ends with
 * "and many more"; "See the full list" or a group button opens the whole group. Search still looks through everyone.
 * A featured row shows when the sheet marks partners as featured. The search bar and group buttons stick to the top.
 */
export default function Directory({ entries, isLoading }: { entries: PartnerEntry[] | undefined; isLoading: boolean }) {
  const { t } = useLanguage();
  const tp = t.partnersPage;
  const c = useInvolveCopy().partners;
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const listRef = useRef<HTMLDivElement>(null);
  // the search bar sits under the site navigation, and slides up to the top while the navigation is tucked away
  const navTucked = useNavTucked();

  const groups = useMemo(() => groupPartners(entries ?? []), [entries]);
  // everyone once, in group order (a partner who leads two groups is listed once), for search
  const everyone = useMemo(() => {
    const seen = new Set<string>();
    return groups.flatMap((g) => g.partners).filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  }, [groups]);
  const totalPartners = everyone.length;
  // Sheet order (sort_order, then name); featured partners still also appear in their group.
  const featuredPartners = useMemo(() => (entries ?? []).filter((p) => p.featured), [entries]);

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () => (q ? everyone.filter((p) => p.name.toLowerCase().includes(q) || (p.website ?? "").toLowerCase().includes(q)) : []),
    [everyone, q],
  );

  const pick = (next: Tab) => {
    setTab(next);
    setQuery("");
    // bring the top of the list back into view when the group starts above the screen
    requestAnimationFrame(() => {
      const top = listRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) smoothScrollTo("directory-list");
    });
  };

  const tabs: { key: Tab; label: string; color: string; ink: "navy" | "white" }[] = [
    { key: "all", label: c.tabAll, color: "#0e234b", ink: "white" },
    ...groups.map((g) => ({ key: g.key as Tab, label: c.groups[g.key].tab, ...GROUP_STYLE[g.key] })),
  ];
  const visible = tab === "all" ? groups : groups.filter((g) => g.key === tab);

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

      {/* sticky bar: search everyone, or pick a group */}
      <div
        className="sticky top-0 z-20 border-y border-pkf-hair bg-white transition-[top] duration-[450ms] ease-out"
        style={{ top: navTucked ? "var(--install-ribbon-h, 0px)" : "calc(var(--install-ribbon-h, 0px) + 72px)" }}
      >
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-3 md:px-10 md:py-4 lg:flex-row lg:items-center lg:gap-6 lg:px-14">
          <div className="relative w-full lg:max-w-[360px] lg:shrink-0">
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
              className="h-12 w-full rounded-[4px] border-2 border-pkf-navy bg-white pe-4 ps-12 text-lg font-semibold text-pkf-navy outline-none placeholder:text-pkf-navy/60 focus:border-pkf-sky focus:ring-4 focus:ring-pkf-sky/25 md:h-14"
            />
          </div>
          {q ? (
            <span className="text-base font-bold" aria-live="polite">
              {tp.showing.replace("{shown}", String(results.length)).replace("{total}", String(totalPartners))}
            </span>
          ) : (
            <div
              role="group"
              aria-label={c.tabsLabel}
              className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:-mx-10 md:px-10 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {tabs.map((b) => {
                const on = tab === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(b.key)}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-[4px] border-2 px-3.5 text-[0.95rem] font-bold transition-[border-color,transform] duration-200 ${
                      on ? "" : "border-pkf-navy/15 bg-white text-pkf-navy hover:-translate-y-0.5 hover:border-pkf-navy"
                    }`}
                    style={on ? { background: b.color, borderColor: b.color, color: b.ink === "white" ? "#fff" : "#0e234b" } : undefined}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div id="directory-list" ref={listRef} className="mx-auto max-w-[1440px] scroll-mt-28 px-5 pb-24 pt-10 md:px-10 md:pt-14 lg:px-14">
        {isLoading ? (
          <div className={GRID}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
              <Skeleton key={i} className="h-56 rounded-[4px]" />
            ))}
          </div>
        ) : q ? (
          results.length > 0 ? (
            <ul className={GRID}>
              {results.map((p, i) => (
                <li key={p.id}>
                  <PartnerTile partner={p} index={i} />
                </li>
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
          )
        ) : (
          visible.map((g, i) => (
            <GroupBlock key={g.key} k={g.key} partners={g.partners} sample={tab === "all"} first={i === 0} onSeeAll={() => pick(g.key)} />
          ))
        )}
      </div>
    </section>
  );
}
