import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAmbassadors } from "@/hooks/useAmbassadors";
import { EASE } from "@/lib/motion";
import { FadeUp } from "@/components/home/motion";
import RollingNumber from "@/components/brand/RollingNumber";
import { useInvolveCopy } from "../copy";

// The directory's country field is free text; fold the spellings we see into one name each.
const ALIASES: Record<string, string> = {
  usa: "United States",
  isa: "United States",
  "united states": "United States",
  "san diego ca": "United States",
  slovenija: "Slovenia",
  deutschland: "Germany",
  italien: "Italy",
  polska: "Poland",
};

function countryName(raw: string) {
  const first = raw.split("/")[0].trim();
  const alias = ALIASES[first.toLowerCase()];
  if (alias) return alias;
  if (first.includes("�")) return "";
  return first;
}

const BARS = ["tag-bar--sky", "tag-bar--magenta", "tag-bar--orange", "tag-bar--gold"];

/**
 * The live count of published ambassadors and the countries they lead from (from the ambassador directory), with
 * every country set as a tag bar. Countries are listed most ambassadors first.
 */
export default function AmbassadorCount() {
  const { lang } = useLanguage();
  const c = useInvolveCopy().audiences.ambassadors;
  const reduce = useReducedMotion();
  const { data } = useAmbassadors();
  const locale = lang === "es" ? "es-PR" : "en-US";

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of data ?? []) {
      const name = countryName(a.country ?? "");
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n);
  }, [data]);

  if (!data?.length) return null;

  return (
    <section className="overflow-hidden bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 md:px-10 lg:grid-cols-12 lg:px-14">
        <FadeUp className="lg:col-span-4">
          <p className="font-850 leading-[0.9] tracking-[-0.05em] text-pkf-navy" style={{ fontSize: "clamp(5rem, 3rem + 7vw, 10rem)" }}>
            <RollingNumber value={data.length} locale={locale} />
          </p>
          <p className="mt-4 text-2xl font-bold leading-snug text-pkf-navy">
            {c.proof} <span className="font-850">{countries.length}</span> {c.countries}
          </p>
        </FadeUp>
        <ul className="flex flex-wrap content-start gap-x-2 gap-y-3 lg:col-span-8" aria-label={c.countries}>
          {countries.map((name, i) => (
            <motion.li
              key={name}
              className={`tag-bar ${BARS[i % BARS.length]} text-lg font-extrabold md:text-xl`}
              style={{ rotate: [-1.5, 1, 0, 1.6, -0.8][i % 5] }}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: EASE, delay: i * 0.025 }}
            >
              {name}
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
