import { ArrowRight, Download, Instagram, Mail, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import type { MediaItem } from "@/data/mediaCoverage";
import Ribbon from "@/components/brand/Ribbon";
import Marquee from "@/components/brand/Marquee";
import { pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { usePledgeTotal } from "@/components/home/data";
import { useStoryCopy } from "../copy";
import { FIELD, HANDLES, RollingNumber, StripLabel } from "../ui";

/* /media, Dec 2026: a press room in the St. Baldrick's mould (fact sheet with a date, logos and kit, contacts) set on
 * top of the coverage the team keeps in the PKF_Media sheet. Every figure here is one the page already carried. */

const RECORD = 1135096;
/** the day the static facts below were last checked against press-proof.md and the live site */
const FACTS_CHECKED = new Date("2026-12-09T12:00:00Z");

const fmtDate = (d: Date, lang: string) =>
  new Intl.DateTimeFormat(lang === "es" ? "es-PR" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(d);

function domainOf(url: string, fallback: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return fallback;
  }
}

/* ------------------------------------------------------------------ hero */

const CLIP_SPOTS = [
  { left: "0%", top: "7%", width: "50%", rotate: -5, z: 1 },
  { left: "45%", top: "0%", width: "55%", rotate: 4, z: 2 },
  { left: "22%", top: "60%", width: "54%", rotate: -1.5, z: 3 },
];

/**
 * Sky field. The headline in two weights on the left; on the right three real clippings from the coverage drop onto
 * the desk one after another (each a link to the story, its picture shown whole), with a gold ribbon running behind
 * them.
 */
export function MediaHero({ clippings }: { clippings: MediaItem[] }) {
  const s = useStoryCopy();
  const m = s.media;
  const { t } = useLanguage();
  const tx = t.mediaPage;
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    // the navigation carries the page's own jump bar under it here (SubNav), hence the deeper top
    // kept short so the coverage comes straight after it (Simone, 9 Dec); the clippings show beside the words on wide
    // screens only, so phones and tablets reach the stories in the first screen
    // overflow-x-clip (not hidden) so the ribbon is cut at the sides but the third clipping can hang a little below
    // the section instead of losing its headline on laptop screens; z-[1] keeps it above the white coverage section
    <section className="relative z-[1] overflow-x-clip bg-white pb-4 pt-[140px] md:pt-[150px] lg:pb-8">
      <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-8 lg:px-14">
        <div className="relative z-10 lg:col-span-6">
          <motion.div {...fade(0.05)}>
            <StripLabel className="mb-6">{m.kicker}</StripLabel>
          </motion.div>
          <h1 className="text-pkf-navy" style={{ fontSize: "clamp(2.3rem, 0.9rem + 3.6vw, 4.4rem)", lineHeight: 1.04, letterSpacing: "-0.035em" }}>
            <span className="block text-[0.62em] leading-[1.15]">
              <span className="rise-mask">
                <motion.span className="rise-word hl-light" initial={reduce ? false : { y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}>
                  {m.h1a}
                </motion.span>
              </span>
            </span>
            <span className="mt-1 block">
              <span className="rise-mask">
                <motion.span className="rise-word hl-heavy" initial={reduce ? false : { y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.9, ease: EASE, delay: 0.28 }}>
                  {m.h1b}
                </motion.span>
              </span>
            </span>
            <span className="mt-1 block">
              <motion.span
                className="hl-heavy tag-bar tag-bar--magenta inline-block whitespace-nowrap"
                initial={reduce ? false : { opacity: 0, rotate: 0, scale: 0.9 }}
                animate={{ opacity: 1, rotate: -1.5, scale: 1 }}
                transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.5 }}
              >
                {m.h1c}
              </motion.span>
            </span>
          </h1>
          <motion.p {...fade(0.55)} className="lede mt-7 max-w-[36rem] font-medium text-pkf-navy">
            {m.lede}
          </motion.p>
          <motion.div {...fade(0.7)} className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <a href="mailto:pr.media@passkindnessforward.com?subject=Press%20inquiry" className="btn-pkf text-base md:text-[1.05rem]">
                <Mail size={18} aria-hidden="true" />
                {tx.pressInquiries}
              </a>
            </Magnetic>
          </motion.div>
        </div>

        <div className="hidden lg:col-span-6 lg:block">
          <div className="relative mx-auto aspect-[640/600] w-full max-w-[540px]" aria-label={m.clippingsLabel} role="group">
            {/* the hero's one block of colour: the desk the clippings land on */}
            <motion.span
              aria-hidden="true"
              className="absolute"
              style={{ left: "10%", top: "10%", right: "-6%", bottom: "-4%", background: FIELD.sky, borderRadius: 6 }}
              initial={reduce ? false : { clipPath: "inset(100% 0 0 0)" }}
              animate={{ clipPath: "inset(0% 0 0 0)" }}
              transition={{ duration: 1, ease: [0.77, 0, 0.18, 1], delay: 0.05 }}
            />
            <Ribbon
              anchors={[pt(-60, 520), pt(320, 330), pt(720, 110)]}
              width={640}
              height={600}
              tone="pasalo"
              wmin={58}
              wmax={72}
              px={62}
              pxSmall={40}
              tip={200}
              duration={2}
              delay={0.6}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
            />
            {clippings.slice(0, 3).map((item, i) => {
              const spot = CLIP_SPOTS[i];
              return (
                <motion.a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group absolute block bg-white p-2.5 pb-3 shadow-[0_0_0_1px_#dcecf5,0_30px_50px_-28px_rgba(14,35,75,0.7)] outline-offset-4 md:p-3"
                  style={{ left: spot.left, top: spot.top, width: spot.width, zIndex: spot.z, borderRadius: 4 }}
                  initial={reduce ? false : { opacity: 0, y: -90, rotate: spot.rotate * 3 }}
                  animate={{ opacity: 1, y: 0, rotate: spot.rotate }}
                  whileHover={reduce ? undefined : { rotate: 0, y: -6, zIndex: 9 }}
                  transition={{ type: "spring", stiffness: 120, damping: 15, delay: reduce ? 0 : 0.35 + i * 0.22 }}
                >
                  {item.imageUrl && (
                    <span className="block overflow-hidden bg-pkf-sky-wash" style={{ borderRadius: 2 }}>
                      <img src={item.imageUrl} alt="" loading="eager" decoding="async" className="block h-auto w-full" />
                    </span>
                  )}
                  <span className="mt-2.5 block px-0.5 text-sm font-bold text-pkf-orange md:text-sm">{item.outlet || domainOf(item.url, "")}</span>
                  <span className="mt-0.5 line-clamp-2 block px-0.5 text-sm font-extrabold leading-snug text-pkf-navy group-hover:underline md:text-[0.92rem]">
                    {item.title || item.outlet}
                  </span>
                </motion.a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- numbers */

/** The record and the coverage figures, rolling in once. The record is the one big number; the rest sit beside it. */
export function MediaNumbers({ placements, impressions, earned }: { placements: number; impressions: number; earned: number }) {
  const s = useStoryCopy();
  const m = s.media;
  const { lang, t } = useLanguage();
  const tx = t.mediaPage;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const reduce = useReducedMotion();
  const rows = [
    { n: impressions, prefix: "", suffix: "+", label: tx.estimatedImpressions, colour: FIELD.sky },
    { n: earned, prefix: "$", suffix: "+", label: tx.earnedMediaValue, colour: FIELD.orange },
    { n: placements, prefix: "", suffix: "+", label: tx.mediaPlacements, colour: FIELD.green },
  ];
  return (
    <section className="relative bg-white py-16 md:py-24">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="lg:col-span-7">
          <motion.h2
            className="display-md text-pkf-navy"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <span className="hl-light block">{m.numbersTitle1}</span>
            <span className="hl-heavy block">{m.numbersTitle2}</span>
          </motion.h2>
          <p className="mt-8 font-extrabold leading-[0.95] tracking-[-0.04em]" style={{ color: FIELD.magenta, fontSize: "clamp(3.4rem, 1rem + 7.4vw, 8.4rem)" }}>
            <RollingNumber value={RECORD} locale={locale} placeholder="1,135,096" />
          </p>
          <p className="mt-4 max-w-[34rem] text-lg font-bold leading-snug text-pkf-navy md:text-xl">{m.recordLabel}</p>
        </div>
        <dl className="flex flex-col justify-end lg:col-span-5">
          {rows.map((r, i) => (
            <motion.div
              key={r.label}
              className="flex flex-col gap-2 border-b-2 border-pkf-navy/15 py-5 first:border-t-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.1 * i }}
            >
              <dt className="flex max-w-[12rem] items-start gap-3 text-base font-bold leading-snug text-pkf-navy">
                <span className="mt-1 h-3.5 w-3.5 shrink-0" style={{ background: r.colour, borderRadius: 2 }} aria-hidden="true" />
                {r.label}
              </dt>
              <dd className="font-extrabold leading-none tracking-[-0.03em] text-pkf-navy sm:text-end" style={{ fontSize: "clamp(2.2rem, 1rem + 2.4vw, 3.3rem)" }}>
                <RollingNumber value={r.n} locale={locale} prefix={r.prefix} suffix={r.suffix} placeholder="00,000,000" />
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- logos */

const LOGOS = [
  { src: "/press/logos/telemundo-pr.png", alt: "Telemundo Puerto Rico" },
  { src: "/press/logos/wapa-tv.png", alt: "WAPA TV" },
  { src: "/press/logos/noticentro.png", alt: "NotiCentro" },
  { src: "/press/logos/teleonce.png", alt: "Teleonce" },
  { src: "/press/logos/wipr.png", alt: "WIPR" },
  { src: "/press/logos/la-mega.png", alt: "La Mega 106.9 FM" },
  { src: "/press/logos/radio-grito.png", alt: "Radio Grito" },
  { src: "/press/logos/vive-la-manana.png", alt: "Viva la Mañana" },
];

/** The networks' own logos (public/press/logos, see SOURCES.md there), drifting past on a white band. */
export function MediaLogos() {
  const s = useStoryCopy();
  return (
    <section className="border-y-2 border-pkf-navy/10 bg-white py-8 md:py-10">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 md:flex-row md:items-center md:gap-10 md:px-10 lg:px-14">
        <p className="shrink-0 text-lg font-extrabold leading-tight text-pkf-navy md:w-40">{s.media.seenOn}</p>
        <Marquee
          label={s.media.seenOn}
          duration={38}
          className="min-w-0 flex-1"
          itemClassName="px-7 md:px-10"
          items={LOGOS.map((l) => (
            <img key={l.src} src={l.src} alt={l.alt} loading="lazy" decoding="async" className="h-12 w-auto max-w-[180px] object-contain md:h-16" />
          ))}
        />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- press kit */

/**
 * The press room proper: a dated fact sheet (with the live pledge count as its one moving line), the official logo
 * files and the people to call. Gold field; the sheet is a white page laid on it.
 */
export function PressKit() {
  const s = useStoryCopy();
  const m = s.media;
  const { lang } = useLanguage();
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const checked = m.factUpdated.replace("{date}", fmtDate(FACTS_CHECKED, lang));
  const today = m.factAsOf.replace("{date}", fmtDate(new Date(), lang));

  return (
    <section className="relative overflow-hidden py-20 md:py-28" style={{ background: FIELD.gold }}>
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-start gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
        {/* the fact sheet */}
        <motion.article
          id="fact-sheet"
          className="scroll-mt-28 lg:col-span-7"
          initial={reduce ? false : { opacity: 0, y: 60, rotate: -3 }}
          whileInView={{ opacity: 1, y: 0, rotate: -0.8 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ type: "spring", stiffness: 80, damping: 16 }}
        >
          <div className="overflow-hidden bg-white shadow-[0_44px_80px_-40px_rgba(14,35,75,0.8)]" style={{ borderRadius: 6 }}>
            <div className="brand-strip h-2" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <header className="flex flex-wrap items-end justify-between gap-3 px-6 pb-3 pt-7 md:px-9">
              <h2 className="text-3xl font-extrabold tracking-[-0.02em] text-pkf-navy md:text-4xl">{m.factTitle}</h2>
              <p className="text-sm font-bold text-pkf-orange">{checked}</p>
            </header>
            <dl className="px-6 pb-3 md:px-9">
              {m.facts.map((f) => (
                <div key={f.k} className="grid grid-cols-1 gap-1 border-b border-pkf-hair py-4 sm:grid-cols-[9.5rem_1fr] sm:gap-6">
                  <dt className="text-base font-extrabold leading-snug text-pkf-magenta">{f.k}</dt>
                  <dd className="text-[1rem] font-semibold leading-relaxed text-pkf-navy">{f.v}</dd>
                </div>
              ))}
              <div className="grid grid-cols-1 gap-1 py-5 sm:grid-cols-[9.5rem_1fr] sm:gap-6">
                <dt className="text-sm font-extrabold text-pkf-magenta">
                  {m.liveFact}
                  <span className="ms-2 inline-flex items-center gap-1.5 align-middle text-sm text-pkf-navy">
                    <span className="relative flex h-2 w-2">
                      {!reduce && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pkf-magenta opacity-60" />}
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-pkf-magenta" />
                    </span>
                    {m.liveNote}
                  </span>
                </dt>
                <dd>
                  <span className="block text-[2.6rem] font-extrabold leading-none tracking-[-0.03em] text-pkf-navy md:text-[3.2rem]">
                    <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" />
                  </span>
                  <span className="mt-2 block text-sm font-semibold text-pkf-navy/75">
                    {today} · {s.common.pledgedSource}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </motion.article>

        <div className="flex flex-col gap-10 lg:col-span-5">
          {/* logos and kit, straight on the gold: official transparent files, never in a white box */}
          <div id="kit" className="scroll-mt-28">
            <h2 className="text-3xl font-extrabold tracking-[-0.02em] text-pkf-navy md:text-4xl">{m.kitTitle}</h2>
            <p className="mt-3 max-w-[28rem] text-[1rem] font-semibold leading-relaxed text-pkf-navy">{m.kitBody}</p>
            <ul className="mt-6 flex flex-col">
              {m.kitItems.map((k) => (
                <li key={k.href}>
                  <a
                    href={k.href}
                    download
                    className="group flex items-center gap-5 border-b-2 border-pkf-navy/20 py-4 transition-colors hover:border-pkf-navy"
                  >
                    <span className="flex h-16 w-28 shrink-0 items-center justify-start">
                      <img src={k.img} alt="" loading="lazy" className="max-h-16 max-w-full object-contain" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[1.02rem] font-extrabold leading-tight text-pkf-navy">{k.label}</span>
                      <span className="block text-sm font-semibold text-pkf-navy/75">{k.meta}</span>
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-pkf-navy text-[#fdb813] transition-transform duration-300 group-hover:translate-y-0.5" style={{ borderRadius: 4 }}>
                      <Download size={18} aria-label={m.download} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* the people to call */}
          <div id="press-contacts" className="scroll-mt-28 p-6 text-white md:p-8" style={{ background: FIELD.magenta, borderRadius: 6 }}>
            <h2 className="text-3xl font-extrabold tracking-[-0.02em] md:text-4xl">{m.contactTitle}</h2>
            <p className="mt-3 text-[1rem] font-semibold leading-relaxed">{m.contactBody}</p>
            <dl className="mt-6 flex flex-col gap-4">
              <div>
                <dt className="text-sm font-bold">{m.emailLabel}</dt>
                <dd>
                  <a href="mailto:pr.media@passkindnessforward.com?subject=Press%20inquiry" className="inline-flex items-center gap-2 text-lg font-extrabold underline decoration-2 underline-offset-4 [overflow-wrap:anywhere] md:text-xl">
                    <Mail size={20} aria-hidden="true" className="shrink-0" />
                    <span>
                      pr.media@
                      <wbr />
                      passkindnessforward.com
                    </span>
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-sm font-bold">{m.phoneLabel}</dt>
                <dd>
                  <a href="tel:+17877050778" className="inline-flex items-center gap-2 text-lg font-extrabold underline decoration-2 underline-offset-4 md:text-xl">
                    <Phone size={20} aria-hidden="true" /> (787) 705-0778
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- close */

/** Coral field; the team's call-to-action order: join, follow and share, pledge. */
export function MediaClose() {
  const s = useStoryCopy();
  const m = s.media;
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden pt-20 md:pt-28" style={{ background: FIELD.coral }}>
      <Ribbon
        anchors={[pt(-80, 270), pt(560, 160), pt(1100, 255), pt(1520, 150)]}
        width={1440}
        height={420}
        tone="sky"
        px={68}
        pxSmall={42}
        tip={260}
        duration={2.2}
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[190px] w-full md:h-[230px]"
      />
      <div className="relative mx-auto grid max-w-[1320px] grid-cols-1 gap-10 px-5 md:px-10 lg:grid-cols-12 lg:px-14">
        <motion.h2
          className="display-lg text-pkf-navy lg:col-span-7"
          initial={reduce ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <span className="hl-light block text-[0.62em] leading-[1.15]">{m.closeH1}</span>
          <span className="hl-heavy block">{m.closeH2}</span>
        </motion.h2>
        <div className="flex flex-col gap-6 lg:col-span-5 lg:pt-3">
          <p className="text-[1.08rem] font-semibold leading-[1.7] text-pkf-navy">{m.closeBody}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <Magnetic>
              <Link to="/join" className="btn-pkf text-base">
                {s.common.join}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <Link to="/#get-involved-inline" className="text-base font-extrabold text-pkf-navy underline decoration-2 underline-offset-[6px] hover:decoration-pkf-magenta">
              {s.common.pledge}
            </Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {HANDLES.map((h) => (
              <li key={h.handle}>
                <a href={h.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[0.98rem] font-extrabold text-pkf-navy hover:underline">
                  <Instagram size={16} aria-hidden="true" />
                  {h.handle}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* the ribbon's lane, below every word */}
      <div className="h-[200px] md:h-[240px]" aria-hidden="true" />
    </section>
  );
}
