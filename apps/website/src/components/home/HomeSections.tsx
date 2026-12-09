import { lazy, Suspense } from "react";
import WhyStory from "./WhyStory";
import { MeditationDayCta } from "./MeditationDay";
import WorldStrip from "./WorldStrip";
import RippleIdea from "./RippleIdea";
import JoinSteps from "./JoinSteps";
import FourWays from "./FourWays";
import LiveNumbers from "./LiveNumbers";
import ProofSection from "./ProofSection";
import RealStories from "./RealStories";
import ClosingCta from "./ClosingCta";
import { useScrollTriggerRefresh } from "./motion";

// The globe section gets its own chunk; three.js itself only loads when the section comes near.
const WaveMap = lazy(() => import("./WaveMap"));

/**
 * Everything below the hero, loaded as one chunk after the first paint (see pages/Index.tsx). Go-live order (9 Dec
 * 2026, Chin: "start with a why"): the why story (connected, the reasons, kindness, Puerto Rico, the world), World
 * Meditation Day, then "your turn": how to join and the pledge form (follow and share first), four ways to take
 * part, the live numbers, the globe with the latest pledges, the world strip (real footage and the film), the
 * ripple, proof, real stories, and the finale.
 *
 * Pinned sections are created in page order (the story first), which ScrollTrigger needs to place them right.
 */
export default function HomeSections() {
  useScrollTriggerRefresh();
  return (
    <>
      <WhyStory />
      <MeditationDayCta />
      <JoinSteps />
      <FourWays />
      <LiveNumbers />
      <Suspense fallback={<div className="min-h-[900px] bg-pkf-gold" />}>
        <WaveMap />
      </Suspense>
      <WorldStrip />
      <RippleIdea />
      <ProofSection />
      <RealStories />
      <ClosingCta />
    </>
  );
}
