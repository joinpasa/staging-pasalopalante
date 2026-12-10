import { ArrowUpRight, Lock } from "lucide-react";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";
import { WrappedPhoto } from "../ui";

export const PAYPAL_URL = "https://www.paypal.com/ncp/payment/LQT3G3GLS8SWS";

/**
 * Donate hero, on white: a warm two-weight headline, one paragraph (who receives the gift and that it is
 * tax-deductible), the PayPal button with a plain security note, and a real photo of a kindness card being handed
 * over at a community lunch, on a magenta block with a gold ribbon around it.
 */
export default function DonateHero() {
  const c = useInvolveCopy().donate;

  return (
    <section className="relative isolate overflow-hidden bg-white text-pkf-navy">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 pb-16 pt-10 md:px-10 md:pb-20 md:pt-14 lg:min-h-[calc(92svh-72px)] lg:grid-cols-12 lg:gap-10 lg:px-14 lg:py-14">
        <div className="relative z-[3] lg:col-span-7">
          <FadeUp>
            <p className="inv-kicker">{c.eyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h1"
            play="load"
            delay={0.1}
            className="display-hero mt-6"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <FadeUp delay={0.45}>
            <p className="lede mt-7 max-w-[54ch] font-medium">{c.heroBody}</p>
          </FadeUp>
          <FadeUp delay={0.6} className="mt-9">
            <Magnetic>
              <a href={PAYPAL_URL} target="_blank" rel="noopener noreferrer" className="inv-btn-navy">
                {c.cta}
                <ArrowUpRight size={20} className="btn-arrow" aria-hidden="true" />
              </a>
            </Magnetic>
            <p className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <Lock size={15} className="shrink-0 text-pkf-sky" aria-hidden="true" />
              {c.secure}
            </p>
          </FadeUp>
        </div>
        <div className="relative z-[2] lg:col-span-5">
          <WrappedPhoto
            src="/involve/img/meal-card-800.webp"
            srcSet="/involve/img/meal-card-800.webp 800w, /involve/img/meal-card-1400.webp 1400w"
            sizes="(min-width: 1024px) 500px, 92vw"
            alt={c.photoAlt}
            aspect="4 / 5"
            position="30% 50%"
            tone="sun"
            play="load"
            eager
            block="#d81b60"
            className="max-w-[500px]"
          />
        </div>
      </div>
    </section>
  );
}
