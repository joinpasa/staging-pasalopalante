import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import SectionRibbon from "@/components/brand/SectionRibbon";
import RollingNumber from "@/components/brand/RollingNumber";
import { loop, pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";
import { PAYPAL_URL } from "./DonateHero";

const EMAIL = "info@passkindnessforward.com";
const PHONE = "(787) 705-0778";

/** What a gift does: the three amounts the site already uses, as colour cards whose figures roll into place. */
export function Impact() {
  const { t, lang } = useLanguage();
  const c = useInvolveCopy().donate;
  const reduce = useReducedMotion();
  const locale = lang === "es" ? "es-PR" : "en-US";
  const cards = [
    { amount: t.donate.amount1, impact: t.donate.impact1, bg: "#00a3e0", ink: "text-pkf-navy" },
    { amount: t.donate.amount2, impact: t.donate.impact2, bg: "#f37023", ink: "text-pkf-navy" },
    { amount: t.donate.amount3, impact: t.donate.impact3, bg: "#d81b60", ink: "text-white" },
  ];

  return (
    <section className="bg-white pb-20 text-pkf-navy md:pb-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker">{c.impactEyebrow}</p>
        </FadeUp>
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {cards.map((k, i) => {
            const n = parseInt(k.amount.replace(/\D/g, ""), 10);
            return (
              <motion.li
                key={k.amount}
                className={`flex min-h-[240px] flex-col justify-between rounded-[8px] p-7 md:min-h-[300px] lg:min-h-[320px] lg:p-9 ${k.ink}`}
                style={{ background: k.bg, rotate: [-1, 0.6, -0.4][i] }}
                initial={reduce ? false : { opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{ duration: 0.8, ease: EASE, delay: i * 0.1 }}
              >
                <p className="whitespace-nowrap text-[3.6rem] font-850 leading-none tracking-[-0.04em] md:text-[3rem] lg:text-[4.2rem] xl:text-[5.6rem] 2xl:text-[6.4rem]">
                  <span aria-hidden="true">$</span>
                  {Number.isFinite(n) ? <RollingNumber value={n} locale={locale} placeholder={k.amount.replace(/\D/g, "")} /> : k.amount}
                  <span className="sr-only">{k.amount}</span>
                </p>
                <p className="mt-6 max-w-[24ch] text-xl font-bold leading-snug md:text-lg lg:text-[1.4rem]">{k.impact}</p>
              </motion.li>
            );
          })}
        </ul>
        <FadeUp className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
          <p className="text-xl font-bold">{t.donate.note}</p>
          <a
            href={PAYPAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 text-lg font-850 underline decoration-pkf-sky decoration-[3px] underline-offset-[6px] hover:decoration-pkf-navy"
          >
            {c.cta}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </FadeUp>
      </div>
    </section>
  );
}

/** Three ways to give, side by side on white, each under a thick colour bar that draws across when it comes into view. */
export function Ways() {
  const c = useInvolveCopy().donate;
  const reduce = useReducedMotion();
  const bar = (color: string, delay: number) => (
    <motion.span
      aria-hidden="true"
      className="block h-2 origin-left rounded-[2px]"
      style={{ background: color }}
      initial={reduce ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    />
  );

  return (
    <section className="border-t border-pkf-hair bg-white py-20 text-pkf-navy md:py-28">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker">{c.waysEyebrow}</p>
        </FadeUp>
        <RiseHeadline
          as="h2"
          className="display-lg mt-5"
          lines={[
            { className: "hl-light", segs: [{ text: c.ways1 }] },
            { className: "hl-heavy", segs: [{ text: c.ways2 }] },
          ]}
        />
        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-10">
          <FadeUp className="flex flex-col">
            {bar("#00a3e0", 0)}
            <h3 className="mt-6 text-2xl font-850">{c.online}</h3>
            <p className="mt-3 text-lg font-medium leading-relaxed">{c.onlineBody}</p>
            <div className="mt-7">
              <Magnetic>
                <a href={PAYPAL_URL} target="_blank" rel="noopener noreferrer" className="inv-btn-navy">
                  {c.cta}
                  <ArrowUpRight size={20} className="btn-arrow" aria-hidden="true" />
                </a>
              </Magnetic>
            </div>
          </FadeUp>
          <FadeUp delay={0.08} className="flex flex-col">
            {bar("#fdb813", 0.12)}
            <h3 className="mt-6 text-2xl font-850">{c.check}</h3>
            <p className="mt-3 text-lg font-medium leading-relaxed">{c.checkBody}</p>
            <address className="mt-5 border-s-[5px] border-pkf-gold ps-4 text-lg font-bold not-italic leading-snug">
              Te Amo PR
              <br />
              {c.address}
            </address>
          </FadeUp>
          <FadeUp delay={0.16} className="flex flex-col">
            {bar("#39b54a", 0.24)}
            <h3 className="mt-6 text-2xl font-850">{c.bank}</h3>
            <p className="mt-3 text-lg font-medium leading-relaxed">{c.bankBody}</p>
            <a
              href={`mailto:${EMAIL}`}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 self-start text-base font-850 underline decoration-pkf-sky decoration-[3px] underline-offset-[6px] [overflow-wrap:anywhere] hover:decoration-pkf-navy sm:text-lg"
            >
              <Mail size={18} className="shrink-0" aria-hidden="true" />
              {EMAIL}
            </a>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}

/** Who receives the gift: the nonprofit, the EIN, the parent organization's logo, where funds go and tax receipts. */
export function Trust() {
  const c = useInvolveCopy().donate;

  return (
    <section className="border-t border-pkf-hair bg-white py-20 text-pkf-navy md:py-28">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-14 lg:px-14">
        <div className="lg:col-span-6">
          <FadeUp>
            <p className="inv-kicker">{c.trustEyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h2"
            className="display-lg mt-5"
            lines={[
              { className: "hl-light", segs: [{ text: c.trust1 }] },
              { className: "hl-heavy", segs: [{ text: c.trust2 }] },
            ]}
          />
          <FadeUp delay={0.1}>
            <p className="lede mt-6 max-w-[56ch] font-medium">{c.trustBody}</p>
          </FadeUp>
          <FadeUp delay={0.15} className="mt-10 flex flex-wrap items-end gap-x-10 gap-y-6">
            <div>
              <p className="text-sm font-bold">{c.poweredBy}</p>
              <img src="/partners/nonprofits_te-amo-pr.png" alt="Te Amo PR" width={244} height={102} loading="lazy" decoding="async" className="mt-2 h-[72px] w-auto md:h-[84px]" />
            </div>
            <dl>
              <dt className="text-sm font-bold">{c.ein}</dt>
              <dd className="mt-1 text-3xl font-850 tracking-[-0.02em] tabular">66-0975633</dd>
            </dl>
          </FadeUp>
        </div>

        <FadeUp delay={0.1} className="lg:col-span-6">
          <div className="rounded-[8px] bg-pkf-gold p-7 md:p-10">
            <h3 className="text-2xl font-850">{c.fundsTitle}</h3>
            <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {c.funds.map((f) => (
                <li key={f} className="flex gap-3 text-lg font-bold leading-snug">
                  <span className="mt-[0.45em] h-2.5 w-2.5 shrink-0 bg-pkf-navy" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-8 border-t-[3px] border-pkf-navy pt-6">
              <h3 className="text-2xl font-850">{c.receiptsTitle}</h3>
              <p className="mt-3 text-lg font-semibold leading-relaxed">{c.receiptsBody}</p>
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  );
}

/** The close: a magenta band with a person to talk to (email and phone), and a gold ribbon closing its one loop in the open space on wide screens. */
export function Finale() {
  const c = useInvolveCopy().donate;

  return (
    <section className="relative isolate overflow-hidden bg-pkf-magenta text-white">
      <div className="pointer-events-none absolute inset-0 z-0 hidden lg:block">
        <SectionRibbon
          anchors={[pt(0.5, 1.12), pt(0.66, 0.78), loop(0.82, 0.42), pt(1.06, 0.2)]}
          tone="sun"
          wmin={60}
          wmax={78}
          tip={220}
          minScale={0.5}
          px={70}
          pxSmall={44}
          duration={2}
          delay={0.3}
        />
      </div>
      <div className="relative z-[1] mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28 lg:px-14">
        <div className="max-w-[720px]">
          <FadeUp>
            <p className="inv-kicker">{c.finaleEyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h2"
            className="display-lg mt-5"
            lines={[
              { className: "hl-light", segs: [{ text: c.finale1 }] },
              { className: "hl-heavy", segs: [{ text: c.finale2 }] },
            ]}
          />
          <FadeUp delay={0.1}>
            <p className="lede mt-6 font-medium" style={{ color: "inherit" }}>
              {c.finaleBody}
            </p>
          </FadeUp>
          <FadeUp delay={0.2} className="mt-9 flex flex-col items-start gap-4">
            <a href={`mailto:${EMAIL}`} className="inline-flex min-h-[44px] items-center gap-3 text-base font-850 underline decoration-white/60 decoration-[3px] underline-offset-[7px] hover:decoration-white sm:text-xl md:text-2xl">
              <Mail size={22} className="shrink-0" aria-hidden="true" />
              {EMAIL}
            </a>
            <a href="tel:+17877050778" className="inline-flex min-h-[44px] items-center gap-3 text-xl font-850 underline decoration-white/60 decoration-[3px] underline-offset-[7px] hover:decoration-white md:text-2xl">
              <Phone size={22} className="shrink-0" aria-hidden="true" />
              {PHONE}
            </a>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
