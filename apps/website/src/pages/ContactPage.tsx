import { ArrowRight, ExternalLink, Globe, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import Ribbon from "@/components/brand/Ribbon";
import { pt } from "@/lib/ribbon";
import { EASE, SmoothScroll } from "@/lib/motion";
import { useStoryCopy } from "@/components/redesign/story/copy";
import { FIELD, HANDLES, LoopVideo, StripLabel } from "@/components/redesign/story/ui";

/*
 * /contact (Dec 2026 redesign): white and warm. The same three ways to reach the team as before (email, phone, the
 * Te Amo PR website), now as three bright tiles, beside real footage from Puerto Rico (adults). There is no form on
 * this page, so nothing here sends anything.
 */
const W = 640;
const H = 660;
const BACK = { x: 150, y: 0, w: 460, h: 330 };
const FRONT = { x: 0, y: 290, w: 320, h: 330 };
const pct = (r: { x: number; y: number; w: number; h: number }) => ({
  left: `${(r.x / W) * 100}%`,
  top: `${(r.y / H) * 100}%`,
  width: `${(r.w / W) * 100}%`,
  height: `${(r.h / H) * 100}%`,
});

const EMAIL = "info@passkindnessforward.com";
const PRESS_EMAIL = "pr.media@passkindnessforward.com";
const PHONE = "(787) 705-0778";
// where each topic goes: a form on the site, or an email with the subject line the team already uses (old contact copy)
const TOPIC_TARGETS: Array<{ to: string } | { subject: string; email?: string }> = [
  { to: "/partners/apply" },
  { to: "/ambassadors/request" },
  { subject: "School Participation" },
  { subject: "Press inquiry", email: PRESS_EMAIL },
  { subject: "Privacy Request" },
];

export default function ContactPage() {
  const { t } = useLanguage();
  const tx = t.contactPage;
  const s = useStoryCopy();
  const c = s.contact;
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  const tiles = [
    { key: "email", href: `mailto:${EMAIL}`, icon: Mail, label: tx.email, value: EMAIL, note: c.emailCta, bg: FIELD.magenta, ink: "#ffffff", external: false },
    { key: "phone", href: "tel:+17877050778", icon: Phone, label: tx.phone, value: PHONE, note: c.phoneCta, bg: FIELD.gold, ink: FIELD.navy, external: false },
    { key: "web", href: "https://teamopr.org", icon: Globe, label: tx.website, value: "teamopr.org", note: c.websiteCta, bg: FIELD.sky, ink: FIELD.navy, external: true },
  ];

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO
          title="Contact Kindness Forward — Get in Touch With Te Amo PR"
          description="Contact the Pásalo Pa'lante team at Te Amo PR. Email info@passkindnessforward.com or call (787) 705-0778 — we'd love to hear from you."
          path="/contact"
        />
        <Navbar />
        <main>
          <section className="relative overflow-hidden bg-white pb-12 pt-[104px] md:pb-16 md:pt-[128px]">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
              <div className="lg:col-span-6">
                <motion.div {...fade(0)}>
                  <StripLabel>{tx.contactUs}</StripLabel>
                </motion.div>
                <h1 className="mt-6 leading-[1.02] tracking-[-0.03em] text-pkf-navy" style={{ fontSize: "clamp(2.5rem, 1rem + 4.1vw, 5.2rem)" }}>
                  <motion.span className="hl-light block text-[0.62em] leading-[1.15]" {...fade(0.05)}>
                    {c.h1a}
                  </motion.span>
                  <motion.span className="hl-heavy block" {...fade(0.15)}>
                    {c.h1b}{" "}
                    <motion.span
                      className="tag-bar tag-bar--magenta inline-block whitespace-nowrap"
                      initial={reduce ? false : { rotate: -9, scale: 0.6, opacity: 0 }}
                      animate={{ rotate: -2, scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 240, damping: 15, delay: 0.45 }}
                    >
                      {c.h1c}
                    </motion.span>
                  </motion.span>
                </h1>
                <motion.p className="mt-7 max-w-[44ch] text-[1.08rem] font-medium leading-[1.65] text-pkf-navy md:text-lg" {...fade(0.3)}>
                  {tx.intro}
                </motion.p>
                <motion.div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4" {...fade(0.4)}>
                  <a href={`mailto:${EMAIL}`} className="btn-pkf text-base">
                    <Mail size={18} aria-hidden="true" />
                    {c.emailCta}
                  </a>
                  <a href="tel:+17877050778" className="link-draw inline-flex min-h-[44px] items-center gap-2 text-base">
                    <Phone size={17} aria-hidden="true" />
                    {PHONE}
                  </a>
                </motion.div>
              </div>

              <div className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
                <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: `${W} / ${H}` }}>
                  <motion.span
                    aria-hidden="true"
                    className="absolute"
                    style={{ left: "20%", top: "7%", right: "-6%", bottom: "9%", background: FIELD.green, borderRadius: 6 }}
                    initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
                    animate={{ clipPath: "inset(0 0 0% 0)" }}
                    transition={{ duration: 1, ease: [0.77, 0, 0.18, 1], delay: 0.05 }}
                  />
                  <Ribbon
                    anchors={[pt(-70, 236), pt(720, 540)]}
                    width={W}
                    height={H}
                    tone="sky"
                    wmin={64}
                    wmax={84}
                    tip={200}
                    px={62}
                    pxSmall={40}
                    duration={2}
                    delay={0.7}
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full overflow-visible"
                  />
                  <motion.div
                    className="photo-card !absolute"
                    style={pct(BACK)}
                    initial={reduce ? false : { clipPath: "inset(0% 0% 0% 100%)" }}
                    animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                    transition={{ duration: 1.2, ease: [0.77, 0, 0.18, 1], delay: 0.15 }}
                  >
                    <LoopVideo name="umbrella" objectPosition="62% 50%" />
                  </motion.div>
                  <div className="!absolute z-[2]" style={pct(FRONT)}>
                    <motion.div
                      className="photo-card h-full w-full ring-[6px] ring-white"
                      initial={reduce ? false : { clipPath: "inset(100% 0% 0% 0%)" }}
                      animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                      transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.45 }}
                    >
                      <LoopVideo name="driver" objectPosition="36% 40%" />
                    </motion.div>
                    <span className="tag-bar tag-bar--white absolute -bottom-4 start-3 z-[3] -rotate-2 whitespace-nowrap text-sm font-extrabold shadow-[0_10px_20px_-12px_rgba(14,35,75,0.6)]">
                      {c.photoCap}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* the three ways to reach the team, as bright tiles */}
          <section className="bg-white pb-16 md:pb-20" aria-label={tx.contactUs}>
            <ul className="mx-auto grid max-w-[1320px] grid-cols-1 gap-5 px-5 sm:grid-cols-2 md:px-10 lg:grid-cols-[1.4fr_1fr_1fr] lg:gap-7 lg:px-14">
              {tiles.map((tile, i) => {
                const Icon = tile.icon;
                return (
                  <motion.li
                    key={tile.key}
                    className={tile.key === "email" ? "sm:col-span-2 lg:col-span-1" : undefined}
                    initial={reduce ? false : { clipPath: "inset(100% 0 0 0)" }}
                    whileInView={{ clipPath: "inset(0% 0 0 0)" }}
                    viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                    transition={{ duration: 0.9, ease: [0.77, 0, 0.18, 1], delay: i * 0.1 }}
                  >
                    <a
                      href={tile.href}
                      {...(tile.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="group flex h-full flex-col p-6 transition-transform duration-300 hover:-translate-y-1 md:p-7"
                      style={{ background: tile.bg, color: tile.ink, borderRadius: 6, boxShadow: "0 26px 40px -30px rgba(14,35,75,0.6)" }}
                    >
                      <span className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-base font-bold">
                          <Icon size={20} aria-hidden="true" />
                          {tile.label}
                        </span>
                        {tile.external && <ExternalLink size={17} aria-hidden="true" />}
                      </span>
                      <span className="mt-8 block text-[1.3rem] font-extrabold leading-tight tracking-[-0.01em] [overflow-wrap:anywhere] lg:text-[1.15rem] xl:text-[1.4rem]">
                        {/* the address may wrap after the @, never inside a word */}
                        {tile.key === "email" ? (
                          <>
                            info@
                            <wbr />
                            passkindnessforward.com
                          </>
                        ) : (
                          tile.value
                        )}
                      </span>
                      <span className="mt-3 inline-flex items-center gap-2 text-base font-semibold">
                        {tile.note}
                        {!tile.external && <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />}
                      </span>
                    </a>
                  </motion.li>
                );
              })}
            </ul>
          </section>

          {/* what it's about: each topic goes to the right form or opens an email with the right subject; the address */}
          <section className="bg-white pb-16 md:pb-20" aria-labelledby="contact-topics">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
              <div className="lg:col-span-7">
                <h2 id="contact-topics" className="display-md text-pkf-navy">
                  <span className="hl-light">{c.topicsTitle1}</span> <span className="hl-heavy">{c.topicsTitle2}</span>
                </h2>
                <p className="mt-3 max-w-[44ch] text-base font-medium leading-relaxed text-pkf-navy md:text-[1.06rem]">{c.topicsBody}</p>
                <ul className="mt-6 border-t-2 border-pkf-navy/10">
                  {c.topics.map((topic, i) => {
                    const target = TOPIC_TARGETS[i];
                    const inner = (
                      <>
                        <span className="min-w-0 flex-1">
                          <span className="block text-lg font-extrabold leading-tight">{topic.t}</span>
                          <span className="mt-1 block text-base font-medium leading-snug">{topic.d}</span>
                        </span>
                        {"to" in target ? (
                          <ArrowRight size={20} className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        ) : (
                          <Mail size={20} className="shrink-0" aria-hidden="true" />
                        )}
                      </>
                    );
                    const cls = "group flex min-h-[64px] items-center gap-5 border-b-2 border-pkf-navy/10 py-4 text-pkf-navy transition-colors hover:border-pkf-magenta hover:text-pkf-magenta";
                    return (
                      <li key={topic.t}>
                        {"to" in target ? (
                          <Link to={target.to} className={cls}>
                            {inner}
                          </Link>
                        ) : (
                          <a href={`mailto:${target.email ?? EMAIL}?subject=${encodeURIComponent(target.subject)}`} className={cls}>
                            {inner}
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="lg:col-span-5 lg:pt-2">
                <div className="relative">
                  <span aria-hidden="true" className="absolute -bottom-3 -right-3 left-6 top-6" style={{ background: FIELD.gold, borderRadius: 6 }} />
                  <div className="relative bg-white p-6 text-pkf-navy md:p-8" style={{ borderRadius: 6, boxShadow: "0 0 0 2px #e3eef5" }}>
                    <p className="inline-flex items-center gap-2 text-lg font-extrabold">
                      <MapPin size={20} aria-hidden="true" />
                      {c.addressTitle}
                    </p>
                    <address className="mt-4 text-lg font-bold not-italic leading-relaxed">
                      Te Amo PR
                      <br />
                      550 Av. de la Constitución #905
                      <br />
                      San Juan, PR
                    </address>
                    <p className="mt-4 text-base font-medium leading-relaxed">{c.addressNote}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* press and the official accounts */}
          <section className="bg-white pb-24 md:pb-32">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-10 border-t-2 border-pkf-sky-wash px-5 pt-12 md:grid-cols-2 md:px-10 md:pt-14 lg:px-14">
              <div>
                <h2 className="text-2xl font-extrabold text-pkf-navy md:text-[1.75rem]">{c.pressTitle}</h2>
                <p className="mt-2 max-w-[44ch] text-[1.02rem] font-medium leading-relaxed text-pkf-navy">{c.pressBody}</p>
                <Link to="/media" className="link-draw mt-4 inline-flex min-h-[44px] items-center gap-2 text-base">
                  {c.pressCta}
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <div>
                <h2 className="text-2xl font-extrabold text-pkf-navy md:text-[1.75rem]">{s.common.followShare}</h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {HANDLES.map((h) => (
                    <li key={h.handle}>
                      <a
                        href={h.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-[44px] items-center gap-3 text-[1.05rem] font-extrabold text-pkf-navy"
                      >
                        <span className="flex h-9 w-9 items-center justify-center text-white" style={{ background: FIELD.magenta, borderRadius: 4 }} aria-hidden="true">
                          <Instagram size={18} />
                        </span>
                        <span className="group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{h.handle}</span>
                        <span className="hidden text-sm font-semibold text-pkf-navy/75 lg:inline">{h.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}
