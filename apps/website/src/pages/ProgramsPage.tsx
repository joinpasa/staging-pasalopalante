import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { InvolveShell } from "@/components/redesign/involve/ui";
import { useInvolveCopy } from "@/components/redesign/involve/copy";
import ProgramsHero from "@/components/redesign/involve/programs/ProgramsHero";
import Season from "@/components/redesign/involve/programs/Season";
import ProgramList from "@/components/redesign/involve/programs/ProgramList";
import StartSmall from "@/components/redesign/involve/hub/StartSmall";

/**
 * /programs: how the movement works. A white hero with a real clip, the Global Kindness Season as a 92-day bar on
 * gold (filled to today), the six programs with a photo frame that changes as they scroll past, and the team's
 * order of first steps on sky.
 */
export default function ProgramsPage() {
  const { lang } = useLanguage();
  const c = useInvolveCopy().programs;
  const isEs = lang === "es";
  const t = (en: string, es: string) => (isEs ? es : en);

  return (
    <InvolveShell>
      <SEO
        title={t("Programs & How It Works — Kindness Forward", "Programas y Cómo Funciona — Kindness Forward")}
        description={t(
          "Pledges, volunteers, ambassadors, schools, partners, and kindness acts — how Pásalo Pa'lante and Te Amo PR mobilize a global kindness movement.",
          "Compromisos, voluntarios, embajadores, escuelas, socios y actos de bondad — cómo Pásalo Pa'lante y Te Amo PR movilizan un movimiento global de bondad.",
        )}
        path="/programs"
      />
      <ProgramsHero />
      <Season />
      <ProgramList />
      <StartSmall eyebrow={c.closingEyebrow} line1={c.closing1} line2={c.closing2} amplifyTo="/get-involved" />
    </InvolveShell>
  );
}
