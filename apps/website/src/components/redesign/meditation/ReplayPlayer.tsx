import { useState } from "react";
import { Play } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { PHOTOS, REPLAY } from "./config";
import { useMeditationCopy } from "./copy";

/*
 * The replay of our 21 December 2026 broadcast (Simone, 22 Dec: "put a replay of the 21st ... there somewhere"), on
 * the homepage and on /meditation-day. A photo with a play button; YouTube loads only when someone presses it, so the
 * pages stay fast. (YouTube's own cover still shows the invitation with the live times, so it isn't used here.)
 */
export default function ReplayPlayer({ placement, className = "" }: { placement: string; className?: string }) {
  const m = useMeditationCopy().replay;
  const [playing, setPlaying] = useState(false);
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-[6px] bg-pkf-navy shadow-[0_30px_60px_-36px_rgba(14,35,75,0.7)] ${className}`}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${REPLAY.id}?autoplay=1&start=${REPLAY.start}&rel=0&playsinline=1`}
          title={m.playerTitle}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setPlaying(true);
            trackEvent("meditation_replay_play", { placement, video_id: REPLAY.id });
          }}
          className="group absolute inset-0 h-full w-full"
          aria-label={m.play}
        >
          <img
            src={PHOTOS.circle.src}
            srcSet={`${PHOTOS.circle.small} 640w, ${PHOTOS.circle.src} 1100w`}
            sizes="(min-width: 1024px) 760px, 92vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: "50% 66%" }}
          />
          {/* (a little under the middle, so it is never on a face) */}
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-[62%] grid h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-pkf-magenta text-white shadow-[0_16px_36px_-12px_rgba(14,35,75,0.8)] transition-transform duration-300 group-hover:scale-110 md:top-[56%] md:h-24 md:w-24"
          >
            <Play className="ms-1 h-7 w-7 md:h-10 md:w-10" fill="currentColor" strokeWidth={0} />
          </span>
        </button>
      )}
    </div>
  );
}
