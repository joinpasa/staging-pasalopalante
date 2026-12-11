import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { SmoothScroll } from "@/lib/motion";
import { useScrollToHash } from "@/hooks/useScrollToHash";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import { useFashionCopy } from "@/components/redesign/fashion/copy";
import Curtain from "@/components/redesign/fashion/Curtain";
import Numbers from "@/components/redesign/fashion/Numbers";
import Fabric from "@/components/redesign/fashion/Fabric";
import Pillars from "@/components/redesign/fashion/Pillars";
import Ripple from "@/components/redesign/fashion/Ripple";
import Pledge from "@/components/redesign/fashion/Pledge";
import FrontRow from "@/components/redesign/fashion/FrontRow";
import { PassItOn, Together } from "@/components/redesign/fashion/Together";
import "@/components/redesign/meditation/meditation.css"; // the ribbon's band (Thread.tsx)
import "@/components/redesign/fashion/fashion.css";

/*
 * /fashion, "Kindness is fashionable": the pledge page for the fashion industry, in collaboration with LA Fashion
 * Closet. A pledge made here counts in the season's total and in fashion's own (the campaign_pledges migration), and
 * LA Fashion Closet follows theirs at /fashion/tracker. English and Spanish. Not linked from the site yet, and kept
 * out of search results until the two teams are ready to announce it.
 */
export default function FashionPage() {
  const m = useFashionCopy();
  useScrollToHash();
  useScrollTriggerRefresh();
  return (
    <SmoothScroll>
      <div className="fk-root min-h-screen bg-white [&_h2]:text-balance [&_h3]:text-balance">
        <SEO title={m.seoTitle} description={m.seoDesc} path="/fashion" siteUrl="https://passkindnessforward.com" image="https://passkindnessforward.com/fashion/share.jpg" noindex />
        <Navbar />
        <main>
          <Curtain />
          <Numbers />
          <Fabric />
          <Pillars />
          <Ripple />
          <Pledge />
          <FrontRow />
          <Together />
          <PassItOn />
        </main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}
