import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useAmbassadors } from "@/hooks/useAmbassadors";
import { EASE } from "@/lib/motion";
import { FadeUp } from "@/components/home/motion";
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
 * The countries our ambassadors lead from (read live from the ambassador directory), every one set as a tag bar, the
 * countries with the most ambassadors first. No headcount (11 Dec 2026).
 */
export default function AmbassadorCountries() {
  const c = useInvolveCopy().audiences.ambassadors;
  const reduce = useReducedMotion();
  const { data } = useAmbassadors();

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of data ?? []) {
      const name = countryName(a.country ?? "");
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n);
  }, [data]);

  if (!countries.length) return null;

  return (
    <section className="overflow-hidden bg-white py-20 md:py-28">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 md:px-10 lg:grid-cols-12 lg:px-14">
        <FadeUp className="lg:col-span-4">
          <h2 className="display-lg text-pkf-navy" style={{ fontSize: "clamp(2rem, 1rem + 2vw, 2.9rem)" }}>
            <span className="hl-light block">{c.proof}</span>
            <span className="hl-heavy block">{c.proof2}</span>
          </h2>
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
