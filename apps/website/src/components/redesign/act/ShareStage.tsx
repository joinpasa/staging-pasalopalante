import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import SectionRibbon from "@/components/brand/SectionRibbon";

export interface SharePhoto {
  src: string;
  srcSet: string;
  pos: string;
  alt: string;
}

const MEASURE_SIZE = 100;

/**
 * The stage beside the share form, on white: "Kindness" and a giant word that follows the mode picked in the form
 * (given, received, seen), over a real photo block that changes with it. The swap is the page's one motion moment:
 * the old word drops out of its mask as the new one rises, and the new photo wipes up over the old one. An orange
 * block sits behind the photo, offset, and the ribbon starts in the white beside the word, runs behind the photo and
 * leaves past the left edge. Reduced motion swaps
 * without movement.
 */
export default function ShareStage({
  mode,
  line1,
  words,
  photos,
}: {
  /** 0 gave, 1 received, 2 saw */
  mode: number;
  line1: string;
  words: string[];
  photos: SharePhoto[];
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [ratio, setRatio] = useState(4);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setBox({ w: el.clientWidth, h: el.clientHeight });
    if (measureRef.current) setRatio(measureRef.current.offsetWidth / MEASURE_SIZE);
  }, []);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  // the longest word sets the size, so the line never jumps when the word changes
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");
  const phone = !!box && box.w < 640;
  const pad = box ? Math.round(Math.min(48, Math.max(20, box.w * 0.06))) : 24;
  const line1Size = box ? Math.round(Math.min(50, Math.max(26, box.w * (phone ? 0.075 : 0.06)))) : 32;
  const giantSize = box ? Math.min((box.w - pad * 2) / ratio, box.h * (phone ? 0.17 : 0.2)) : 0;
  const top = box ? Math.max(phone ? 24 : 40, box.h * 0.06) : 0;
  const giantTop = top + line1Size * 1.25 - giantSize * 0.04;
  const photoTop = giantTop + giantSize * 0.95;
  const offset = phone ? 14 : 26;
  const photoLeft = box ? (phone ? pad + offset : Math.round(box.w * 0.16)) : 0;
  const photo = photos[mode] ?? photos[0];
  const word = words[mode] ?? words[0];

  return (
    <div ref={ref} className="relative h-full w-full overflow-hidden bg-white">
      <span ref={measureRef} aria-hidden="true" className="act-giant invisible absolute left-0 top-0" style={{ fontSize: MEASURE_SIZE }}>
        {longest}
      </span>
      {box && (
        <>
          {/* the ribbon, behind everything */}
          <div className="absolute inset-0 z-0">
            <SectionRibbon
              key={phone ? "p" : "w"}
              anchors={phone ? [pt(0.88, 0.13), pt(0.72, 0.22), pt(0.3, 0.55), pt(-0.16, 0.72)] : [pt(0.95, 0.05), pt(0.78, 0.2), pt(0.35, 0.5), pt(-0.12, 0.74)]}
              tone="sky"
              wmin={phone ? 36 : 56}
              wmax={phone ? 44 : 68}
              tip={phone ? 110 : 190}
              base={box.w}
              minScale={1}
              px={64}
              pxSmall={40}
              capEnd
              duration={1.8}
              delay={0.4}
            />
          </div>

          {/* the orange block, offset behind the photo */}
          <motion.div
            aria-hidden="true"
            className="absolute z-[1] rounded-[6px] bg-pkf-orange"
            style={{ left: photoLeft - offset, right: pad + offset, top: photoTop + offset, bottom: pad }}
            {...(reduce ? {} : { initial: { opacity: 0, x: 30 }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.9, ease: EASE, delay: 0.2 } })}
          />

          {/* the photo block */}
          <div className="act-frame z-[2]" style={{ position: "absolute", left: photoLeft, right: pad, top: photoTop, bottom: pad + offset }}>
            <AnimatePresence initial={false}>
              <motion.img
                key={photo.src}
                src={photo.src}
                srcSet={photo.srcSet}
                sizes={`${Math.round(box.w - photoLeft - pad)}px`}
                alt={photo.alt}
                decoding="async"
                style={{ objectPosition: photo.pos }}
                initial={reduce ? { opacity: 0 } : { clipPath: "inset(100% 0% 0% 0%)", scale: 1.1 }}
                animate={reduce ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 1 }}
                transition={{ duration: reduce ? 0.2 : 0.8, ease: EASE }}
              />
            </AnimatePresence>
          </div>

          {/* the words */}
          <div aria-hidden="true" className="absolute inset-0 z-[3]">
            <span className="absolute block overflow-hidden" style={{ left: pad, top }}>
              <motion.span
                className="block font-semibold leading-[1.1] tracking-[-0.03em] text-pkf-navy"
                style={{ fontSize: line1Size }}
                {...(reduce ? {} : { initial: { y: "105%" }, animate: { y: "0%" }, transition: { duration: 0.9, ease: EASE, delay: 0.1 } })}
              >
                {line1}
              </motion.span>
            </span>
            <span className="absolute block overflow-hidden" style={{ left: pad - giantSize * 0.04, top: giantTop, paddingBottom: giantSize * 0.08, paddingRight: giantSize * 0.1 }}>
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={word}
                  className="act-giant relative block text-pkf-magenta"
                  style={{ fontSize: giantSize }}
                  initial={reduce ? { opacity: 0 } : { y: "110%" }}
                  animate={reduce ? { opacity: 1 } : { y: "0%" }}
                  exit={reduce ? { opacity: 0 } : { y: "-110%" }}
                  transition={{ duration: reduce ? 0.15 : 0.7, ease: EASE }}
                >
                  {word}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
