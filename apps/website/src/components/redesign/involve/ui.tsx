import { useEffect, useRef, useState, type ReactNode } from "react";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { pt, type Anchor, type RibbonTone } from "@/lib/ribbon";
import { motion, useInView, useReducedMotion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import { EASE, SmoothScroll } from "@/lib/motion";
import { useScrollTriggerRefresh } from "@/components/home/motion";
import "./involve.css";

/** Page frame for the redesigned pages: smooth scroll, the shared navbar and footer, and the fixed-nav offset. */
export function InvolveShell({ children, className = "bg-white" }: { children: ReactNode; className?: string }) {
  useScrollTriggerRefresh();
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

/**
 * A real photo (or clip) in a slightly tilted frame with a thick ribbon wrapped around it: drawn once behind the
 * frame and once in front across its lower corner only, so it never crosses a face. It settles into its frame when
 * it scrolls into view (or straight away with `play="load"` for a hero). `flip` mirrors the ribbon's path.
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
  className = "",
  children,
}: {
  src?: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  aspect: string;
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
  const xs = (x: number) => (flip ? 1 - x : x);
  const anchors: Anchor[] = [pt(xs(-0.02), 1.24), pt(xs(0.3), 0.9), pt(xs(0.76), 0.5), pt(xs(1.32), 0.14)];
  const ribbon = {
    anchors,
    tone,
    wmin: 64,
    wmax: 82,
    tip: 200,
    minScale: 0.6,
    px: 62,
    pxSmall: 40,
    base: 600,
    duration: 1.7,
    delay: play === "load" ? 0.6 : 0.3,
  } as const;
  const front = [{ x: flip ? 0.45 : -0.3, y: 0.7, w: 0.85, h: 0.7 }];
  const show = play === "load" ? { animate: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } } : { whileInView: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } };
  const zoom = play === "load" ? { animate: { scale: 1 } } : { whileInView: { scale: 1 } };

  return (
    <div className={`relative mx-auto w-full max-w-[560px] py-6 md:py-10 ${className}`}>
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
      <SectionRibbon {...ribbon} className="z-0" />
      <motion.div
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
      <SectionRibbon {...ribbon} front={front} className="z-[2]" />
      {children}
    </div>
  );
}
