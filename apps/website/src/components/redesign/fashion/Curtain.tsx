import { useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { EASE } from "@/lib/motion";
import { Magnetic } from "@/components/home/motion";
import { trackEvent } from "@/lib/analytics";
import { KF_LOGO_WHITE, LAFC_LOGO, LAFC_LOGO_SIZE, PHOTOS } from "./config";
import { useFashionCopy } from "./copy";
import { opened, useSatin } from "./satin";

/*
 * The opening: a satin curtain, half LA Fashion Closet's black and half Kindness Forward's magenta, a little open, with the words on it and a gown waiting behind. Scrolling draws it
 * the rest of the way and the words go with the cloth, so nothing ever lies over the model's face. On a phone the
 * drape hangs from the top and lifts. The section is taller than the screen and its inside is position: sticky.
 */
export default function Curtain() {
  const m = useFashionCopy();
  const ref = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useSatin(canvas, p, () => setDrawn(true));

  // How far the photo has come from where it started (--o) and the words have gone (--w), both 0 to 1. Where from and
  // where to differ between phones and wide screens, so fashion.css turns the two into movement. --o has the cloth's own
  // easing, so on a phone the hem and the face rise together and the cloth never hangs over the face.
  const eased = useTransform(p, opened);
  const zoom = useTransform(eased, [0, 1], [1.1, 1]);
  const away = useTransform(p, (v) => Math.min(1, v / 0.5));
  // ranges run the full 0 to 1: the browser-run version of a fade falls back to its first value past the last mark
  const wordsFade = useTransform(p, [0, 0.08, 0.3, 1], [1, 1, 0, 0]);
  const caption = useTransform(p, [0, 0.62, 0.8, 1], [0, 0, 1, 1]);
  const cue = useTransform(p, [0, 0.08, 1], [1, 0, 0]);

  const rise = (i: number) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EASE, delay: 0.1 + i * 0.09 },
  });

  return (
    <section ref={ref} className="fk-hero" aria-labelledby="fk-title">
      <div className="fk-stage">
        <motion.div className="fk-photo" style={{ ["--o" as string]: eased }}>
          <motion.picture className="block h-full w-full" style={{ scale: zoom }}>
            <source type="image/avif" srcSet={`${PHOTOS.wings.avifSmall} 1200w, ${PHOTOS.wings.avif} 1920w`} sizes="(max-width: 899px) 120vw, 100vw" />
            <source type="image/webp" srcSet={`${PHOTOS.wings.webpSmall} 1200w, ${PHOTOS.wings.webp} 1920w`} sizes="(max-width: 899px) 120vw, 100vw" />
            <img src={PHOTOS.wings.webpSmall} alt={m.hero.photoAlt} width={1920} height={1661} {...{ fetchpriority: "high" }} />
          </motion.picture>
        </motion.div>

        {/* the cloth: plain CSS drapes until the shader's first frame, and for browsers without WebGL */}
        {!drawn && <div aria-hidden="true" className="fk-drapes" />}
        <canvas ref={canvas} aria-hidden="true" className="fk-satin" />

        <motion.div className="fk-words" style={{ ["--w" as string]: away, opacity: wordsFade }}>
          <motion.div {...rise(0)} className="fk-lockup">
            <img src={KF_LOGO_WHITE} alt="Kindness Forward" width={1098} height={320} className="fk-lockup__kf" />
            <span aria-hidden="true" className="fk-lockup__rule" />
            <img src={LAFC_LOGO} alt="LA Fashion Closet" {...LAFC_LOGO_SIZE} className="fk-lockup__la" />
          </motion.div>
          <h1 id="fk-title" className="fk-title">
            <motion.span {...rise(1)} className="fk-title__a">{m.hero.line1}</motion.span>{" "}
            <motion.span {...rise(2)} className="fk-title__b fk-serif">{m.hero.line2}</motion.span>
            <span className="sr-only">, {m.hero.with}</span>
          </h1>
          <motion.p {...rise(3)} className="fk-lede">{m.hero.lede}</motion.p>
          <motion.div {...rise(4)} className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4 lg:mt-9">
            <Magnetic>
              <a href="#pledge" onClick={() => trackEvent("fashion_cta", { placement: "hero" })} className="btn-pkf btn-pkf--xl">
                {m.hero.cta}
                <ArrowRight size={22} className="btn-arrow" aria-hidden="true" />
              </a>
            </Magnetic>
          </motion.div>
        </motion.div>

        <motion.p aria-hidden="true" className="fk-cue" style={{ opacity: cue }}>
          {m.hero.scroll}
          <ChevronDown size={20} className="fk-nod" />
        </motion.p>
        <motion.p className="fk-caption" style={{ opacity: caption }}>{m.hero.caption}</motion.p>
      </div>
    </section>
  );
}
