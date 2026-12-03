import { lazy, Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import HomeHero from "@/components/home/HomeHero";
import { SmoothScroll } from "@/lib/motion";
import { useScrollToHash } from "@/hooks/useScrollToHash";

// Below the fold: one lazy chunk (the pledge form, photo grids and motion), so the hero paints first.
const HomeSections = lazy(() => import("@/components/home/HomeSections"));

/**
 * Homepage, Dec 2026 redesign (local only): hero, the idea, how to join, four ways to take part, proof, the map,
 * real stories, one closing call to action. Anchors other pages link to are kept: #join, #how-it-works,
 * #get-involved-inline, #proof and #story.
 */
const Index = () => {
  useScrollToHash();
  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white">
        <SEO
          title="Kindness Forward — Sparking 1 Billion Acts of Kindness Worldwide"
          description="Join Pásalo Pa'lante, a global kindness movement by Te Amo PR. Commit, share, and ripple 1 billion acts of kindness from Nov 1 to Jan 31."
          path="/"
        />
        <Navbar />
        <main>
          <HomeHero />
          <Suspense fallback={<div className="min-h-screen bg-pkf-sky-wash" />}>
            <HomeSections />
          </Suspense>
        </main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
};

export default Index;
