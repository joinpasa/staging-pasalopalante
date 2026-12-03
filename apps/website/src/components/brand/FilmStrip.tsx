import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion";

export interface FilmStripProps {
  id?: string;
  /** section background and text colour, e.g. "bg-pkf-sky text-pkf-navy" */
  className?: string;
  /** the opening panel (headline, a line of copy); sits first in the strip on desktop and above it on phones */
  intro: ReactNode;
  /** the tiles (FilmTile) */
  children: ReactNode;
  /** something laid behind the tiles that travels with them, e.g. a SectionRibbon */
  behind?: ReactNode;
  /** a label for the strip, for screen readers */
  label?: string;
}

/**
 * A horizontal film strip. On desktop the section pins and the strip travels sideways as you scroll down
 * (GSAP ScrollTrigger); on phones, and for reduced motion, it is a native swipe row with snap points.
 */
export default function FilmStrip({ id, className = "", intro, children, behind, label }: FilmStripProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const track = trackRef.current;
      const section = sectionRef.current;
      if (!track || !section) return;
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${dist()}`,
          pin: true,
          scrub: 0.7,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={sectionRef} id={id} aria-label={label} className={`relative overflow-hidden ${className}`}>
      <div className="px-5 pb-8 pt-16 md:px-10 lg:hidden">{intro}</div>
      <div className="snap-row overflow-x-auto pb-16 lg:flex lg:h-screen lg:items-center lg:overflow-visible lg:pb-0">
        <div ref={trackRef} className="relative flex w-max items-center gap-4 px-5 md:gap-6 md:px-10 lg:gap-10 lg:pe-[8vw] lg:ps-14">
          {behind && <div className="pointer-events-none absolute inset-y-[-12vh] inset-x-0">{behind}</div>}
          <div className="relative hidden w-[min(36vw,560px)] shrink-0 lg:block">{intro}</div>
          {children}
        </div>
      </div>
    </section>
  );
}

export interface FilmTileProps {
  shape?: "landscape" | "portrait";
  /** place name, shown in a tag bar */
  place?: string;
  caption?: string;
  children: ReactNode;
  className?: string;
  /** tag bar colour class, e.g. "tag-bar--gold" */
  tagClass?: string;
}

/** One tile in a FilmStrip: a big media box (video, poster button…) with a place tag and a caption at the bottom. */
export function FilmTile({ shape = "landscape", place, caption, children, className = "", tagClass = "tag-bar--gold" }: FilmTileProps) {
  const size =
    shape === "landscape"
      ? "h-[440px] w-[84vw] md:h-[480px] md:w-[min(76vw,853px)] lg:h-[min(62vh,600px)] lg:w-auto lg:aspect-video"
      : "h-[440px] w-[62vw] md:h-[480px] md:w-[270px] lg:h-[min(62vh,600px)] lg:w-auto lg:aspect-[9/16]";
  return (
    <figure className={`film-tile relative z-[1] shrink-0 shadow-[0_30px_60px_-34px_rgba(14,35,75,0.55)] ${size} ${className}`}>
      {children}
      {(place || caption) && (
        <figcaption className="pointer-events-none absolute bottom-3 start-3 flex flex-col items-start gap-1.5 md:bottom-4 md:start-4">
          {place && <span className={`tag-bar ${tagClass} text-sm font-extrabold md:text-base`}>{place}</span>}
          {caption && <span className="tag-bar tag-bar--white text-[0.82rem] font-bold md:text-sm">{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}
