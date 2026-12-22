import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import ReplayPlayer from "@/components/redesign/meditation/ReplayPlayer";
import { REPLAY, REPLAY_URL } from "@/components/redesign/meditation/config";
import { useHomeCopy } from "./copy";
import { FadeUp, FieldWipe, Magnetic, RiseHeadline } from "./motion";
import { ThreadPiece } from "./thread";

/*
 * World Meditation Day, 21 December 2026: the replay (Simone, 22 Dec: "make sure the website is now back to normal ...
 * put a replay of the 21st from Pass Kindness Forward ... there somewhere"). It stands where the invitation was before
 * the day, on the same sky field with the page's ribbon behind it; the announcement bar, the countdown and the live
 * player are gone. World Meditation Day was proclaimed by the UN General Assembly; we never show the UN emblem and
 * never call it an official UN event or a partnership with the UN.
 */
export const MEDITATION_PATH = "/meditation-day";

export function MeditationReplay() {
  const c = useHomeCopy().meditation;
  return (
    <section id="meditation-day" aria-labelledby="meditation-title" className="relative isolate overflow-hidden bg-white text-pkf-navy">
      {/* the sky field wipes in from the left as the story's last white page hands over */}
      <FieldWipe tone="bg-pkf-sky" from="left" />
      {/* the page's long ribbon (thread.tsx, piece 2) */}
      <ThreadPiece k={2} />
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-16 md:px-10 md:py-20 lg:grid-cols-12 lg:gap-12 lg:px-14 lg:py-24">
        <div className="lg:order-2 lg:col-span-5">
          <FadeUp>
            <p className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">{c.eyebrow}</p>
          </FadeUp>
          <RiseHeadline
            as="h2"
            className="mt-6 text-[clamp(2.3rem,1rem+3vw,3.8rem)] leading-[1.03] tracking-[-0.035em]"
            lines={[
              { className: "hl-light", segs: [{ text: c.line1 }] },
              { className: "hl-heavy", segs: [{ text: c.line2 }] },
            ]}
          />
          <span id="meditation-title" className="sr-only">
            {c.eyebrow}
          </span>
          <FadeUp delay={0.1}>
            <p className="mt-6 max-w-[44ch] text-lg font-semibold leading-snug md:text-xl">{c.body}</p>
          </FadeUp>
          <FadeUp className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4" delay={0.18}>
            <Magnetic>
              <Link to={MEDITATION_PATH} className="btn-pkf btn-pkf--xl btn-pkf--white">
                {c.cta}
                <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
            <a
              href={REPLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("watch_on_youtube_click", { placement: "home_replay", video_id: REPLAY.id })}
              className="inline-flex min-h-11 items-center gap-1.5 text-base font-extrabold underline decoration-2 underline-offset-4 hover:text-white md:text-lg"
            >
              {c.youtube}
              <ExternalLink size={17} aria-hidden="true" />
            </a>
          </FadeUp>
        </div>
        <FadeUp className="lg:order-1 lg:col-span-7">
          <ReplayPlayer placement="home" />
        </FadeUp>
      </div>
    </section>
  );
}
