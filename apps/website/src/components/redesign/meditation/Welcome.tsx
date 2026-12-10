import { motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { Wipe } from "@/components/redesign/story/ui";
import { PHOTOS } from "./config";
import { useMeditationCopy } from "./copy";
import { DriftImg } from "./scroll";
import Thread from "./Thread";
import { WRAP } from "./layout";

/*
 * 3. Everyone is welcome (Simone, 10 Dec: universal, open to all faiths). Three framed photo cards, a woman meditating,
 * a man praying and an older man sitting in silence, all with their faces in view.
 */

const CARDS = [
  { photo: PHOTOS.sit, ws: [560, 900], pos: "50% 52%", bar: "#00a3e0" },
  { photo: PHOTOS.pray, ws: [700, 1200], pos: "62% 28%", bar: "#fdb813" },
  { photo: PHOTOS.silence, ws: [700, 1200], pos: "36% 30%", bar: "#d81b60" },
];

export default function Welcome() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const band = useRef<HTMLDivElement>(null);
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  return (
    <section id="welcome" className="relative scroll-mt-24 md-sec bg-white">
      <div className={`${WRAP} pt-10 md:pt-14`}>
        <div className="max-w-[48rem]">
          <motion.p {...fade()} className="tag-bar tag-bar--sky text-base font-extrabold md:text-lg">
            {m.welcome.kicker}
          </motion.p>
          <RiseHeadline className="display-lg mt-4 text-pkf-navy" lines={[{ segs: [{ text: m.welcome.h2, className: "hl-heavy" }] }]} />
          <motion.p {...fade(0.08)} className="lede mt-6 font-medium">
            {m.welcome.body}
          </motion.p>
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3 md:mt-12 lg:gap-8">
          {m.welcome.cards.map((card, i) => (
            // phones: photo beside the words, so the three stay short; wider: photo above
            <motion.li key={card.t} {...fade(0.06 * i)} className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-4 sm:flex sm:flex-col sm:gap-0">
              <Wipe from="bottom" delay={0.08 * i} className="photo-card aspect-[4/5] w-full lg:aspect-[4/3]">
                <DriftImg
                  src={CARDS[i].photo.small}
                  srcSet={`${CARDS[i].photo.small} ${CARDS[i].ws[0]}w, ${CARDS[i].photo.src} ${CARDS[i].ws[1]}w`}
                  sizes="(min-width: 640px) 30vw, 40vw"
                  alt={card.alt}
                  loading="lazy"
                  decoding="async"
                  zoom={1.12}
                  shift={3}
                  style={{ objectPosition: CARDS[i].pos }}
                />
              </Wipe>
              <div className="relative ps-4 sm:mt-4">
                <span className="absolute inset-y-1 start-0 w-[5px] rounded-[2px]" style={{ background: CARDS[i].bar }} aria-hidden="true" />
                <h3 className="text-xl font-extrabold leading-tight tracking-[-0.02em] text-pkf-navy sm:text-2xl md:text-[1.7rem]">{card.t}</h3>
                <p className="mt-2 text-base font-medium leading-relaxed text-pkf-navy md:text-[1.05rem]">{card.b}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
      <div ref={band} className="md-band" />
      <Thread order={2} band={band} loopAt={0.62} />
    </section>
  );
}
