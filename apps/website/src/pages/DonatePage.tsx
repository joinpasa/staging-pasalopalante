import SEO from "@/components/SEO";
import { InvolveShell } from "@/components/redesign/involve/ui";
import DonateHero from "@/components/redesign/involve/donate/DonateHero";
import { Finale, Impact, Trust, Ways } from "@/components/redesign/involve/donate/DonateBody";

/**
 * /donate: warm and plain about money. A white hero with the PayPal button, what $25, $100 and $500 do (the site's
 * own figures) as colour cards, the three ways to give (online, check, bank transfer or sponsorship), who receives the
 * gift (Te Amo PR, 501(c)(3), EIN, receipts, where funds go), and a person to talk to.
 */
const DonatePage = () => (
  <InvolveShell>
    <SEO
      title="Donate — Fund the Global Kindness Movement | Kindness Forward"
      description="Support Pásalo Pa'lante with a tax-deductible donation through Te Amo PR, a U.S. 501(c)(3) nonprofit (EIN 66-0975633). Every gift fuels acts of kindness worldwide."
      path="/donate"
    />
    <DonateHero />
    <Impact />
    <Ways />
    <Trust />
    <Finale />
  </InvolveShell>
);

export default DonatePage;
