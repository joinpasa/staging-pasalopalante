import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { FadeUp, RiseHeadline } from "@/components/home/motion";
import tvMorning from "@/assets/getinvolved-door-1.jpg";
import civic from "@/assets/getinvolved-door-2.jpg";
import fair from "@/assets/getinvolved-fund-2.jpg";
import onAir from "@/assets/home/story-00.webp";
import mayor from "@/assets/home/story-01.webp";
import newsroom from "@/assets/home/story-03.webp";
import volunteers from "@/assets/home/story-07.webp";
import { useInvolveCopy } from "../copy";
import { LoopVideo } from "../ui";

type Frame = { img?: string; video?: string; w: string; position?: string };

// order matches copy.partners.frames
const FRAMES: Frame[] = [
  { img: tvMorning, w: "w-[78vw] sm:w-[520px] lg:w-[640px]", position: "50% 40%" },
  { img: civic, w: "w-[78vw] sm:w-[520px] lg:w-[600px]", position: "50% 30%" },
  { video: "naranjito", w: "w-[78vw] sm:w-[520px] lg:w-[620px]" },
  { img: onAir, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", position: "50% 30%" },
  { img: fair, w: "w-[78vw] sm:w-[520px] lg:w-[580px]", position: "50% 50%" },
  { img: newsroom, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", position: "50% 35%" },
  { img: mayor, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", position: "50% 30%" },
  { img: volunteers, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", position: "50% 40%" },
];

/**
 * "Partners in action": a film strip of real moments with partners in Puerto Rico (TV studios, a town hall, seniors
 * dancing in Naranjito, a community fair). On wide screens the strip slides sideways as the page scrolls past it;
 * on phones it is a swipeable row.
 */
export default function InAction() {
  const c = useInvolveCopy().partners;
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !sectionRef.current || !trackRef.current) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const track = trackRef.current!;
      const dist = () => Math.max(0, track.scrollWidth - track.clientWidth);
      gsap.fromTo(
        track,
        { x: 0 },
        {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: { trigger: sectionRef.current, start: "top 75%", end: "bottom 15%", scrub: 0.8, invalidateOnRefresh: true },
        },
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={sectionRef} className="overflow-hidden bg-pkf-gold py-20 text-pkf-navy md:py-28">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-5 md:px-10 lg:grid-cols-12 lg:items-end lg:px-14">
        <div className="lg:col-span-7">
          <FadeUp>
            <p className="inv-kicker">{c.inActionEyebrow}</p>
          </FadeUp>
          <RiseHeadline
            className="display-lg mt-5"
            lines={[
              { className: "hl-light", segs: [{ text: c.inAction1 }] },
              { className: "hl-heavy", segs: [{ text: c.inAction2 }] },
            ]}
          />
        </div>
        <FadeUp delay={0.1} className="lg:col-span-5">
          <p className="lede font-medium">{c.inActionBody}</p>
        </FadeUp>
      </div>

      <ul
        ref={trackRef}
        className="inv-strip-scroll mt-12 flex gap-4 px-5 pb-2 md:gap-6 md:px-10 lg:overflow-visible lg:px-14"
      >
        {FRAMES.map((f, i) => (
          <li key={i} className={`shrink-0 ${f.w}`}>
            <figure>
              <div className="photo-card relative h-[52vw] max-h-[440px] min-h-[260px] sm:h-[360px] lg:h-[440px]" style={{ rotate: i % 2 ? "0.8deg" : "-0.8deg" }}>
                {f.video ? (
                  <div className="absolute inset-0">
                    <LoopVideo name={f.video} label={c.frames[i]} />
                  </div>
                ) : (
                  <img src={f.img} alt={c.frames[i]} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: f.position }} />
                )}
              </div>
              <figcaption className="mt-4 text-lg font-850 leading-tight">{c.frames[i]}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
