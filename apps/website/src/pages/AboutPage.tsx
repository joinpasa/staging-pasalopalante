import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { SmoothScroll } from "@/lib/motion";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import { useScrollToHash } from "@/hooks/useScrollToHash";
import { useStoryCopy } from "@/components/redesign/story/copy";
import AboutHero from "@/components/redesign/story/about/AboutHero";
import AboutMission from "@/components/redesign/story/about/AboutMission";
import AboutChapters from "@/components/redesign/story/about/AboutChapters";
import PeopleCarousel from "@/components/redesign/story/about/PeopleCarousel";
import AboutSeason from "@/components/redesign/story/about/AboutSeason";
import AboutFinale from "@/components/redesign/story/about/AboutFinale";
import AboutFacts from "@/components/redesign/story/about/AboutFacts";

// /about: the story page (Dec 2026 redesign). Why we exist and our names, the Puerto Rico origin in four chapters, the
// people, this season and who is with us, the live pledge count and the organisation behind it.
// No page-specific `schema` prop here: the site-wide Organization @graph in index.html
// already declares Pásalo Pa'lante (areaServed Puerto Rico, Te Amo PR as parentOrganization) with a stable @id.
export default function AboutPage() {
  const s = useStoryCopy();
  useScrollTriggerRefresh();
  // links straight to a chapter (/about#chapter-3) land on it once the page has loaded
  useScrollToHash();

  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO title={s.about.seoTitle} description={s.about.seoDesc} path="/about" />
        <Navbar />
        <main>
          <AboutHero />
          <AboutMission />
          <AboutChapters />
          <PeopleCarousel />
          <AboutSeason />
          <AboutFinale />
          <AboutFacts />
        </main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}
