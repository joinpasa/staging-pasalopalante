import { Link } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import partnerPhoto from "@/assets/ambassador-leading.jpg";
import { useInvolveCopy } from "../copy";
import { WrappedPhoto } from "../ui";

/**
 * "Become a partner": a full magenta band in white type, one white button to the partner application, the email for
 * questions, and a real partner photo wrapped in a gold ribbon.
 */
export default function JoinBand() {
  const { t } = useLanguage();
  const tp = t.partnersPage;
  const c = useInvolveCopy().partners;

  return (
    <section id="join" className="relative isolate overflow-hidden bg-pkf-magenta text-white">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 py-20 md:px-10 md:py-24 lg:grid-cols-12 lg:gap-12 lg:px-14">
        <div className="relative z-[3] lg:col-span-7">
          <FadeUp>
            <p className="inv-kicker">{c.joinEyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h2"
            className="display-lg mt-5"
            lines={[
              { className: "hl-light", segs: [{ text: c.join1 }] },
              { className: "hl-heavy", segs: [{ text: c.join2 }] },
            ]}
          />
          <FadeUp delay={0.1}>
            <p className="lede mt-6 max-w-[52ch] font-medium" style={{ color: "inherit" }}>
              {tp.joinBody}
            </p>
          </FadeUp>
          <FadeUp delay={0.2} className="mt-9 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
            <Magnetic>
              <Link to="/partners/apply" className="inv-btn-white">
                {tp.becomePartner}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <div>
              <p className="text-sm font-bold">{tp.emailQuestion}</p>
              <a
                href="mailto:info@passkindnessforward.com"
                className="mt-1 inline-flex min-h-[44px] items-center gap-2 text-base font-850 underline decoration-white/60 decoration-[3px] underline-offset-[6px] hover:decoration-white sm:text-lg"
              >
                <Mail size={18} className="shrink-0" aria-hidden="true" />
                info@passkindnessforward.com
              </a>
            </div>
          </FadeUp>
        </div>
        <div className="relative z-[2] lg:col-span-5">
          <WrappedPhoto src={partnerPhoto} alt={c.joinPhotoAlt} aspect="4 / 5" position="50% 45%" tone="sun" className="max-w-[440px]" />
        </div>
      </div>
    </section>
  );
}
