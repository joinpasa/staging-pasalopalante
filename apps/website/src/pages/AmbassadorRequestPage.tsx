import SEO from "@/components/SEO";
import ambassadorsPhoto from "@/assets/home/way-ambassadors.webp";
import { useInvolveCopy } from "@/components/redesign/involve/copy";
import { InvolveShell } from "@/components/redesign/involve/ui";
import AudienceHero from "@/components/redesign/involve/audience/AudienceHero";
import { NotYetBand, RequestSection } from "@/components/redesign/involve/request/RequestSection";
import { REQUEST_PATH } from "@/components/redesign/involve/request/RequestBand";

/**
 * /ambassadors/request (Edith, 9 Dec 2026): a page just for ambassadors to send the team a feature request, a
 * suggestion, a question or anything else. Same family as the ambassador page (gold, real photo, sky ribbon); each
 * request is saved and emailed to the team inbox by the ambassador-request edge function. Kept out of search
 * engines: it is linked from the ambassador page for people who already lead with us.
 */
export default function AmbassadorRequestPage() {
  const c = useInvolveCopy().ambassadorRequest;

  return (
    <InvolveShell>
      <SEO title={c.seoTitle} description={c.seoDescription} path={REQUEST_PATH} noindex />
      <AudienceHero
        a={{ color: "#fdb813", ink: "navy", ribbon: "sky", photo: { src: ambassadorsPhoto, position: "50% 45%", aspect: "5 / 4" } }}
        label={c.label}
        line1={c.line1}
        line2={c.line2}
        body={c.body}
        alt={c.alt}
        back={{ to: "/get-involved/ambassadors", label: c.back }}
        cta={c.cta}
      />
      <RequestSection />
      <NotYetBand />
    </InvolveShell>
  );
}
