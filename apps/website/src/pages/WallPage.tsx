import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { SmoothScroll } from "@/lib/motion";
import WallOfKindness from "@/components/inspiration/WallOfKindness";
import WallHero from "@/components/redesign/story/wall/WallHero";

// /wall (Dec 2026 redesign): a white hero with real acts from Puerto Rico, then the live Wall of Kindness (same
// filters, hearts, translations and viewer as before, restyled in the brand colours).
export default function WallPage() {
  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO
          title="Wall of Kindness — Real Stories of Acts Creating Ripples | Kindness Forward"
          description="Read real acts of kindness shared by people around the world. Get inspired and add your own story to the global Wall of Kindness."
          path="/wall"
        />
        <Navbar />
        <main>
          <WallHero />
          <WallOfKindness />
        </main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}
