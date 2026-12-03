import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

export interface LoopVideoProps {
  /** muted mp4 loop (h264) */
  src: string;
  /** still frame shown until the video plays (and instead of it for reduced motion) */
  poster: string;
  /** what the clip shows, for screen readers */
  label: string;
  className?: string;
  /** object-position for the crop */
  position?: string;
}

/**
 * A short muted loop of real footage. Nothing downloads until the tile comes near the screen; it plays only while
 * at least a third of it is visible and pauses when it leaves. People who ask for reduced motion get the poster.
 */
export default function LoopVideo({ src, poster, label, className = "", position = "50% 50%" }: LoopVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const nearIo = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          nearIo.disconnect();
        }
      },
      { rootMargin: "400px 1200px" },
    );
    const playIo = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) el.play().catch(() => {});
          else el.pause();
        }
      },
      { threshold: 0.35 },
    );
    nearIo.observe(el);
    playIo.observe(el);
    return () => {
      nearIo.disconnect();
      playIo.disconnect();
    };
  }, [reduce]);

  if (reduce) {
    return <img src={poster} alt={label} loading="lazy" decoding="async" className={className} style={{ objectPosition: position }} />;
  }
  return (
    <video
      ref={ref}
      className={className}
      style={{ objectPosition: position }}
      src={near ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      disablePictureInPicture
    />
  );
}
