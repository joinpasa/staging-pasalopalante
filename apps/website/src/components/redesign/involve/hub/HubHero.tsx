import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { FadeUp, Magnetic } from "@/components/home/motion";
import waterPhoto from "@/assets/trail2-kindness-water-delivery.jpg";
import carePhoto from "@/assets/community-5.jpg";
import { useInvolveCopy } from "../copy";
import { MediaHeadline, WrappedPhoto } from "../ui";

// look B's satin ribbon round the hero photo (RIBBON_LOOK in lib/ribbon.ts; ignored in look A): one visible twist as it
// crosses the photo's lower corner (clear of the faces), with a light shadow under it on the photo
const HERO_SATIN = { twists: [0.17], twistLength: 2.6 };

/**
 * Get Involved hero, on white: a two-weight headline with real people set between the words (a photo and a short
 * clip from Puerto Rico grow open once the words are up), one short paragraph, one button down to the four ways, and
 * a big real photo on a gold block with a sky ribbon wrapped around it.
 */
export default function HubHero() {
  const c = useInvolveCopy();
  const h = c.hub;

  return (
    <section className="relative isolate overflow-hidden bg-white text-pkf-navy" aria-labelledby="hub-title">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 pb-16 pt-10 md:px-10 md:pb-20 md:pt-14 lg:min-h-[calc(92svh-72px)] lg:grid-cols-12 lg:gap-8 lg:px-14 lg:py-14">
        <div className="relative z-[3] lg:col-span-7">
          <FadeUp>
            <p className="inv-kicker">{h.eyebrow}</p>
          </FadeUp>
          <MediaHeadline
            className="inv-hero-head mt-6 md:mt-8"
            lines={[
              {
                className: "hl-light",
                parts: [h.line1a, { chip: { kind: "img", src: waterPhoto, alt: h.chipAlt[0], position: "50% 40%" } }, h.line1b],
              },
              {
                className: "hl-heavy",
                parts: [h.line2a, { chip: { kind: "video", name: "guitar", alt: h.chipAlt[1] }, wide: true }, h.line2b],
              },
            ]}
          />
          <span id="hub-title" className="sr-only">
            {h.line1a} {h.line1b} {h.line2a} {h.line2b}
          </span>
          <FadeUp delay={0.8}>
            <p className="lede mt-8 max-w-[52ch] font-medium">{h.heroBody}</p>
          </FadeUp>
          <FadeUp delay={0.95} className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <button type="button" onClick={() => smoothScrollTo("way-individuals")} className="inv-btn-navy">
                {h.heroCta}
                <ArrowDown size={20} className="btn-arrow" aria-hidden="true" />
              </button>
            </Magnetic>
            <Link to="/commit" className="inline-flex min-h-[44px] items-center gap-2 text-base font-850 underline decoration-pkf-sky decoration-[3px] underline-offset-[6px] hover:decoration-pkf-navy">
              {h.pledgeCta}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </FadeUp>
        </div>

        <div className="relative z-[2] lg:col-span-5">
          <WrappedPhoto src={carePhoto} alt={h.heroAlt} aspect="4 / 5" position="58% 35%" tone="sky" play="load" eager block="#fdb813" satin={HERO_SATIN} className="max-w-[500px]" />
        </div>
      </div>
    </section>
  );
}
