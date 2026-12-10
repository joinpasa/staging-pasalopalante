import SEO from "@/components/SEO";
import { usePartnerDirectory } from "@/hooks/usePartnerDirectory";
import { InvolveShell } from "@/components/redesign/involve/ui";
import PartnersHero from "@/components/redesign/involve/partners/PartnersHero";
import StrategicPartners from "@/components/redesign/involve/partners/StrategicPartners";
import InAction from "@/components/redesign/involve/partners/InAction";
import Directory from "@/components/redesign/involve/partners/Directory";
import JoinBand from "@/components/redesign/involve/partners/JoinBand";

/**
 * /partners: the coalition. A sky hero with drifting columns of real partner logos and two live numbers, a strip of
 * real moments with partners, the full directory (search, featured row, organizations then towns, all as before),
 * then the magenta "become a partner" band.
 */
export default function PartnersPage() {
  const { data: entries, isLoading } = usePartnerDirectory();

  return (
    <InvolveShell>
      <SEO
        title="Our Partners — Kindness Forward"
        description="Meet the businesses, media, governments, nonprofits, and educators powering Pásalo Pa'lante and the global kindness movement."
        path="/partners"
      />
      <PartnersHero partners={entries ?? []} loading={isLoading} />
      <StrategicPartners />
      <InAction />
      <Directory entries={entries} isLoading={isLoading} />
      <JoinBand />
    </InvolveShell>
  );
}
