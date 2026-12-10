import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { useRibbon3D, type SatinOptions } from "@/components/brand/Ribbon3DLayer";
import { pt, type Anchor, type RibbonTone } from "@/lib/ribbon";
import { motion, useInView, useReducedMotion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import { EASE, SmoothScroll } from "@/lib/motion";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import { useScrollToHash } from "@/hooks/useScrollToHash";
import "./involve.css";

/**
 * Page frame for the redesigned pages: smooth scroll, the shared navbar and footer, the fixed-nav offset, and links
 * that name a part of the page (/get-involved#way-ambassadors) landing on it once the page has loaded.
 */
export function InvolveShell({ children, className = "bg-white" }: { children: ReactNode; className?: string }) {
  useScrollTriggerRefresh();
  useScrollToHash();
  return (
    <SmoothScroll>
      <div className={`min-h-screen ${className}`}>
        <Navbar />
        <main className="inv-page pt-[72px]">{children}</main>
        <Footer />
        <ScrollToTop />
      </div>
    </SmoothScroll>
  );
}

/**
 * A short, muted, looping clip of real footage. It only plays while on screen (and never for people who ask for
 * reduced motion, who see the still poster instead).
 */
export function LoopVideo({
  name,
  base = "/involve/video/",
  className = "",
  label,
  objectPosition,
  mp4Only = false,
}: {
  name: string;
  base?: string;
  className?: string;
  label?: string;
  objectPosition?: string;
  /** the clip has no webm copy (the home page clips in /home/video) */
  mp4Only?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const v = ref.current;
    if (!v || reduce) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.15 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reduce]);
  return (
    <video
      ref={ref}
      className={`h-full w-full object-cover ${className}`}
      style={objectPosition ? { objectPosition } : undefined}
      poster={`${base}${name}.webp`}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {!reduce && (
        <>
          {!mp4Only && <source src={`${base}${name}.webm`} type="video/webm" />}
          <source src={`${base}${name}.mp4`} type="video/mp4" />
        </>
      )}
    </video>
  );
}

export type Chip = { kind: "img"; src: string; alt: string; position?: string } | { kind: "video"; name: string; base?: string; alt: string };
export type HeadPart = string | { chip: Chip; wide?: boolean };

/**
 * A headline whose words rise out of a mask, with small real photos or clips set between the words. Once the words
 * are up, each chip grows open from zero width. Lines alternate SemiBold and ExtraBold (Brand Kit).
 */
export function MediaHeadline({
  lines,
  className = "",
  as: Tag = "h1",
  play = "load",
  delay = 0.1,
}: {
  lines: { parts: HeadPart[]; className?: string }[];
  className?: string;
  as?: "h1" | "h2";
  play?: "load" | "view";
  delay?: number;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const reduce = useReducedMotion();
  const go = play === "load" || inView;
  let n = 0;
  let chipIndex = 0;
  const totalWords = lines.reduce(
    (s, l) => s + l.parts.reduce((a, p) => a + (typeof p === "string" ? p.split(" ").filter(Boolean).length : 0), 0),
    0,
  );
  return (
    <Tag ref={ref} className={className}>
      {lines.map((line, li) => (
        <span key={li} className={`block ${line.className ?? ""}`}>
          {line.parts.map((part, pi) => {
            if (typeof part === "string") {
              const ws = part.split(" ").filter(Boolean);
              return ws.map((w, wi) => {
                const i = n++;
                return [
                  <span key={`${li}-${pi}-${wi}`} className="rise-mask">
                    <motion.span
                      className="rise-word"
                      initial={reduce ? false : { y: "112%" }}
                      animate={go || reduce ? { y: "0%" } : undefined}
                      transition={{ duration: 0.85, ease: EASE, delay: delay + i * 0.07 }}
                    >
                      {w}
                    </motion.span>
                  </span>,
                  " ",
                ];
              });
            }
            const ci = chipIndex++;
            const chip = part.chip;
            return [
              <motion.span
                key={`${li}-${pi}-chip`}
                className={`inv-chip ${part.wide ? "inv-chip--wide" : ""}`}
                initial={reduce ? false : { width: 0, opacity: 0, marginLeft: 0, marginRight: 0 }}
                animate={go || reduce ? { width: part.wide ? "2.1em" : "1.55em", opacity: 1, marginLeft: "0.06em", marginRight: "0.06em" } : undefined}
                transition={{ duration: 0.9, ease: EASE, delay: delay + totalWords * 0.07 + 0.15 + ci * 0.14 }}
              >
                {chip.kind === "img" ? (
                  <img src={chip.src} alt={chip.alt} style={chip.position ? { objectPosition: chip.position } : undefined} decoding="async" />
                ) : (
                  <LoopVideo name={chip.name} base={chip.base} label={chip.alt} />
                )}
              </motion.span>,
              " ",
            ];
          })}
        </span>
      ))}
    </Tag>
  );
}

/** Instagram handles in the team's order (Chin, 2 Dec 2026). */
export const HANDLES = [
  { handle: "@joinpasa", name: "Pásalo Pa'lante", href: "https://www.instagram.com/joinpasa/" },
  { handle: "@te.amo_pr", name: "Te Amo PR", href: "https://www.instagram.com/te.amo_pr/" },
  { handle: "@passkindnessforward", name: "Kindness Forward", href: "https://www.instagram.com/passkindnessforward/" },
];

/** Shows its children only after mount (for parts that measure the window). */
export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

/** the photo frame's place in its box, in px, so the ribbon can be laid round the frame itself */
function useFrame(box: RefObject<HTMLDivElement | null>, card: RefObject<HTMLDivElement | null>) {
  const [f, setF] = useState<{ w: number; h: number; top: number; bottom: number } | null>(null);
  useEffect(() => {
    const b = box.current;
    const c = card.current;
    if (!b || !c) return;
    const measure = () => {
      const w = b.clientWidth;
      const h = b.clientHeight;
      if (!w || !h) return;
      const top = c.offsetTop;
      const bottom = c.offsetTop + c.offsetHeight;
      setF((p) => (p && p.w === w && p.h === h && p.top === top && p.bottom === bottom ? p : { w, h, top, bottom }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    ro.observe(c);
    return () => ro.disconnect();
  }, [box, card]);
  return f;
}

/**
 * A real photo (or clip) in a slightly tilted frame with a thick ribbon wrapped round it, like a real ribbon tied
 * round a card: it comes in from the side, crosses the frame's lower corner in front (never a face), dips under the
 * frame's bottom edge and goes up behind it, coming out on the far side with a tapered tip. Every change between in
 * front and behind happens off the photo, so there is no seam. It settles into its frame when it scrolls into view (or
 * straight away with `play="load"` for a hero). `flip` mirrors the ribbon's path.
 */
export function WrappedPhoto({
  src,
  srcSet,
  sizes = "(min-width: 1024px) 560px, 92vw",
  alt,
  aspect,
  position,
  video,
  tone,
  flip = false,
  play = "view",
  eager = false,
  block,
  satin,
  className = "",
  children,
}: {
  src?: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  aspect: string;
  /** look B's satin ribbon here (RIBBON_LOOK in lib/ribbon.ts; ignored in look A): the showcase hero sets it */
  satin?: SatinOptions;
  position?: string;
  video?: { name: string; base?: string; mp4Only?: boolean };
  tone: RibbonTone;
  flip?: boolean;
  play?: "load" | "view";
  eager?: boolean;
  /** a solid colour block set behind the frame, peeking out on one side (the page's accent colour) */
  block?: string;
  className?: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const frame = useFrame(boxRef, cardRef);
  const in3D = useRibbon3D();
  // the flat pair (behind + in front) always sits underneath; it hides only once the 3D ribbon is actually drawn, so a
  // phone that can't spare a 3D context, or a slow first frame, still shows a correct wrap and never a face crossed
  const [live3D, setLive3D] = useState(false);
  const flatStyle = live3D ? { visibility: "hidden" as const } : undefined;
  const xs = (x: number) => (flip ? 1 - x : x);
  // the path in units of the frame's width (the frame fills the box's width), measured from its bottom edge
  const f = frame ?? { w: 1, h: 1.33, top: 0.06, bottom: 1.27 };
  const fy = (y: number) => y / f.h;
  const bottom = f.bottom;
  const anchors: Anchor[] = [
    pt(xs(-0.14), fy(bottom - 0.36 * f.w)), // in from the side, above the lower corner
    pt(xs(0.46), fy(bottom + 0.11 * f.w)), // across the corner in front, dipping clear of the bottom edge
    pt(xs(1.3), fy(f.top + 0.06 * f.w)), // up behind the frame and out at the far top corner
  ];
  const ribbon = {
    anchors,
    tone,
    wmin: 64,
    wmax: 82,
    tip: 200,
    minScale: 0.6,
    px: 62,
    pxSmall: 28,
    base: 600,
    duration: 1.7,
    delay: play === "load" ? 0.6 : 0.3,
  } as const;
  // flat SVG: the copy over the frame is cut along the frame's own bottom edge and off to the side of it, so the
  // cut never shows. 3D: one ribbon, told to pass the frame in front first and behind second.
  const mirror = (r: { x: number; y: number; w: number; h: number }) => (flip ? { ...r, x: 1 - r.x - r.w } : r);
  const front = [
    mirror({ x: -0.5, y: fy(bottom - 0.45 * f.w), w: 0.935, h: 2 }),
    { x: -0.5, y: fy(bottom), w: 2, h: 2 },
  ];
  const show = play === "load" ? { animate: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } } : { whileInView: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } };
  const zoom = play === "load" ? { animate: { scale: 1 } } : { whileInView: { scale: 1 } };

  return (
    <div ref={boxRef} className={`relative mx-auto w-full max-w-[560px] py-6 md:py-10 ${className}`}>
      {block && (
        <motion.div
          aria-hidden="true"
          className="absolute z-0 rounded-[6px]"
          style={{ background: block, top: "18%", bottom: "0%", ...(flip ? { left: "-6%", right: "16%" } : { left: "16%", right: "-6%" }) }}
          initial={reduce ? false : { opacity: 0, x: flip ? -40 : 40 }}
          {...(play === "load" ? { animate: { opacity: 1, x: 0 } } : { whileInView: { opacity: 1, x: 0 } })}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: EASE, delay: 0.05 }}
        />
      )}
      {frame && <SectionRibbon {...ribbon} engine="svg" className="z-0" style={flatStyle} />}
      {frame && in3D && <SectionRibbon {...ribbon} wraps={[{ el: cardRef, over: ["front", "behind"] }]} satin={satin} onLive={setLive3D} className="z-[2]" />}
      <motion.div
        ref={cardRef}
        className={`photo-card relative z-[1] w-full ${flip ? "rotate-[-1.2deg]" : "rotate-[1.2deg]"}`}
        style={{ aspectRatio: aspect }}
        initial={reduce ? false : { clipPath: "inset(8% 8% 8% 8%)", opacity: 0 }}
        {...show}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 1.2, ease: [0.77, 0, 0.18, 1], delay: 0.15 }}
      >
        <motion.div
          className="absolute inset-0"
          initial={reduce ? false : { scale: 1.15 }}
          {...zoom}
          viewport={{ once: true }}
          transition={{ duration: 1.8, ease: EASE, delay: 0.15 }}
        >
          {video ? (
            <LoopVideo name={video.name} base={video.base} mp4Only={video.mp4Only} label={alt} objectPosition={position} />
          ) : (
            <img
              src={src}
              srcSet={srcSet}
              sizes={sizes}
              alt={alt}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
              style={position ? { objectPosition: position } : undefined}
            />
          )}
        </motion.div>
      </motion.div>
      {frame && <SectionRibbon {...ribbon} engine="svg" front={front} className="z-[2]" style={flatStyle} />}
      {children}
    </div>
  );
}
