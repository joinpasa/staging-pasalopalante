import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { gsap, ScrollTrigger } from "@/lib/motion";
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

/** `w`: width in the swipe row; `pw`: width while the section is pinned, scaled to the screen's height. */
type Frame = { img?: string; video?: string; w: string; pw: string; position?: string };

const WIDE = "w-[min(640px,70vh)]";
const NARROW = "w-[min(380px,42vh)]";

// order matches copy.partners.frames
const FRAMES: Frame[] = [
  { img: tvMorning, w: "w-[78vw] sm:w-[520px] lg:w-[640px]", pw: WIDE, position: "50% 40%" },
  { img: civic, w: "w-[78vw] sm:w-[520px] lg:w-[600px]", pw: WIDE, position: "50% 30%" },
  { video: "naranjito", w: "w-[78vw] sm:w-[520px] lg:w-[620px]", pw: WIDE },
  { img: onAir, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", pw: NARROW, position: "50% 30%" },
  { img: fair, w: "w-[78vw] sm:w-[520px] lg:w-[580px]", pw: WIDE, position: "50% 50%" },
  { img: newsroom, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", pw: NARROW, position: "50% 35%" },
  { img: mayor, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", pw: NARROW, position: "50% 30%" },
  { img: volunteers, w: "w-[62vw] sm:w-[340px] lg:w-[380px]", pw: NARROW, position: "50% 40%" },
];

/**
 * When the strip may move with the scroll: a wide, tall enough window with a mouse or trackpad, and motion allowed.
 * Phones, tablets, short windows and reduced motion get the native swipe row instead.
 */
const PIN_QUERY = "(min-width: 1024px) and (min-height: 600px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/**
 * "Partners in action": a film strip of real moments with partners in Puerto Rico (TV studios, a town hall, seniors
 * dancing in Naranjito, a community fair).
 *
 * Wide screens: the section fills the screen and pins when its top reaches the top of the window; only then does the
 * row slide sideways, one pixel of scroll at a time, until the last photo sits fully in view, and then the page moves
 * on. Before the pin the first photo is always fully in view, so nothing has moved before the visitor gets there
 * (Simone, 9 Dec: "when I scroll in here it's already out of the plane view"). Positions are measured again whenever
 * the page above changes height (logos and pictures arriving), so the pin never starts early.
 *
 * Phones, tablets, short windows and reduced motion: a native swipe row with snap points, starting at the first photo,
 * plus previous and next buttons from tablet width up.
 */
export default function InAction() {
  const c = useInvolveCopy().partners;
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const rowRef = useRef<HTMLUListElement>(null);
  const [pinned, setPinned] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });

  // pick the mode; the layout switches first, then the scroll-linked motion is built on it
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(PIN_QUERY, () => {
      setPinned(true);
      return () => setPinned(false);
    });
    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    // how far the row travels: from the first photo at the left edge to the last photo at the right one
    const dist = () => Math.max(0, track.scrollWidth - section.clientWidth);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        track,
        { x: 0 },
        {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${Math.round(dist() * 0.8)}`,
            pin: true,
            scrub: 0.5,
            // no anticipatePin: with the smooth scrolling it pinned a few frames early, so the whole section jumped
            // up about 80 px just before the row started to move (Simone, 14 Dec: "when a time comes it jitters")
            invalidateOnRefresh: true,
          },
        },
      );
    }, section);

    // the page above (partner logos, pictures) can change height after this was measured: measure again
    let last = document.body.scrollHeight;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      const h = document.body.scrollHeight;
      if (Math.abs(h - last) < 2) return;
      last = h;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // the safe refresh waits until any scroll in progress has stopped: picking a partner group changes the page
        // height by thousands of pixels while the page glides to the list, and a refresh mid-glide made it leap
        ScrollTrigger.refresh(true);
        last = document.body.scrollHeight;
      }, 150);
    });
    ro.observe(document.body);
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
      ctx.revert();
    };
  }, [pinned]);

  // the swipe row: always starts at the first photo, and the buttons know when an end is reached
  useEffect(() => {
    if (pinned) return;
    const row = rowRef.current;
    if (!row) return;
    row.scrollLeft = 0;
    const onScroll = () => {
      const max = row.scrollWidth - row.clientWidth;
      setEdges({ start: row.scrollLeft <= 4, end: row.scrollLeft >= max - 4 });
    };
    onScroll();
    row.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      row.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned]);

  const step = (dir: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  };

  const frames = FRAMES.map((f, i) => (
    <li key={i} className={`shrink-0 ${pinned ? `flex h-full flex-col ${f.pw}` : f.w}`}>
      <figure className={pinned ? "flex h-full flex-col" : undefined}>
        <div
          className={`photo-card relative ${pinned ? "min-h-0 flex-1" : "h-[52vw] max-h-[440px] min-h-[260px] sm:h-[360px] lg:h-[440px]"}`}
          style={{ rotate: i % 2 ? "0.8deg" : "-0.8deg" }}
        >
          {f.video ? (
            <div className="absolute inset-0">
              <LoopVideo name={f.video} label={c.frames[i]} />
            </div>
          ) : (
            <img
              src={f.img}
              alt={c.frames[i]}
              loading={i < 2 ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: f.position }}
            />
          )}
        </div>
        <figcaption className="mt-4 shrink-0 text-lg font-850 leading-tight">{c.frames[i]}</figcaption>
      </figure>
    </li>
  ));

  return (
    <section
      ref={sectionRef}
      aria-label={c.inActionEyebrow}
      className={`overflow-hidden bg-pkf-gold text-pkf-navy ${pinned ? "flex h-screen flex-col justify-center pb-10 pt-[92px]" : "py-20 md:py-28"}`}
    >
      <div className="mx-auto grid w-full max-w-[1440px] shrink-0 grid-cols-1 gap-6 px-5 md:px-10 lg:grid-cols-12 lg:items-end lg:px-14">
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

      {pinned ? (
        // wide screens: the row the scroll moves; it never clips itself, only the section does
        <div className="mt-8 min-h-0 w-full flex-1" style={{ maxHeight: 500 }}>
          <ul ref={trackRef} aria-label={c.stripLabel} className="flex h-full w-max gap-6 px-14 will-change-transform">
            {frames}
          </ul>
        </div>
      ) : (
        <>
          {/* each photo is a snap point; the row scrolls itself (it is focusable, so arrow keys work too) */}
          <ul
            ref={rowRef}
            aria-label={c.stripLabel}
            tabIndex={0}
            className="inv-strip-scroll mt-12 flex gap-4 px-5 pb-3 outline-offset-4 md:gap-6 md:px-10 lg:px-14"
          >
            {frames}
          </ul>
          <div className="mx-auto mt-5 hidden max-w-[1440px] justify-end gap-3 px-5 sm:flex md:px-10 lg:px-14">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={edges.start}
              aria-label={c.stripPrev}
              className="flex h-12 w-12 items-center justify-center rounded-[4px] border-2 border-pkf-navy text-pkf-navy transition-colors duration-200 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <ArrowLeft size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={edges.end}
              aria-label={c.stripNext}
              className="flex h-12 w-12 items-center justify-center rounded-[4px] border-2 border-pkf-navy text-pkf-navy transition-colors duration-200 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <ArrowRight size={22} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
