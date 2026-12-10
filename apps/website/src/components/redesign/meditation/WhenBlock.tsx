import { CalendarPlus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { DriftImg } from "./scroll";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { Wipe } from "@/components/redesign/story/ui";
import { EVENT_END, EVENT_START, ICS_URL, PAGE_URL, PHOTOS, ZONES } from "./config";
import { useMeditationCopy } from "./copy";
import { useTimeFormat, useVisitorZone } from "./time";
import { useRef } from "react";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * When and where: the time in the visitor's own zone first, then a few fixed ones (India, New York and the UK first,
 * then Puerto Rico, Los Angeles, Madrid and Manila), all worked out from 14:30 UTC, so they can't drift. Then the plain facts and the
 * calendar links.
 */

const toCal = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

export default function WhenBlock() {
  const m = useMeditationCopy();
  const { lang } = useLanguage();
  const reduce = useReducedMotion();
  const tz = useVisitorZone();
  const tf = useTimeFormat(lang);
  const es = lang === "es";
  const known = ZONES.find((z) => z.id === tz);
  const rows = [...(known ? [] : [{ id: tz, name: tf.city(tz), mine: true }]), ...ZONES.map((z) => ({ id: z.id, name: es ? z.es : z.en, mine: z.id === tz }))];
  const google = useGoogleCalendarUrl();
  const band = useRef<HTMLDivElement>(null);

  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  const facts: Array<[string, string]> = [
    [m.when.what, m.when.whatV],
    [m.when.where, m.when.whereV],
    [m.when.cost, m.when.costV],
    [m.when.missed, m.when.missedV],
  ];

  return (
    <section id="when" className="relative scroll-mt-24 md-sec bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <RiseHeadline
              className="display-lg text-pkf-navy"
              lines={[
                { segs: [{ text: m.when.h2a, className: "hl-light" }], className: "text-[0.62em] leading-[1.25]" },
                { segs: [{ text: m.when.h2b, className: "hl-heavy" }] },
              ]}
            />

            <motion.ul {...fade(0.08)} className="mt-7 overflow-hidden md:mt-9 rounded-[6px] bg-white shadow-[0_0_0_2px_#dcecf5]">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className={`flex items-center justify-between gap-4 border-b-2 border-pkf-hair px-4 py-3 last:border-b-0 md:px-5 ${r.mine ? "shadow-[inset_6px_0_0_#fdb813]" : ""}`}
                >
                  <span className="min-w-0 text-[0.98rem] font-bold text-pkf-navy md:text-base">
                    {r.name}
                    {r.mine && <span className="tag-bar tag-bar--gold ms-2 text-[0.78rem] font-extrabold">{m.when.yours}</span>}
                  </span>
                  <span className="flex items-baseline gap-2 whitespace-nowrap text-pkf-navy">
                    <span className="tabular text-lg font-extrabold md:text-xl">{tf.time(EVENT_START, r.id)}</span>
                    {/* phones: the heading already says Monday 21 December, so the day only shows where it differs */}
                    <span className={`text-sm font-semibold text-pkf-navy/75 ${tf.shortDay(EVENT_START, r.id) === tf.shortDay(EVENT_START, "UTC") ? "hidden sm:inline" : ""}`}>
                      {tf.shortDay(EVENT_START, r.id)}
                    </span>
                  </span>
                </li>
              ))}
            </motion.ul>
            <p className="mt-3 text-base font-semibold text-pkf-navy/75">{m.when.note}</p>
          </div>

          <div className="lg:col-span-6">
            <Wipe from="left" className="photo-card aspect-[16/9] w-full">
              <DriftImg
                src={PHOTOS.dawn.src}
                srcSet={`${PHOTOS.dawn.small} 700w, ${PHOTOS.dawn.src} 1200w`}
                sizes="(min-width: 1024px) 560px, 92vw"
                alt={m.when.photoAlt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: "50% 45%" }}
              />
            </Wipe>
            <dl className="mt-8">
              {facts.map(([k, v]) => (
                <div key={k} className="flex gap-5 border-b-2 border-pkf-hair py-4 first:border-t-2">
                  <dt className="w-[96px] shrink-0 pt-0.5 text-sm font-extrabold text-pkf-magenta md:w-[120px] md:text-base">{k}</dt>
                  <dd className="min-w-0 text-[0.98rem] font-medium leading-relaxed text-pkf-navy md:text-base">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={google}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("add_to_calendar_click", { placement: "meditation_when" })}
                className="md-chip"
              >
                <CalendarPlus size={18} aria-hidden="true" /> {m.when.google}
              </a>
              <a href={ICS_URL} onClick={() => trackEvent("add_to_calendar_click", { placement: "meditation_when_ics" })} className="md-chip">
                <CalendarPlus size={18} aria-hidden="true" /> {m.when.ics}
              </a>
            </div>
          </div>
        </div>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={7} band={band} loopAt={0.6} />
    </section>
  );
}

/** The Google Calendar link, shared with the thank-you state. */
export function useGoogleCalendarUrl() {
  const m = useMeditationCopy();
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: m.when.calTitle,
      dates: `${toCal(EVENT_START)}/${toCal(EVENT_END)}`,
      details: `${m.when.calDetails}\n${PAGE_URL}`,
      location: PAGE_URL,
    }).toString()
  );
}
