import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight } from "lucide-react";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";
import { WrappedPhoto } from "../ui";
import groupPhoto from "@/assets/home/story-07.webp";

/**
 * Programs hero, on white: the two-weight headline, the one-paragraph who-we-are line (with the EIN the old page
 * carried), the pledge button, and a real photo of volunteers together on a green block with a sky ribbon around it.
 */
export default function ProgramsHero() {
  const c = useInvolveCopy().programs;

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
          <FadeUp delay={0.6} className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Magnetic>
              <Link to="/commit" className="inv-btn-navy">
                {c.heroCta}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <button
              type="button"
              onClick={() => smoothScrollTo("programs")}
              className="inline-flex min-h-[44px] items-center gap-2 text-base font-850 underline decoration-pkf-sky decoration-[3px] underline-offset-[6px] hover:decoration-pkf-navy"
            >
              {c.heroLink}
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          </FadeUp>
        </div>
        <div className="relative z-[2] lg:col-span-5">
          <WrappedPhoto
            src={groupPhoto}
            alt={c.heroAlt}
            aspect="4 / 5"
            position="50% 40%"
            eager
            tone="sunset"
            play="load"
            block="#39b54a"
            className="max-w-[500px]"
          />
        </div>
      </div>
    </section>
  );
}
