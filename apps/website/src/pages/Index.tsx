import { lazy, Suspense, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import HomeHero from "@/components/home/HomeHero";
import { SmoothScroll } from "@/lib/motion";
import { useLanguage } from "@shared/contexts/LanguageContext";

// Below the fold: one lazy chunk (the pledge form, photo grids and motion), so the hero paints first.
const loadSections = () => import("@/components/home/HomeSections");
const HomeSections = lazy(loadSections);

/**
 * (11 Dec 2026, Simone: "make it less laggy but nothing changes") The sections below the hero are fetched straight
 * away but put on the page only once the hero's photo is decoded and painted: setting them up is a second or so of
 * work on a slower phone, and it used to land just before the photo, which then faded in late. Never later than 2.5 s,
 * and at once when the address has a #link (the sections are needed to scroll to it).
 */
function useSectionsAfterHeroPhoto(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void loadSections();
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      // two frames: the photo's first frame is on screen before the sections arrive
      requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    };
    const timer = window.setTimeout(go, 2500);
    const img = document.querySelector<HTMLImageElement>("[data-hero-photo] img");
    if (window.location.hash || !img || typeof img.decode !== "function") go();
    else img.decode().then(go, go);
    return () => {
      done = true;
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

/**
 * Homepage, Dec 2026 redesign (local only; go-live round 9 Dec): the hero, the "why"
 * story, the World Meditation Day replay, how to join, four ways to take part, live numbers, the globe with the latest pledges,
 * the world strip, the idea, proof, real stories, one closing call to action. Anchors other pages link to are kept:
 * #join, #how-it-works, #get-involved-inline, #proof and #story. A #link is followed by the sections themselves
 * (useHomeScrollSync in HomeSections), once they have loaded and been measured.
 */
const Index = () => {
  const sectionsReady = useSectionsAfterHeroPhoto();
  const es = useLanguage().lang === "es";
  const placeholder = <div className="min-h-screen bg-pkf-sky-wash" />;
  return (
    <SmoothScroll>
      <div className="min-h-screen bg-white">
        <SEO
          title={es ? "Pásalo Pa'lante | Un poco de bondad puede cambiar tu día" : "Kindness Forward | A little kindness can change your day"}
          description={
            es
              ? "Un pequeño acto de bondad puede cambiar tu día y el de alguien más. Encuentra la idea de hoy y haz tu promesa hasta el 31 de enero para inspirar mil millones de actos de bondad."
              : "A small act of kindness can change your day, and someone else's. Find today's kind idea, and pledge by January 31 to help inspire 1 billion acts of kindness."
          }
          path="/"
        />
        <Navbar />
        {/* the navbar is fixed (72 px); the hero sits right under it */}
        <main className="pt-[72px]">
          <HomeHero />
          {sectionsReady ? (
            <Suspense fallback={placeholder}>
              <HomeSections />
            </Suspense>
          ) : (
            placeholder
          )}
        </main>
        <Footer />
        {/* back to the top: on a computer only here. On a phone the button sat over the pledge form, the story and the
            ripple the whole way down, and a phone has its own quick way back up (and the navbar returns on any scroll up) */}
        <div className="hidden lg:block">
          <ScrollToTop />
        </div>
      </div>
    </SmoothScroll>
  );
};

export default Index;
