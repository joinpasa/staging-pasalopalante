import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { normalizeCountry } from "@/lib/countryNames";
import { useHomeCopy } from "./copy";
import { useRecentPledges, type RecentPledge } from "./data";
import "./home-golive.css";

/*
 * The latest pledges, live, along the foot of the globe (Chin and Simone, 8 Dec 2026): first name and country only,
 * individual pledges only (an organisation's pledge has no single country, so it stays off the map). The newest is
 * first. Every few seconds the next one is picked out here and its country lights up on the globe; a pledge that
 * arrives while you watch slides in at the front and lights up straight away. Read every 45 seconds while on screen
 * (see useRecentPledges). Until the database function is live, nothing shows at all.
 */

const SHOW = 8;
const CYCLE_MS = 5200;

/* ---------------------------------------------------------------- country names in the visitor's language */

const keyOf = (s: string) =>
  normalizeCountry(
    s
      .replace(/[’`]/g, "'")
      .replace(/\s*\(.*?\)\s*/g, " ")
      .replace(/\s*&\s*/g, " and ")
      .replace(/^st\.?\s/i, "saint ")
      .replace(/\s+/g, " ")
      .trim(),
  );

let codes: Map<string, string> | null = null;
function regionCode(name: string) {
  if (!codes) {
    codes = new Map();
    try {
      const en = new Intl.DisplayNames(["en"], { type: "region" });
      for (let i = 0; i < 26; i++) {
        for (let j = 0; j < 26; j++) {
          const code = String.fromCharCode(65 + i, 65 + j);
          let n: string | undefined;
          try {
            n = en.of(code);
          } catch {
            continue;
          }
          if (n && n !== code) codes.set(keyOf(n), code);
        }
      }
      // names the pledge form spells differently from the standard English list
      [
        ["congo", "CG"],
        ["republic of the congo", "CG"],
        ["democratic republic of the congo", "CD"],
        ["côte d'ivoire", "CI"],
        ["cabo verde", "CV"],
        ["eswatini", "SZ"],
        ["north macedonia", "MK"],
        ["palestine", "PS"],
        ["vatican city", "VA"],
      ].forEach(([n, c]) => codes!.set(keyOf(n), c));
    } catch {
      /* no Intl.DisplayNames: names stay as written */
    }
  }
  return codes.get(keyOf(name));
}

/** The country name as the pledge form wrote it (English), or in Spanish for Spanish visitors. */
export function countryLabel(name: string, lang: string) {
  if (lang !== "es") return name;
  const code = regionCode(name);
  if (!code) return name;
  try {
    return new Intl.DisplayNames(["es"], { type: "region" }).of(code) ?? name;
  } catch {
    return name;
  }
}

/* ---------------------------------------------------------------- the strip */

export type GlobePulse = { country: string; key: string };

export default function LatestPledges({ enabled, onPulse }: { enabled: boolean; onPulse: (p: GlobePulse) => void }) {
  const { lang } = useLanguage();
  const c = useHomeCopy().latest;
  const reduce = useReducedMotion();
  const { data, isError } = useRecentPledges(enabled);
  const items = useMemo(() => (data ?? []).slice(0, SHOW), [data]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string> | null>(null);
  const tick = useRef(0);
  const onPulseRef = useRef(onPulse);
  onPulseRef.current = onPulse;

  const fire = (p: RecentPledge | undefined) => {
    if (!p) return;
    tick.current += 1;
    onPulseRef.current({ country: p.country, key: `${p.id}#${tick.current}` });
  };
  const pick = (i: number) => {
    activeRef.current = i;
    setActive(i);
    fire(items[i]);
  };

  // new arrivals: jump to the newest and light it up
  useEffect(() => {
    if (!items.length) return;
    const ids = items.map((p) => p.id);
    if (!seen.current) {
      seen.current = new Set(ids);
      pick(0);
      return;
    }
    const added = ids.filter((id) => !seen.current!.has(id));
    ids.forEach((id) => seen.current!.add(id));
    if (added.length) {
      setFresh(new Set(added));
      pick(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  // between arrivals, walk through the list so the globe keeps showing where people are pledging
  useEffect(() => {
    if (!enabled || reduce || items.length < 2) return;
    const id = window.setInterval(() => pick((activeRef.current + 1) % items.length), CYCLE_MS);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, reduce, items]);

  if (isError || !items.length) return null;

  return (
    <div className="relative z-[3] border-t-[3px] border-pkf-navy bg-white text-pkf-navy">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-4 md:px-10 lg:flex-row lg:items-center lg:gap-6 lg:px-14 lg:py-5">
        <p className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold md:text-xl">
          <span className="live-dot inline-block h-2.5 w-2.5 rounded-full bg-pkf-magenta" aria-hidden="true" />
          <span className="sr-only">{c.live}: </span>
          {c.title}
        </p>
        <ol className="snap-row -mx-5 flex min-w-0 flex-1 gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0 lg:overflow-hidden lg:pb-0" aria-live="polite">
          <AnimatePresence initial={false}>
            {items.map((p, i) => {
              const on = i === active;
              return (
                <motion.li
                  key={p.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className={`flex shrink-0 snap-start items-baseline gap-1.5 whitespace-nowrap rounded-[3px] border-2 px-3 py-2 text-base transition-colors duration-500 ${
                    on ? "border-pkf-orange bg-pkf-orange" : fresh.has(p.id) ? "border-pkf-gold bg-pkf-gold" : "border-pkf-navy bg-white"
                  }`}
                >
                  <span className="font-extrabold">{p.firstName}</span>
                  <span className="text-sm font-semibold">
                    {c.from} {countryLabel(p.country, lang)}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      </div>
      <p className="mx-auto max-w-[1440px] px-5 pb-4 text-sm font-semibold md:px-10 lg:px-14">{c.note}</p>
    </div>
  );
}
