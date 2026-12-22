import WhyStory from "./WhyStory";
import PledgeCounter from "./PledgeCounter";
import { MeditationReplay } from "./MeditationDay";
import OurVideos from "./OurVideos";
import RippleIdea from "./RippleIdea";
import JoinSteps from "./JoinSteps";
import FourWays from "./FourWays";
import LiveNumbers from "./LiveNumbers";
import ProofSection from "./ProofSection";
import RealStories from "./RealStories";
import ClosingCta from "./ClosingCta";
import { useHomeScrollSync } from "./motion";
import { ScrollTrigger } from "@/lib/motion";

// development only: lets the scroll-alignment harness read every trigger's start and end (stripped from builds)
if (import.meta.env.DEV && typeof window !== "undefined") (window as unknown as { __ST?: typeof ScrollTrigger }).__ST = ScrollTrigger;

// The globe (in the pledge counter) loads three.js only when its section comes near.

/**
 * Everything below the hero, loaded as one chunk after the first paint (see pages/Index.tsx). Go-live order (9 Dec
 * 2026, Chin: "start with a why"; 10 Dec, Simone: the big pledge counter with the globe comes first): the pledge
 * counter, the why story (connected, the reasons, kindness, Puerto Rico, the world), World
 * Meditation Day (the replay since 22 Dec), our films and posts (OurVideos, which replaced the world strip on 9 Dec), then "your turn": how to
 * join and the pledge form (follow and share first), four ways to take part, the live numbers, the ripple, proof, real stories, and the finale.
 *
 * Pinned sections are created in page order (the story first), which ScrollTrigger needs to place them right.
 */
export default function HomeSections() {
  // every scroll-linked part re-measured whenever the page changes height; #links and reloads land right
  useHomeScrollSync();
  return (
    <>
      {/* the world's kindness count, with the live globe and the big pledge button, right after the partner logos
          (Simone, 10 Dec 2026); the globe's own section further down is gone */}
      <PledgeCounter />
      <WhyStory />
      <MeditationReplay />
      <JoinSteps />
      <FourWays />
      <LiveNumbers />
      {/* Our films, real moments and posts (Simone, 9 Dec: "the side scrolling thing with our contents back"),
          in the old world strip's place, after the pledge ask rather than before it. */}
      <OurVideos />
      <RippleIdea />
      <ProofSection />
      <RealStories />
      <ClosingCta />
    </>
  );
}
