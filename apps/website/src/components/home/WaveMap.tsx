import { useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useInView } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import KindnessGlobe from "@/components/brand/KindnessGlobe";
import RollingNumber from "@/components/brand/RollingNumber";
import { normalizeCountry } from "@/lib/countryNames";
import { useHomeCopy } from "./copy";
import { useCountryCounts } from "./data";
import { FadeUp, Magnetic, RiseHeadline } from "./motion";

/**
 * "The wave is spreading" (#wave): a full gold field with the live 3D globe bleeding off the right edge. Every
 * country with pledges or shared acts (the same live read as /map) is gold on the globe, Puerto Rico is magenta,
 * and ribbons arc out from it. The globe (three.js) only loads when the section comes near.
 */
export default function WaveMap() {
  const { lang } = useLanguage();
  const c = useHomeCopy().map;
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "600px 0px" });
  const { data: rows } = useCountryCounts(near);
  const locale = lang === "es" ? "es-PR" : "en-US";
  const count = useMemo(() => (rows ? new Set(rows.map((r) => normalizeCountry(r.country))).size : undefined), [rows]);

  return (
    <section ref={ref} id="wave" className="relative overflow-hidden bg-pkf-gold text-pkf-navy">
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 px-5 pt-20 md:px-10 lg:min-h-[min(100svh,980px)] lg:grid-cols-12 lg:items-center lg:px-14 lg:py-24">
        <div className="relative z-[2] lg:col-span-5">
          <FadeUp>
            <p className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
          </FadeUp>
          <RiseHeadline
            className="display-xl mt-6"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <FadeUp delay={0.1}>
            <p className="mt-6 max-w-[38ch] text-lg font-semibold leading-snug md:text-xl">{c.body}</p>
          </FadeUp>
          <div className="mt-8 flex items-end gap-4">
            <RollingNumber value={count} locale={locale} placeholder="00" className="giant text-[clamp(4.5rem,2rem+7vw,9rem)]" />
            <p className="max-w-[12ch] pb-3 text-lg font-extrabold leading-tight md:text-xl">{c.countries}</p>
          </div>
          <FadeUp className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" delay={0.15}>
            <Magnetic>
              <Link to="/get-involved/ambassadors" className="btn-pkf btn-pkf--xl">
                {c.cta}
                <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <Link to="/map" className="inline-flex min-h-[44px] items-center gap-2 text-lg font-extrabold underline decoration-2 underline-offset-[6px] hover:decoration-pkf-magenta">
              {c.mapLink}
            </Link>
          </FadeUp>
        </div>

        {/* the globe: bleeds off the right edge on desktop, off both sides on phones */}
        <div className="relative z-[1] mx-[-25vw] mt-2 aspect-square md:mx-[-8vw] lg:absolute lg:end-[-16vw] lg:top-1/2 lg:mx-0 lg:mt-0 lg:w-[min(74vw,124svh,1180px)] lg:-translate-y-1/2">
          {near && rows && (
            <KindnessGlobe
              countries={rows}
              label={c.mapAlt}
              className="absolute inset-0"
              fallback={<div className="absolute inset-[18%] rounded-full bg-pkf-sky" aria-hidden="true" />}
            />
          )}
        </div>
      </div>
    </section>
  );
}
