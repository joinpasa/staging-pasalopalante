import { useMemo, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import KindnessGlobe from "@/components/brand/KindnessGlobe";
import { normalizeCountry } from "@/lib/countryNames";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { usePledgeTotal } from "@/components/home/data";
import { useStoryCopy } from "../copy";
import { FIELD, RollingNumber, StripLabel } from "../ui";

/*
 * /map, Dec 2026: a white header, then the page's one colour moment, a full magenta field with the live 3D globe sitting
 * across the seam and bleeding off the left edge (the homepage puts it on gold, bleeding right), and beside it the live
 * pledge count and every country that has joined in. Only real rows from kindness_map_counts; nothing simulated.
 */

export type MapRow = { country: string; acts: number; commitments: number };

const ORIGIN = "puerto rico";

/** Countries merged by their normalised name, busiest first, Puerto Rico pulled to the front as the origin. */
export function useCountryList(rows: MapRow[]) {
  return useMemo(() => {
    const merged = new Map<string, { name: string; total: number; best: number }>();
    for (const r of rows) {
      const key = normalizeCountry(r.country);
      const n = Number(r.acts) + Number(r.commitments);
      const prev = merged.get(key);
      if (!prev) merged.set(key, { name: r.country.trim(), total: n, best: n });
      else {
        prev.total += n;
        // keep the spelling that carries the most activity
        if (n > prev.best) Object.assign(prev, { name: r.country.trim(), best: n });
      }
    }
    const all = [...merged.entries()].map(([key, v]) => ({ key, name: v.name, total: v.total }));
    all.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    const origin = all.find((c) => c.key === ORIGIN);
    const rest = all.filter((c) => c.key !== ORIGIN);
    return { origin, rest, count: all.length };
  }, [rows]);
}

/* ------------------------------------------------------------------ header */

export function MapHero() {
  const s = useStoryCopy();
  const m = s.map;
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section className="relative bg-white pt-[112px] md:pt-[148px]">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-7 px-5 md:px-10 lg:grid-cols-12 lg:items-end lg:gap-10 lg:px-14">
        <div className="lg:col-span-7">
          <motion.div {...fade(0)}>
            <StripLabel>{m.label}</StripLabel>
          </motion.div>
          <h1 className="mt-6 leading-[1.02] tracking-[-0.03em] text-pkf-navy" style={{ fontSize: "clamp(2.5rem, 1rem + 4.3vw, 5.4rem)" }}>
            <motion.span className="hl-light block text-[0.62em] leading-[1.15]" {...fade(0.05)}>
              {m.h1a}
            </motion.span>
            <motion.span className="hl-heavy block" {...fade(0.15)}>
              {m.h1b}{" "}
              <motion.span
                className="tag-bar tag-bar--magenta inline-block whitespace-nowrap"
                initial={reduce ? false : { rotate: -9, scale: 0.6, opacity: 0 }}
                animate={{ rotate: -2, scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.45 }}
              >
                {m.h1c}
              </motion.span>
            </motion.span>
          </h1>
        </div>
        <motion.div className="lg:col-span-5 lg:pb-2" {...fade(0.3)}>
          <p className="max-w-[44ch] text-[1.08rem] font-medium leading-[1.65] text-pkf-navy md:text-lg">{m.lede}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Magnetic>
              <Link to="/#get-involved-inline" className="btn-pkf text-base">
                {s.common.pledge}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <a href="#explore" className="link-draw relative inline-flex items-center gap-2 text-base before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-['']">
              {m.find}
              <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ the globe field */

export function GlobeField({ rows, loading }: { rows: MapRow[]; loading: boolean }) {
  const s = useStoryCopy();
  const m = s.map;
  const { lang } = useLanguage();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const { data: pledged } = usePledgeTotal();
  const { origin, rest, count } = useCountryList(rows);
  const reduce = useReducedMotion();
  const top = rest.slice(0, 12);
  const more = rest.slice(12);
  // phones: the long tail of smaller countries waits behind a button, so the list doesn't run for screens
  const [showAll, setShowAll] = useState(false);

  return (
    <section
      id="globe"
      aria-label={m.listTitle}
      className="relative mt-[50vw] overflow-x-clip text-white sm:mt-[40vw] lg:mt-[230px]"
      style={{ background: FIELD.magenta }}
    >
      <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 px-5 md:px-10 lg:grid-cols-12 lg:px-14">
        {/* the globe sits across the seam between the white header and the field and runs off the left edge; on wide
            screens it stays in view (sticky) while the list of countries goes by beside it */}
        <div className="relative lg:col-span-6 lg:-mt-[210px]">
          <div className="relative mx-[-24vw] -mt-[52vw] aspect-square sm:mx-[-12vw] sm:-mt-[44vw] lg:sticky lg:top-[64px] lg:mx-0 lg:ms-[-13vw] lg:mt-0 lg:w-[min(60vw,calc(100svh-40px),900px)]">
            {!loading && (
              <KindnessGlobe
                countries={rows}
                label={m.globeLabel}
                maxArcs={18}
                faceLongitude={-38}
                className="absolute inset-0"
                fallback={<div className="absolute inset-[12.5%] rounded-full" style={{ background: FIELD.sky }} aria-hidden="true" />}
              />
            )}
            {loading && <div className="absolute inset-[12.5%] animate-pulse rounded-full" style={{ background: FIELD.sky }} aria-hidden="true" />}
          </div>
        </div>

        <div className="relative pb-20 pt-2 lg:col-span-6 lg:pb-28 lg:pt-24 xl:col-span-5 xl:col-start-8">
          <div>
            {/* the live count first: the acts of kindness pledged so far, rolling into place */}
            <p className="giant leading-none tracking-[-0.04em]" style={{ fontSize: "clamp(3rem, 1rem + 5.4vw, 6.4rem)" }}>
              <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" />
            </p>
            <p className="mt-3 text-xl font-extrabold leading-tight md:text-2xl">{s.common.pledgedLabel}</p>
            <p className="mt-1 text-sm font-semibold">{s.common.pledgedSource}</p>

            <div className="mt-10 flex items-end gap-4 border-t-2 border-white/40 pt-8">
              <p className="giant leading-none tracking-[-0.04em]" style={{ fontSize: "clamp(2.6rem, 1.4rem + 2.6vw, 4rem)" }}>
                <RollingNumber value={loading ? null : count} locale={locale} placeholder="00" />
              </p>
              <p className="max-w-[22ch] pb-1 text-lg font-extrabold leading-tight">{m.countriesLabel}</p>
            </div>

            <h2 className="mt-9 text-lg font-extrabold">{m.listTitle}</h2>
            <motion.ul
              className="mt-4 leading-[1.9]"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {origin && (
                <li className="mb-3 block">
                  <span className="tag-bar tag-bar--gold inline-block -rotate-1 text-lg font-extrabold">
                    {origin.name} <span className="font-semibold">· {m.origin}</span>
                  </span>
                </li>
              )}
              {top.map((c) => (
                <li key={c.key} className="inline text-xl font-extrabold md:text-[1.4rem]">
                  {c.name}
                  <Dot />
                </li>
              ))}
              {more.map((c, i) => (
                <li key={c.key} className={`text-[0.95rem] font-bold ${showAll ? "inline" : "hidden md:inline"}`}>
                  {c.name}
                  {i < more.length - 1 && <Dot small />}
                </li>
              ))}
            </motion.ul>
            {more.length > 0 && !showAll && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-[4px] bg-white px-4 text-[0.95rem] font-extrabold text-pkf-navy md:hidden"
              >
                {m.showAll.replace("{n}", String(more.length))}
              </button>
            )}
            <p className="mt-8 max-w-[52ch] text-sm font-semibold leading-relaxed">{m.globeNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Dot({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mx-2.5 inline-block align-middle ${small ? "h-1.5 w-1.5" : "h-2 w-2"}`}
      style={{ background: FIELD.gold, borderRadius: 1 }}
    />
  );
}

/* ------------------------------------------------------------------ close */

export function MissingCountry() {
  const s = useStoryCopy();
  const m = s.map;
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="relative mt-16 grid grid-cols-1 items-center gap-6 p-7 md:mt-20 md:p-10 lg:grid-cols-12"
      style={{ background: FIELD.gold, borderRadius: 6 }}
      initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
      whileInView={{ clipPath: "inset(0 0 0% 0)" }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 1, ease: [0.77, 0, 0.18, 1] }}
    >
      <h2 className="text-[2rem] leading-[1.05] text-pkf-navy md:text-[2.6rem] lg:col-span-5">
        <span className="hl-light block">{m.missingTitle1}</span>
        <span className="hl-heavy block">{m.missingTitle2}</span>
      </h2>
      <p className="max-w-[46ch] text-lg font-semibold leading-snug text-pkf-navy lg:col-span-4">{m.missingBody}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:col-span-3 lg:flex-col lg:items-end">
        <Magnetic>
          <Link to="/#get-involved-inline" className="btn-pkf text-base">
            {s.common.pledge}
            <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
          </Link>
        </Magnetic>
        <Link to="/join" className="link-draw relative text-base before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-['']">
          {s.common.join}
        </Link>
      </div>
    </motion.div>
  );
}
