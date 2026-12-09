import { Link } from "react-router-dom";
import { ArrowRight, ArrowUp, Instagram } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import RollingNumber from "@/components/brand/RollingNumber";
import { usePledgeTotal } from "@/components/home/data";
import { useInvolveCopy } from "../copy";
import { HANDLES } from "../ui";

/**
 * "Not sure yet? Start small.": the team's order of calls to action (join and follow, register your pledge, then
 * amplify), on a full colour field, with the live count of acts pledged rolling up in the middle step. On the hub the
 * last step scrolls back up to the four ways; elsewhere it links to the hub.
 */
export default function StartSmall({
  eyebrow,
  line1,
  line2,
  amplifyTo,
  className = "bg-pkf-sky",
}: {
  eyebrow?: string;
  line1?: string;
  line2?: string;
  /** a route to link the "amplify" step to; leave out on the hub, where it scrolls to the four ways */
  amplifyTo?: string;
  className?: string;
} = {}) {
  const { t, lang } = useLanguage();
  const c = useInvolveCopy();
  const h = c.hub;
  const { data: pledged } = usePledgeTotal();
  const locale = lang === "es" ? "es-PR" : "en-US";

  return (
    <section className={`relative overflow-hidden py-20 text-pkf-navy md:py-28 ${className}`}>
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <FadeUp>
          <p className="inv-kicker">{eyebrow ?? h.startEyebrow}</p>
        </FadeUp>
        <RiseHeadline
          className="inv-big mt-5"
          lines={[
            { className: "hl-light", segs: [{ text: line1 ?? h.start1 }] },
            { className: "hl-heavy", segs: [{ text: line2 ?? h.start2 }] },
          ]}
        />

        <ol className="mt-14 grid grid-cols-1 gap-12 border-t-[3px] border-pkf-navy pt-10 lg:grid-cols-3 lg:gap-10">
          <FadeUp as="li" className="flex flex-col">
            <span className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-white text-2xl font-850">1</span>
            <h3 className="mt-5 text-2xl font-850 leading-tight">{h.startSteps[0]}</h3>
            <p className="mt-2 font-semibold">{h.followBody}</p>
            <ul className="mt-4 max-w-[480px] space-y-2">
              {HANDLES.map((x) => (
                <li key={x.handle}>
                  <a
                    href={x.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-[4px] bg-white px-4 py-3 font-extrabold transition-transform duration-300 ease-out-soft hover:translate-x-1"
                  >
                    <Instagram size={20} className="shrink-0 text-pkf-magenta" aria-hidden="true" />
                    <span className="flex-1">{x.handle}</span>
                    <span className="text-end text-sm font-semibold leading-tight">{x.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </FadeUp>

          <FadeUp as="li" delay={0.08} className="flex flex-col">
            <span className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-white text-2xl font-850">2</span>
            <h3 className="mt-5 text-2xl font-850 leading-tight">{h.startSteps[1]}</h3>
            <p className="mt-2 font-semibold">{h.pledgeBody}</p>
            <p className="mt-5 font-850 leading-none tracking-[-0.03em]" style={{ fontSize: "clamp(2.2rem, 1.4rem + 2vw, 3.4rem)" }}>
              <RollingNumber value={pledged} locale={locale} placeholder="39,000,000" />
            </p>
            <p className="mt-2 text-sm font-bold">{c.common.pledgedLabel}</p>
            <div className="mt-6">
              <Magnetic>
                <Link to="/commit" className="inv-btn-navy">
                  {h.pledgeCta}
                  <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                </Link>
              </Magnetic>
            </div>
          </FadeUp>

          <FadeUp as="li" delay={0.16} className="flex flex-col">
            <span className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-white text-2xl font-850">3</span>
            <h3 className="mt-5 text-2xl font-850 leading-tight">{h.startSteps[2]}</h3>
            <p className="mt-2 font-semibold">{amplifyTo ? h.amplifyBodyLink : h.amplifyBody}</p>
            {amplifyTo ? (
              <Link to={amplifyTo} className="inv-btn-white mt-6 self-start">
                {h.amplifyCtaLink}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </Link>
            ) : (
              <button type="button" onClick={() => smoothScrollTo("way-individuals")} className="inv-btn-white mt-6 self-start">
                {h.amplifyCta}
                <ArrowUp size={20} aria-hidden="true" />
              </button>
            )}
          </FadeUp>
        </ol>

        <FadeUp className="mt-16 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-pkf-navy/30 pt-8">
          <p className="text-lg font-bold">{h.donateLead}</p>
          <Link to="/donate" className="inline-flex min-h-[44px] items-center gap-2 text-lg font-850 underline decoration-[3px] underline-offset-[6px] hover:decoration-white">
            {t.getInvolvedPage.supportCta}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}
