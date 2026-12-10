import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { SmoothScroll } from "@/lib/motion";
import KindnessIdeas from "@/components/inspiration/KindnessIdeas";
import VolunteerDirectory from "@/components/inspiration/VolunteerDirectory";
import IdeasHero from "@/components/redesign/story/ideas/IdeasHero";

// /ideas (Dec 2026 redesign): a white hero with real acts from Puerto Rico, the ideas by way of giving (each way in its
// own colour, the same share flow as before) and the volunteer directories on a sky field. The section ids stay the
// same, since the navigation's jump bar (SubNav) points at them.
export default function IdeasPage() {
  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO
          title="Kindness Ideas — Kindness Forward"
          description="Browse curated kindness ideas you can do today — at home, with strangers, online, or in your community. Pick one and pass it on."
          path="/ideas"
        />
        <Navbar />
        <main>
          <IdeasHero />
          <KindnessIdeas />
          <section id="volunteer" className="scroll-mt-28">
            <VolunteerDirectory />
          </section>
        </main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}
