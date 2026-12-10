import SEO from "@/components/SEO";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { InvolveShell } from "@/components/redesign/involve/ui";
import HubHero from "@/components/redesign/involve/hub/HubHero";
import WayStack from "@/components/redesign/involve/hub/WayStack";
import Doors from "@/components/redesign/involve/hub/Doors";
import StartSmall from "@/components/redesign/involve/hub/StartSmall";

/**
 * Get Involved hub (Dec 2026 redesign, local only): a gold hero with real people set into the headline, the four
 * ways to take part as big stacking photo cards, five doors for organizations, then the team's order of calls to
 * action on a sky field.
 */
export default function GetInvolvedPage() {
  const { t } = useLanguage();
  const p = t.getInvolvedPage;

  return (
    <InvolveShell>
      <SEO title={p.seoTitle} description={p.seoDescription} path="/get-involved" />
      <HubHero />
      <WayStack />
      <Doors />
      <StartSmall />
    </InvolveShell>
  );
}
