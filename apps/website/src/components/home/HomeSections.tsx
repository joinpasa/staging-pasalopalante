import { lazy, Suspense } from "react";
import WorldStrip from "./WorldStrip";
import RippleIdea from "./RippleIdea";
import JoinSteps from "./JoinSteps";
import FourWays from "./FourWays";
import ProofSection from "./ProofSection";
import RealStories from "./RealStories";
import ClosingCta from "./ClosingCta";
import { useScrollTriggerRefresh } from "./motion";

// The globe section gets its own chunk; three.js itself only loads when the section comes near.
const WaveMap = lazy(() => import("./WaveMap"));

/**
 * Everything below the hero, loaded as one chunk after the first paint (see pages/Index.tsx): the world strip
 * (real footage and the film), the ripple, how to join and the pledge form, four ways to take part, proof, the
 * globe, real stories, and the finale.
 */
export default function HomeSections() {
  useScrollTriggerRefresh();
  return (
    <>
      <WorldStrip />
      <RippleIdea />
      <JoinSteps />
      <FourWays />
      <ProofSection />
      <Suspense fallback={<div className="min-h-[900px] bg-pkf-gold" />}>
        <WaveMap />
      </Suspense>
      <RealStories />
      <ClosingCta />
    </>
  );
}
