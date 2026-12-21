import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import { SmoothScroll } from "@/lib/motion";
import { useScrollToHash } from "@/hooks/useScrollToHash";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import { useMeditationCopy } from "@/components/redesign/meditation/copy";
import { EVENT_END, EVENT_START, PAGE_URL } from "@/components/redesign/meditation/config";
import MeditationHero from "@/components/redesign/meditation/MeditationHero";
import LiveStream, { useLiveOnTop } from "@/components/redesign/meditation/LiveStream";
import { WRAP } from "@/components/redesign/meditation/layout";
import Broadcast from "@/components/redesign/meditation/Broadcast";
import Welcome from "@/components/redesign/meditation/Welcome";
import Heartfulness from "@/components/redesign/meditation/Heartfulness";
import Coherence from "@/components/redesign/meditation/Coherence";
import FivePause from "@/components/redesign/meditation/FivePause";
import InTruthBlock from "@/components/redesign/meditation/InTruthBlock";
import WhenBlock from "@/components/redesign/meditation/WhenBlock";
import PreRegister from "@/components/redesign/meditation/PreRegister";
import Finale from "@/components/redesign/meditation/Finale";
import StickyRegister from "@/components/redesign/meditation/StickyRegister";
import "@/components/redesign/meditation/meditation.css";

/*
 * /meditation-day: World Meditation Day with Heartfulness, Monday 21 December 2026 (Chin's ask, 8 Dec; see
 * D:/PKF/website-golive/CHANGES.md item 2). English and Spanish through the language toggle. Version 2 (Simone, 10 Dec;
 * D:/PKF/website-golive/meditation-v2-copy.md): short sections in this order: hero, the broadcast with the counter,
 * everyone is welcome, the five-minute pause, Heartfulness, why a shared pause matters, IN TRUTH, when, the form and
 * the finale. One ribbon runs through all of them (Thread.tsx). Constants the team may change are in
 * components/redesign/meditation/config.ts.
 */
export default function MeditationDayPage() {
  const m = useMeditationCopy();
  useScrollToHash();
  useScrollTriggerRefresh();
  const liveOnTop = useLiveOnTop();
  const live = <LiveStream placement={liveOnTop ? "meditation_page_top" : "meditation_page"} top={liveOnTop} topPad="pt-[96px] md:pt-[104px]" wrapClassName={WRAP} signupHref="#register" />;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: "United Nations World Meditation Day with Heartfulness",
    description: m.seoDesc,
    startDate: new Date(EVENT_START).toISOString(),
    endDate: new Date(EVENT_END).toISOString(),
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    isAccessibleForFree: true,
    location: { "@type": "VirtualLocation", url: PAGE_URL },
    organizer: [
      { "@type": "Organization", name: "Heartfulness", url: "https://heartfulness.org" },
      { "@type": "Organization", name: "Kindness Forward", url: "https://passkindnessforward.com" },
    ],
    url: PAGE_URL,
  };

  return (
    <SmoothScroll>
      {/* md-root: lets meditation.css leave @te.amo_pr out of the shared footer on this page only (Simone, 10 Dec) */}
      <div className="md-root min-h-screen bg-white [&_h1]:text-balance [&_h2]:text-balance [&_h3]:text-balance">
        <SEO title={m.seoTitle} description={m.seoDesc} path="/meditation-day" schema={schema} />
        <Navbar />
        <main className="md-page">
          {liveOnTop && live}
          <MeditationHero />
          {!liveOnTop && live}
          <Broadcast />
          <Welcome />
          <FivePause />
          <Heartfulness />
          <Coherence />
          <InTruthBlock />
          <WhenBlock />
          <PreRegister />
          <Finale />
        </main>
        <Footer />
        <StickyRegister />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}
