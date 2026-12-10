import { useMemo, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { usePartnerDirectory } from "@/hooks/usePartnerDirectory";
import { useAmbassadors } from "@/hooks/useAmbassadors";
import { normalizeCountry } from "@/lib/countryNames";
import RollingNumber from "@/components/brand/RollingNumber";
import { useHomeCopy } from "./copy";
import { seasonDaysLeft, seasonProgress, useCountryCounts, usePledgeTotal } from "./data";
import { RiseHeadline, useScrubEach } from "./motion";
import "./home-golive.css";
import { ThreadPiece } from "./thread";

/*
 * Live numbers (Chin, 8 Dec 2026: "a section where we have updated metrics, a dashboard", like the Heartfulness
 * flyer but in our own look). Every figure is read live from what the site already has, so nothing here can go
 * stale: pledges (pledge_totals), countries taking part (kindness_map_counts, the same read as the globe and /map),
 * partners (the partner directory), Kindness Ambassadors (the published ambassadors) and the days left in the
 * Global Kindness Season (worked out from today's date in Puerto Rico). Pledged numbers are called pledges.
 * Shared acts ("acts logged") are deliberately not shown: the team asked for that figure to be dropped.
 *
 * Compact tiles in solid brand colours on the white page; the tiles wipe up with the scroll and the digits roll. The pledge
 * total is read again every minute while the section is on screen.
 */
export default function LiveNumbers() {
  const { lang } = useLanguage();
  const c = useHomeCopy().live;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "500px 0px" });
  const onScreen = useInView(ref, { margin: "0px 0px" });
  const reduce = useReducedMotion();

  const pledges = usePledgeTotal(onScreen);
  const { data: rows } = useCountryCounts(near, onScreen);
  const { data: partners } = usePartnerDirectory();
  const { data: ambassadors } = useAmbassadors();
  const countries = useMemo(() => (rows ? new Set(rows.map((r) => normalizeCountry(r.country))).size : undefined), [rows]);
  const days = seasonDaysLeft();
  const progress = seasonProgress();
  const asOf = pledges.dataUpdatedAt
    ? new Date(pledges.dataUpdatedAt).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })
    : null;

  // each tile wipes up and settles as it scrolls into view, following the thumb (reduced motion: already in place)
  const listRef = useRef<HTMLUListElement>(null);
  useScrubEach(listRef, "[data-tile]", { clipPath: "inset(100% 0% 0% 0%)", y: 70 }, { clipPath: "inset(0% 0% 0% 0%)", y: 0 }, { start: "top 98%", end: "top 64%" });
  const big = "giant block text-[clamp(2.6rem,1.4rem+3.2vw,4.4rem)] leading-[0.95]";

  return (
    <section ref={ref} id="live-numbers" aria-labelledby="live-title" className="relative isolate scroll-mt-[72px] bg-white pb-20 pt-20 text-pkf-navy md:pb-28 md:pt-28">
      {/* the page's long ribbon (thread.tsx, piece 6) */}
      <ThreadPiece k={6} />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="tag-bar tag-bar--sky tag-tilt-l text-base font-extrabold md:text-lg">
              <span className="live-dot me-2 inline-block h-2.5 w-2.5 rounded-full bg-white align-middle" aria-hidden="true" />
              {c.eyebrow}
            </p>
            <RiseHeadline
              className="display-xl mt-6"
              lines={[
                { className: "hl-light", segs: [{ text: c.line1 }] },
                { className: "hl-heavy", segs: [{ text: c.line2 }] },
              ]}
            />
            <span id="live-title" className="sr-only">
              {c.eyebrow}
            </span>
          </div>
          {asOf && (
            <p className="text-base font-semibold" aria-live="polite">
              {c.asOf} {asOf}
            </p>
          )}
        </div>

        <ul ref={listRef} className="mt-10 grid grid-cols-2 gap-3 md:mt-14 md:gap-4 lg:grid-cols-12">
          {/* pledges: the big tile */}
          <li data-tile className="live-tile col-span-2 flex flex-col justify-between bg-pkf-gold p-6 md:p-8 lg:col-span-6 lg:row-span-2 lg:p-10">
            <div>
              <RollingNumber value={pledges.data} locale={locale} placeholder="00,000,000" className="giant block text-[clamp(3rem,1.2rem+6vw,7.2rem)] leading-[0.92]" />
              <p className="mt-3 text-2xl font-extrabold md:text-3xl">{c.pledges}</p>
              <p className="mt-2 max-w-[36ch] text-base font-semibold leading-snug md:text-lg">{c.pledgesNote}</p>
            </div>
            <p className="mt-8 border-t-[3px] border-pkf-navy pt-4 text-lg font-extrabold md:text-xl">{c.goal}</p>
          </li>

          <Tile i={1} className="bg-pkf-sky" link={{ to: "/map", label: c.mapLink }}>
            <RollingNumber value={countries} locale={locale} placeholder="00" className={big} />
            <p className="mt-2 text-base font-extrabold leading-tight sm:text-lg">{c.countries}</p>
          </Tile>

          <Tile i={2} className="border-[3px] border-pkf-navy bg-white" link={{ to: "/partners", label: c.partnersLink }}>
            <RollingNumber value={partners?.length} locale={locale} placeholder="000" className={big} />
            <p className="mt-2 text-base font-extrabold leading-tight sm:text-lg">{c.partners}</p>
          </Tile>

          <Tile i={3} className="bg-pkf-magenta text-white" link={{ to: "/get-involved/ambassadors", label: c.ambassadorsLink }}>
            <RollingNumber value={ambassadors?.length} locale={locale} placeholder="000" className={big} />
            <p className="mt-2 text-base font-extrabold leading-tight sm:text-lg">{c.ambassadors}</p>
          </Tile>

          <Tile i={4} className="bg-pkf-orange">
            {days > 0 ? (
              <>
                <RollingNumber value={days} locale={locale} placeholder="00" className={big} />
                <p className="mt-2 text-base font-extrabold leading-tight sm:text-lg">{c.daysLeft}</p>
              </>
            ) : (
              <p className="text-xl font-extrabold leading-tight">{c.seasonOver}</p>
            )}
            <div className="mt-4">
              <span className="block h-[8px] w-full bg-white" aria-hidden="true">
                <motion.span
                  className="season-bar block h-full bg-pkf-navy"
                  initial={reduce ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: progress }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}
                  style={reduce ? { transform: `scaleX(${progress})` } : undefined}
                />
              </span>
              <p className="mt-2 text-base font-bold">{c.seasonDates}</p>
            </div>
          </Tile>
        </ul>
      </div>
    </section>
  );
}

function Tile({
  className,
  link,
  children,
}: {
  i: number;
  className: string;
  link?: { to: string; label: string };
  children: ReactNode;
}) {
  return (
    <li data-tile className={`live-tile group col-span-1 flex flex-col justify-between p-5 md:p-6 lg:col-span-3 ${className}`}>
      <div>{children}</div>
      {link && (
        <Link
          to={link.to}
          className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 self-start text-base font-extrabold underline decoration-2 underline-offset-4"
        >
          {link.label}
          <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      )}
    </li>
  );
}
