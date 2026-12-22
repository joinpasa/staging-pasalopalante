import { useRef } from "react";
import { ExternalLink } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { trackEvent } from "@/lib/analytics";
import { REPLAY, REPLAY_URL } from "./config";
import { useMeditationCopy } from "./copy";
import { FollowChips } from "./MeditationHero";
import ReplayPlayer from "./ReplayPlayer";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 2. The replay (22 Dec 2026), in the place where the broadcast was announced before the day (Broadcast.tsx). The
 * section keeps the #watch-live address our 21 December emails and messages may point to.
 */
export default function Replay() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });
  return (
    <section id="watch-live" className="relative scroll-mt-20 md-sec bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        <motion.p {...fade()} className="tag-bar tag-bar--gold text-base font-extrabold md:text-lg">
          {m.replay.kicker}
        </motion.p>
        <RiseHeadline className="display-lg mt-4 text-pkf-navy" lines={[{ segs: [{ text: m.replay.h2, className: "hl-heavy" }] }]} />
        <motion.p {...fade(0.08)} className="lede mt-5 max-w-[44rem] font-medium">
          {m.replay.body}
        </motion.p>
        <ReplayPlayer placement="meditation_page" className="mt-8 max-w-[1040px]" />
        <div className="mt-6 flex max-w-[1040px] flex-col items-start gap-x-8 gap-y-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <a
            href={REPLAY_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("watch_on_youtube_click", { placement: "meditation_page_replay", video_id: REPLAY.id })}
            className="inline-flex min-h-11 items-center gap-1.5 font-bold text-pkf-magenta underline decoration-2 underline-offset-4 hover:text-pkf-navy"
          >
            {m.replay.youtube}
            <ExternalLink size={16} aria-hidden="true" />
          </a>
          <FollowChips placement="meditation_replay" />
        </div>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={1} band={band} loopAt={0.28} />
    </section>
  );
}
