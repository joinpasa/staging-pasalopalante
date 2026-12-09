import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { pt, type Anchor, type RibbonTone } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import SectionRibbon from "@/components/brand/SectionRibbon";

/**
 * The stage beside the pledge form, on a white ground (Simone, 3 Dec: "dominantly white"): an eyebrow, a line and a
 * giant word at the top, then a colour block below with a real person cut out standing in it. The person's head
 * breaks out of the block and in front of the giant word (the "11:11 move"), and a thick ribbon crosses the block
 * behind them. Everything that must line up is measured from the stage's real size, so the giant word always fits.
 * The person and the word lean a few pixels towards the pointer (depth), and everything settles in on load; reduced
 * motion shows the end state.
 */
export interface StageProps {
  /** the colour block's colour (a brand colour at full strength); the stage itself is white */
  bg: string;
  eyebrow?: ReactNode;
  eyebrowClass?: string;
  line1: string;
  giant: string;
  line1Class?: string;
  giantClass?: string;
  cut: { src: string; srcSet: string; alt: string; aspect: number };
  /** how far down the giant word the person's head reaches (0 = its top, 1 = its foot), wide and phone stages */
  headLevel?: { wide: number; phone: number };
  /** how far the person runs past the block's right edge, where they are cut off (share of stage width) */
  cutBleed?: number;
  cutBleedPhone?: number;
  tone?: RibbonTone;
  /** anchors as fractions of the stage, for wide and for phone stages */
  ribbon?: { wide: Anchor[]; phone: Anchor[] };
  /** a card in the bottom-left corner, in front of the ribbon */
  corner?: ReactNode;
  className?: string;
  children?: ReactNode;
}

const MEASURE_SIZE = 100;

export default function PledgeStage({
  bg,
  eyebrow,
  eyebrowClass = "tag-bar tag-bar--white",
  line1,
  giant,
  line1Class = "text-pkf-navy",
  giantClass = "text-white",
  cut,
  headLevel = { wide: 0.45, phone: 0.8 },
  cutBleed = 0.06,
  cutBleedPhone,
  tone = "sun",
  ribbon,
  corner,
  className = "",
  children,
}: StageProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const [eyebrowBox, setEyebrowBox] = useState(0);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [ratio, setRatio] = useState(3.6);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setBox({ w: el.clientWidth, h: el.clientHeight });
    if (measureRef.current) setRatio(measureRef.current.offsetWidth / MEASURE_SIZE);
    if (eyebrowRef.current) setEyebrowBox(eyebrowRef.current.offsetHeight);
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);
  useEffect(() => measure(), [giant, measure]);
  // the eyebrow only exists once the stage has a size, so read its height after that render
  useLayoutEffect(() => {
    const h = eyebrowRef.current?.offsetHeight ?? 0;
    setEyebrowBox((b) => (b === h ? b : h));
  }, [box?.w, box?.h, eyebrow]);

  // pointer depth: the person and the word lean a little towards the cursor
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const personX = useTransform(sx, (v) => v * 14);
  const personY = useTransform(sy, (v) => v * 8);
  const wordX = useTransform(sx, (v) => v * -10);
  const wordY = useTransform(sy, (v) => v * -6);
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const phone = !!box && box.w < 640;
  // on a phone a long eyebrow breaks at its comma into two bars that each fit their words (no word left alone)
  const eyebrowParts = phone && typeof eyebrow === "string" && eyebrow.includes(", ") ? eyebrow.split(/,\s+/) : null;
  const pad = box ? Math.round(Math.min(48, Math.max(20, box.w * 0.06))) : 24;
  const line1Size = box ? Math.round(Math.min(50, Math.max(26, box.w * (phone ? 0.075 : 0.06)))) : 32;
  const giantSize = box ? Math.min((box.w - pad * 2) / ratio, box.h * (phone ? 0.19 : 0.22)) : 0;
  const top = box ? Math.max(phone ? 22 : 34, box.h * 0.045) : 0;
  // the eyebrow may wrap on a phone, so its real height sets where the words start
  const eyebrowH = eyebrow ? Math.max(phone ? 44 : 54, eyebrowBox + (phone ? 16 : 22)) : 0;
  const line1Top = top + eyebrowH;
  const giantTop = line1Top + line1Size * 1.25 - giantSize * 0.04;
  // the colour block starts at the word's baseline, so descenders dip into it
  const blockTop = giantTop + giantSize * 0.74;
  const blockBottom = box ? box.h - pad : 0;
  const inset = phone ? 16 : 28;
  const headTop = giantTop + giantSize * (phone ? headLevel.phone : headLevel.wide);
  const cutH = Math.max(0, blockBottom - headTop);
  const bleed = (phone ? (cutBleedPhone ?? cutBleed) : cutBleed) * (box?.w ?? 0);
  const cutW = cutH * cut.aspect;
  const s = box ? box.w / 720 : 1;
  const ribbonSize = phone
    ? { wmin: 40, wmax: 50, tip: 130, loopA: 36, loopB: 120, base: box?.w ?? 390, minScale: 1 }
    : { wmin: 64 * Math.max(0.85, Math.min(1.2, s)), wmax: 82 * Math.max(0.85, Math.min(1.2, s)), tip: 210, loopA: 52, loopB: 0, base: box?.w ?? 720, minScale: 1 };

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { y: "105%" },
          animate: { y: "0%" },
          transition: { duration: 0.95, ease: EASE, delay },
        };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={`relative h-full w-full overflow-hidden bg-white ${className}`}
    >
      <span ref={measureRef} aria-hidden="true" className="act-giant invisible absolute left-0 top-0" style={{ fontSize: MEASURE_SIZE }}>
        {giant}
      </span>

      {box && (
        <>
          {/* the colour block */}
          <motion.div
            aria-hidden="true"
            className="act-block absolute z-0"
            style={{ left: pad, right: pad, top: blockTop, bottom: pad, background: bg }}
            {...(reduce
              ? {}
              : {
                  initial: { clipPath: "inset(100% 0% 0% 0% round 6px)" },
                  animate: { clipPath: "inset(0% 0% 0% 0% round 6px)" },
                  transition: { duration: 0.9, ease: EASE },
                })}
          />

          {/* the giant word, behind the person */}
          <motion.div aria-hidden="true" className="absolute inset-0 z-[1]" style={{ x: wordX, y: wordY }}>
            <span className="absolute block overflow-hidden" style={{ left: pad - giantSize * 0.04, top: giantTop, paddingBottom: giantSize * 0.06 }}>
              <motion.span className={`act-giant relative block ${giantClass}`} style={{ fontSize: giantSize }} {...rise(0.25)}>
                {giant}
              </motion.span>
            </span>
          </motion.div>

          {/* the ribbon: behind the corner card and behind the person */}
          {ribbon && (
            // in from beyond the left edge, cut off at the block's right edge like the person
            <div className="pointer-events-none absolute left-0 top-0 z-[2] overflow-hidden" style={{ width: box.w - pad, height: box.h }}>
              <SectionRibbon
                key={phone ? "p" : "w"}
                anchors={phone ? ribbon.phone : ribbon.wide}
                tone={tone}
                {...ribbonSize}
                px={72}
                pxSmall={44}
                capEnd
                duration={1.8}
                delay={0.55}
              />
            </div>
          )}
          {/* the person, cut out: cut off at the block's right edge and foot, free above it */}
          <div className="pointer-events-none absolute left-0 top-0 z-[3] overflow-hidden" style={{ width: box.w - pad, height: blockBottom }}>
            <motion.div
              className="act-cutout"
              style={{ right: -bleed, bottom: 0, height: cutH, width: cutW, x: personX, y: personY }}
              {...(reduce
                ? {}
                : {
                    initial: { opacity: 0, y: 50, scale: 1.04 },
                    animate: { opacity: 1, y: 0, scale: 1 },
                    transition: { duration: 1.1, ease: EASE, delay: 0.25 },
                  })}
            >
              <img src={cut.src} srcSet={cut.srcSet} sizes={`${Math.round(cutW)}px`} alt={cut.alt} draggable={false} decoding="async" />
            </motion.div>
          </div>

          {/* words in front */}
          <div className="absolute inset-0 z-[4]" style={{ padding: pad }}>
            {eyebrow && (
              <motion.p
                ref={eyebrowRef}
                className={`absolute font-extrabold leading-[1.15] act-tilt-l ${eyebrowParts ? "" : eyebrowClass}`}
                style={{ left: pad, top, maxWidth: box.w - pad * 2, fontSize: phone ? 15 : 18 }}
                {...(reduce ? {} : { initial: { clipPath: "inset(0% 100% 0% 0%)" }, animate: { clipPath: "inset(0% 0% 0% 0%)" }, transition: { duration: 0.8, ease: EASE, delay: 0.15 } })}
              >
                {eyebrowParts
                  ? eyebrowParts.map((part, i) => (
                      <span key={i} className={`block w-fit ${eyebrowClass}`}>
                        {part}
                      </span>
                    ))
                  : eyebrow}
              </motion.p>
            )}
            <span aria-hidden="true" className="absolute block overflow-hidden" style={{ left: pad, top: line1Top }}>
              <motion.span className={`block font-semibold leading-[1.1] tracking-[-0.03em] ${line1Class}`} style={{ fontSize: line1Size }} {...rise(0.1)}>
                {line1}
              </motion.span>
            </span>
            {corner && (
              <motion.div
                className="absolute"
                style={{ left: pad + inset, bottom: pad + inset }}
                {...(reduce ? {} : { initial: { opacity: 0, y: 30 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease: EASE, delay: 0.9 } })}
              >
                {corner}
              </motion.div>
            )}
          </div>
          {children}
        </>
      )}
    </div>
  );
}

/** Ribbon path that suits the stage: in from the left across the block between the word and the corner card, then on
 * behind the person and off the right edge (no loop here: a loop on its own in that corner reads as a letter). */
export const STAGE_RIBBON = {
  wide: [pt(-0.1, 0.5), pt(0.5, 0.72), pt(1.12, 0.6)],
  phone: [pt(-0.12, 0.62), pt(0.5, 0.86), pt(1.12, 0.72)],
};
