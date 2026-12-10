import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { usePledgeTotal } from "@/components/home/data";
import { useAmbassadors } from "@/hooks/useAmbassadors";
import { usePartnerDirectory } from "@/hooks/usePartnerDirectory";
import { AUDIENCES, type AudienceKey } from "../audiences";
import { useInvolveCopy } from "../copy";
import { InvolveShell } from "../ui";
import AudienceHero, { type HeroSticker } from "./AudienceHero";
import StepsRibbon from "./StepsRibbon";
import FormSection from "./FormSection";
import { CrestWall, LogoWall } from "./Proof";
import OtherDoors from "./OtherDoors";
import AmbassadorCount from "./AmbassadorCount";
import RequestBand, { REQUEST_PATH } from "../request/RequestBand";

type FormKeys = {
  seoTitle: string;
  seoDescription: string;
  heading: string;
  body: string;
  formTitle: string;
};

/**
 * One template for the five audience pages and the partner application: hero on the audience's colour, three steps
 * on a ribbon, the form on the colour field, real proof (logos, crests or the live ambassador count), then the
 * other doors. Each page passes only its key; colour, photo, ribbon, form and proof come from audiences.ts.
 */
export default function AudiencePage({ audience }: { audience: AudienceKey }) {
  const { t, lang } = useLanguage();
  const copy = useInvolveCopy();
  const a = AUDIENCES[audience];
  const ac = copy.audiences[audience];
  const f = t.getInvolvedForms;
  const locale = lang === "es" ? "es-PR" : "en-US";
  const fmt = (n: number) => new Intl.NumberFormat(locale).format(n);
  const { data: pledged } = usePledgeTotal();
  const { data: ambassadors } = useAmbassadors();
  const { data: partners } = usePartnerDirectory();

  const k: FormKeys = {
    schools: { seoTitle: f.schoolsSeoTitle, seoDescription: f.schoolsSeoDescription, heading: f.schoolsHeading, body: f.schoolsBody, formTitle: f.schoolsFormTitle },
    nonprofits: { seoTitle: f.nonprofitsSeoTitle, seoDescription: f.nonprofitsSeoDescription, heading: f.nonprofitsHeading, body: f.nonprofitsBody, formTitle: f.nonprofitsFormTitle },
    ambassadors: { seoTitle: f.ambassadorsSeoTitle, seoDescription: f.ambassadorsSeoDescription, heading: f.ambassadorsHeading, body: f.ambassadorsBody, formTitle: f.ambassadorsFormTitle },
    municipalities: { seoTitle: f.municipalitiesSeoTitle, seoDescription: f.municipalitiesSeoDescription, heading: f.municipalitiesHeading, body: f.municipalitiesBody, formTitle: f.municipalitiesFormTitle },
    companies: { seoTitle: f.companiesSeoTitle, seoDescription: f.companiesSeoDescription, heading: f.companiesHeading, body: f.companiesBody, formTitle: f.companiesFormTitle },
    partners: { seoTitle: f.partnersSeoTitle, seoDescription: f.partnersSeoDescription, heading: f.partnersHeading, body: f.partnersBody, formTitle: f.partnersFormTitle },
  }[audience];

  // one real figure on the photo: the ones the site already uses, or live counts
  const sticker = useMemo<HeroSticker | undefined>(() => {
    const es = lang === "es";
    switch (audience) {
      case "schools":
        return { value: "270,000+", label: es ? "estudiantes y educadores en 2025" : "students and educators in 2025" };
      case "municipalities":
        return { value: "78", label: es ? "municipios, toda la isla, en 2025" : "municipalities, the whole island, in 2025" };
      case "ambassadors":
        return ambassadors?.length ? { value: `${fmt(ambassadors.length)}+`, label: t.leadTheWave.statLabel } : undefined;
      case "partners": {
        const n = partners?.length ?? 0;
        return n ? { value: fmt(n), label: copy.partners.statPartners } : undefined;
      }
      default:
        return pledged ? { value: fmt(pledged), label: copy.common.pledgedLabel } : undefined;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audience, lang, ambassadors, partners, pledged]);

  const secondary =
    audience === "companies"
      ? { src: "/involve/img/companies-2-700.webp", alt: lang === "es" ? "Dos colegas conversando en una oficina" : "Two colleagues talking in a bright office", position: "50% 40%" }
      : undefined;

  return (
    <InvolveShell>
      <SEO title={k.seoTitle} description={k.seoDescription} path={a.path} />
      <AudienceHero
        a={a}
        label={ac.label}
        line1={ac.line1}
        line2={ac.line2}
        body={k.body}
        alt={ac.alt}
        sticker={sticker}
        secondary={secondary}
        videoLabel={"videoLabel" in ac ? (ac as { videoLabel: string }).videoLabel : undefined}
        aside={
          audience === "ambassadors" ? (
            <Link to={REQUEST_PATH} className="link-draw mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-[0.98rem]">
              {copy.ambassadorRequest.heroLink}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : undefined
        }
      />
      <StepsRibbon
        kicker={copy.common.howItWorks}
        line1={ac.stepsLine1}
        line2={ac.stepsLine2}
        steps={ac.steps as [string, string][]}
        tone={a.stepsRibbon}
        accent={a.color}
      />
      <FormSection a={a} heading={ac.formHeading} gets={ac.gets} formTitle={k.formTitle} />
      {audience === "municipalities" ? (
        <CrestWall heading={ac.proof} color={a.color} ink={a.ink} />
      ) : audience === "ambassadors" ? (
        <>
          <AmbassadorCount />
          <RequestBand />
        </>
      ) : (
        a.groups && <LogoWall groups={a.groups} heading={ac.proof} color={a.color} ink={a.ink} />
      )}
      <OtherDoors current={audience} />
    </InvolveShell>
  );
}
