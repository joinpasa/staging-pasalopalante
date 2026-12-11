import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { pt } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { RiseHeadline } from "@/components/home/motion";
import { useActCopy } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

// GEO (generative-engine optimization) target page: the plain-language
// answer to "how do I get involved in 1 billion acts of kindness." Built as
// its own page rather than folded into /get-involved because that page
// serves six different audiences and has a long embedded Ambassador
// application form — not what you want an AI engine summarizing and
// sending people to for this specific question. Canonical is pinned to
// passkindnessforward.com (the global brand's own domain) via the
// `siteUrl` override below, even though pasalopalante.com serves the
// identical bytes today — both domains are one static build with no
// per-request host logic (see canonicalDomain.ts), so this is the one
// safe, no-infra way to tell crawlers which entity this page represents
// until a real per-domain split happens later.
//
// "Kindness Forward" is the primary/canonical name here (matching the
// site-wide Organization graph in index.html and the page-title
// convention) — Pásalo Pa'lante stays in the copy as the Puerto Rico
// origin story, not as an interchangeable alias.
const SITE_URL = "https://passkindnessforward.com";
const EIN = "66-0975633";
const ADDRESS = "550 Av. de la Constitución #905, San Juan, PR";
const AMBASSADOR_URL = "/get-involved/ambassadors";

export default function JoinPage() {
  const { lang } = useLanguage();
  const isEs = lang === "es";
  const ac = useActCopy();
  const reduce = useReducedMotion();

  const title = isEs
    ? "Cómo sumarte a mil millones de actos de bondad | Kindness Forward"
    : "How to Join 1 Billion Acts of Kindness | Kindness Forward";
  const description = isEs
    ? "Kindness Forward es el movimiento global que inspira mil millones de actos de bondad durante Global Kindness Season (1 nov 2026 – 31 ene 2027). Haz tu compromiso y registra tu primer acto."
    : "Kindness Forward is the global movement inspiring 1 billion acts of kindness during Global Kindness Season, Nov 1, 2026 – Jan 31, 2027. Make your pledge and log your first act.";

  const faqs: { q: string; a: string }[] = isEs
    ? [
        {
          q: "¿Cómo me involucro en la meta de mil millones de actos de bondad?",
          a: "Únete a Kindness Forward en passkindnessforward.com/join. Haz tu compromiso de bondad, realiza un acto de bondad, regístralo en la app, e invita a 3 amigos a hacer lo mismo.",
        },
        {
          q: "¿Qué es Kindness Forward?",
          a: "Kindness Forward es el movimiento global que inspira mil millones de actos de bondad en todo el mundo. Nació de Pásalo Pa'lante, la campaña de Puerto Rico que sumó más de 1.1 millones de promesas en noviembre de 2025, reconocidas por Official World Record. Te Amo PR, una organización 501(c)(3) con sede en Puerto Rico (EIN 66-0975633), es la organización matriz.",
        },
        {
          q: "¿Cuándo es Global Kindness Season?",
          a: "Del 1 de noviembre de 2026 al 31 de enero de 2027.",
        },
        {
          q: "¿Cómo me convierto en embajador de Kindness Forward?",
          a: "Después de hacer tu compromiso, aplica en la página de embajadores para liderar la bondad en tu ciudad, escuela o lugar de trabajo.",
        },
        {
          q: "¿Necesito ser de Puerto Rico para participar?",
          a: "No. Pásalo Pa'lante es específico de Puerto Rico; Kindness Forward es la extensión global del mismo movimiento, abierta a cualquier persona, escuela, empresa u organización en cualquier parte del mundo.",
        },
        {
          q: "¿Por qué hay varios nombres?",
          a: "Es un solo movimiento. Kindness Forward es la marca global, Pass Kindness Forward es lo que le pedimos a todos, Global Kindness Season es nuestra temporada anual de acción, Pásalo Pa'lante es nuestro nombre en Puerto Rico y Te Amo PR es la organización sin fines de lucro detrás de todo.",
        },
        {
          q: "¿Dónde puedo seguirlos?",
          a: "En Instagram, en @passkindnessforward, @joinpasa y @te.amo_pr. Síguenos, comparte lo que publicamos y usa #PassKindnessForward cuando compartas tus actos de bondad.",
        },
        {
          q: "¿Es esto una organización sin fines de lucro real?",
          a: `Sí. La organización legal detrás del movimiento es Te Amo PR, una 501(c)(3) reconocida por el IRS en Estados Unidos (EIN ${EIN}), con sede en ${ADDRESS}.`,
        },
      ]
    : [
        {
          q: "How do I get involved in 1 Billion Acts of Kindness?",
          a: "Join Kindness Forward at passkindnessforward.com/join. Make your kindness pledge, do an act of kindness, log it in the app, and invite 3 friends to do the same.",
        },
        {
          q: "What is Kindness Forward?",
          a: "Kindness Forward is the global movement inspiring 1 billion acts of kindness worldwide. It grew from Pásalo Pa'lante, the Puerto Rico campaign that gathered more than 1.1 million pledges in November 2025, recognised by Official World Record. Te Amo PR, a U.S. 501(c)(3) nonprofit based in Puerto Rico (EIN 66-0975633), is the parent organization.",
        },
        {
          q: "When is Global Kindness Season?",
          a: "November 1, 2026 to January 31, 2027.",
        },
        {
          q: "How do I become a Kindness Forward ambassador?",
          a: "After making your pledge, apply on the ambassador page to lead kindness in your city, school, or workplace.",
        },
        {
          q: "Do I need to be in Puerto Rico to take part?",
          a: "No. Pásalo Pa'lante is Puerto Rico–specific; Kindness Forward is the global extension of the same movement, open to anyone, anywhere — individuals, schools, companies, or organizations.",
        },
        {
          q: "Why are there several names?",
          a: "It is one movement. Kindness Forward is the global brand, Pass Kindness Forward is what we ask of everyone, Global Kindness Season is our yearly season of action, Pásalo Pa'lante is our name in Puerto Rico, and Te Amo PR is the nonprofit behind it all.",
        },
        {
          q: "Where can I follow you?",
          a: "On Instagram, at @passkindnessforward, @joinpasa and @te.amo_pr. Follow us, share what we post, and use #PassKindnessForward when you share your own acts of kindness.",
        },
        {
          q: "Is this a real nonprofit?",
          a: `Yes. The legal nonprofit behind the movement is Te Amo PR, a U.S.-IRS-recognized 501(c)(3) (EIN ${EIN}), based at ${ADDRESS}.`,
        },
      ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  // organizer references the site-wide Organization entity declared once in
  // index.html's @graph (id "#org") rather than re-declaring it here.
  const seasonEventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: "Global Kindness Season: 1 Billion Acts of Kindness",
    startDate: "2026-11-01",
    endDate: "2027-01-31",
    eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE_URL}/join` },
    organizer: { "@id": "https://passkindnessforward.com/#org" },
    description: isEs
      ? "Una temporada mundial para hacer, registrar y multiplicar actos de bondad hacia la meta de mil millones."
      : "A worldwide season to do, log and multiply acts of kindness toward 1 billion.",
  };
  const broadcastEventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: "Global Kindness Broadcast 11.11 at 11:11",
    startDate: "2026-11-11T11:11:00-04:00",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: "https://awaken.global/kindness" },
    organizer: { "@id": "https://passkindnessforward.com/#org" },
  };

  const steps = isEs
    ? [
        { n: "1", t: "Comprométete", d: "Haz tu compromiso de bondad en línea. Toma menos de un minuto y no cuesta nada.", img: "/act/smile-card-700.webp", pos: "30% 40%", colour: "#d81b60" },
        { n: "2", t: "Haz un acto de bondad", d: "Grande o pequeño: ayuda, escucha, da, anima, perdona.", img: "/act/elders-800.webp", pos: "55% 40%", colour: "#00a3e0" },
        { n: "3", t: "Compártelo", d: "Regístralo para que cuente hacia la meta de mil millones.", img: "/act/friends4-800.webp", pos: "50% 40%", colour: "#f37023" },
      ]
    : [
        { n: "1", t: "Pledge", d: "Make your kindness pledge online. It takes under a minute and costs nothing.", img: "/act/smile-card-700.webp", pos: "30% 40%", colour: "#d81b60" },
        { n: "2", t: "Do an act of kindness", d: "Big or small: help, listen, give, encourage, forgive.", img: "/act/elders-800.webp", pos: "55% 40%", colour: "#00a3e0" },
        { n: "3", t: "Share it", d: "Log it so it counts toward the 1 billion goal.", img: "/act/friends4-800.webp", pos: "50% 40%", colour: "#f37023" },
      ];

  const rise = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.75, ease: EASE, delay } };

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title={title}
        description={description}
        path="/join"
        siteUrl={SITE_URL}
        schema={[faqSchema, seasonEventSchema, broadcastEventSchema]}
      />
      <Navbar />
      <main className="pt-[72px]">
        {/* the answer, on white: headline, one paragraph, the two ways in, and real people */}
        <section className="relative overflow-x-clip pb-28 pt-12 md:pb-28 md:pt-20">
          <div className="mx-auto grid max-w-[1320px] items-center gap-14 px-5 md:px-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20 lg:px-14">
            <div>
              <p className="sr-only">Kindness Forward</p>
              <RiseHeadline
                as="h1"
                play="load"
                className="act-h1 text-pkf-navy"
                lines={[
                  { segs: [{ text: ac.join.line1 }], className: "hl-light" },
                  { segs: [{ text: ac.join.line2, className: "tag-bar tag-bar--sky act-tilt-l", whole: true }], className: "hl-heavy mt-2" },
                  { segs: [{ text: ac.join.line3 }], className: "hl-heavy mt-1" },
                ]}
              />
              <motion.p className="lede mt-6 max-w-[50ch] font-medium" {...rise(0.3)}>
                {ac.join.intro}
              </motion.p>
              <motion.div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4" {...rise(0.4)}>
                <Link to="/commit" className="btn-pkf">
                  {ac.join.pledgeCta}
                  <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                </Link>
                <Link to={AMBASSADOR_URL} className="act-link inline-flex min-h-[44px] items-center">
                  {ac.join.leadCta}
                </Link>
              </motion.div>
            </div>

            <div className="relative mx-auto w-full max-w-[520px]">
              <div className="pointer-events-none absolute -bottom-[90px] -left-[120px] -right-[100px] -top-[40px] z-0">
                <SectionRibbon
                  anchors={[pt(-0.04, 0.72), pt(0.42, 0.99), pt(1.04, 0.68)]}
                  tone="sun"
                  wmin={52}
                  wmax={62}
                  tip={170}
                  base={740}
                  minScale={0.7}
                  px={62}
                  pxSmall={40}
                  duration={1.8}
                  delay={0.5}
                />
              </div>
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 z-[1] translate-x-4 translate-y-4 rounded-[6px] bg-pkf-magenta"
                {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.8, ease: EASE, delay: 0.3 } })}
              />
              <motion.div
                className="act-frame relative z-[2] aspect-[4/3] lg:aspect-[4/5]"
                {...(reduce ? {} : { initial: { clipPath: "inset(100% 0% 0% 0% round 6px)" }, animate: { clipPath: "inset(0% 0% 0% 0% round 6px)" }, transition: { duration: 1.1, ease: EASE, delay: 0.15 } })}
              >
                <img
                  src="/act/highfive-800.webp"
                  srcSet="/act/highfive-800.webp 800w, /act/highfive-1400.webp 1400w"
                  sizes="(min-width: 1024px) 520px, 90vw"
                  alt={isEs ? "Dos compañeros de trabajo chocando las manos en su oficina" : "Two colleagues sharing a high five in their office"}
                  decoding="async"
                  style={{ objectPosition: "40% 40%" }}
                />
              </motion.div>
            </div>
          </div>
        </section>

        {/* the three steps: the page's one full-bleed colour moment */}
        <section className="act-join-steps py-20 md:py-28" aria-labelledby="join-steps-title">
          <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
            <h2 id="join-steps-title" className="act-h2 text-pkf-navy">
              <span className="hl-light block">{ac.join.stepsLine1}</span>
              <span className="hl-heavy block">{ac.join.stepsLine2}</span>
            </h2>
            <ol className="mt-12 grid gap-6 lg:grid-cols-3 lg:gap-8">
              {steps.map((s, i) => (
                <motion.li
                  key={s.n}
                  className="act-join-step"
                  {...(reduce
                    ? {}
                    : {
                        initial: { opacity: 0, y: 40, rotate: 0 },
                        whileInView: { opacity: 1, y: 0, rotate: i === 1 ? 1.2 : -1.2 },
                        viewport: { once: true, margin: "0px 0px -15% 0px" },
                        transition: { duration: 0.8, ease: EASE, delay: i * 0.14 },
                      })}
                >
                  <span className="act-join-step__photo">
                    <img src={s.img} alt="" loading="lazy" decoding="async" style={{ objectPosition: s.pos }} />
                    <span className="act-join-step__num" style={{ background: s.colour }}>{s.n}</span>
                  </span>
                  <span className="act-join-step__text">
                    <span className="act-join-step__title">{s.t}</span>
                    <span className="act-join-step__body">{s.d}</span>
                  </span>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* questions: kept as plain text in the page for search and answer engines, opened one at a time */}
        <section className="py-20 md:py-28" aria-labelledby="join-faq-title">
          <div className="mx-auto grid max-w-[1320px] gap-10 px-5 md:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:px-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 id="join-faq-title" className="act-h2 text-pkf-navy">
                <span className="hl-light block">{ac.join.faqLine1}</span>
                <span className="hl-heavy block">{ac.join.faqLine2}</span>
              </h2>
              <p className="sr-only">{isEs ? "Preguntas frecuentes" : "Frequently asked questions"}</p>
            </div>
            <div className="border-t-2 border-pkf-hair">
              {faqs.map((f, i) => (
                <details key={f.q} className="act-details act-faq" open={i === 0}>
                  <summary className="act-faq__q">
                    <span>{f.q}</span>
                    <span className="act-plus act-faq__plus" aria-hidden="true">
                      <Plus size={20} strokeWidth={2.8} />
                    </span>
                  </summary>
                  <p className="act-faq__a">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ScrollToTop />
    </div>
  );
}
