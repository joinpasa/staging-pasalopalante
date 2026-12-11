import { useRef, type CSSProperties } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Thread from "@/components/redesign/meditation/Thread";
import { PHOTOS } from "./config";
import { useFashionCopy, type FashionCopy } from "./copy";

/*
 * The runway: four gowns in the brand's own four colours, each with an idea for being kind at work. Every look is a
 * full screen of its colour that sticks while the next one slides over it, and as it arrives the model "walks" towards
 * you (the photo grows from the far end of the runway). Plain sticky sections plus one transform each, so it can't
 * fall out of step with the scroll. A brand ribbon runs behind each gown like its train, on wide screens.
 */
type LookStyle = { photo: string; field: string; floor: string; ink: string; focus: string; ribbon: readonly [string, string]; loopAt: number };
const LOOKS: LookStyle[] = [
  { photo: PHOTOS.pink, field: "#d81b60", floor: "#e43a78", ink: "#ffffff", focus: "50% 40%", ribbon: ["#fdb813", "#f37023"], loopAt: 0.2 },
  { photo: PHOTOS.gold, field: "#fdb813", floor: "#ffc942", ink: "#0e234b", focus: "50% 35%", ribbon: ["#d81b60", "#f37023"], loopAt: 0.34 },
  { photo: PHOTOS.blue, field: "#00a3e0", floor: "#2fb8ea", ink: "#0e234b", focus: "50% 35%", ribbon: ["#fdb813", "#f37023"], loopAt: 0.2 },
  { photo: PHOTOS.orange, field: "#f37023", floor: "#f98a48", ink: "#0e234b", focus: "50% 35%", ribbon: ["#fdb813", "#fdb813"], loopAt: 0.34 },
];

function Look({ i, item, look }: { i: number; item: FashionCopy["looks"]["list"][number]; look: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // 0 as the look's top edge comes in at the foot of the screen, 1 a little after it has reached the top and stuck
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start -0.18"] as never });
  const scale = useTransform(p, [0, 0.15, 1], [0.5, 0.5, 1]);
  const y = useTransform(p, [0, 0.15, 1], ["-12%", "-12%", "0%"]);
  const textY = useTransform(p, [0, 0.3, 0.85, 1], [90, 90, 0, 0]);
  const textFade = useTransform(p, [0, 0.25, 0.6, 1], [0, 0, 1, 1]);
  const L = LOOKS[i];
  return (
    <div ref={ref} className="fk-look-run">
      <article className="fk-look" style={{ ["--field" as string]: L.field, ["--floor" as string]: L.floor, ["--ink" as string]: L.ink } as CSSProperties}>
        <div aria-hidden="true" className="fk-runway" />
        <div className="fk-look__ribbon" aria-hidden="true">
          <div className="absolute inset-x-0 bottom-0">
            <div ref={band} className="md-band" />
          </div>
          <Thread order={0} band={band} loopAt={L.loopAt} colors={L.ribbon} flat />
        </div>
        <div className="fk-look__inner">
          <motion.div className="fk-look__text" style={reduce ? undefined : { y: textY, opacity: textFade }}>
            <p className="fk-look__no">
              {look} {i + 1}
            </p>
            <p className="fk-look__where fk-serif">{item.where}</p>
            <h3 className="fk-look__title">{item.title}</h3>
            <p className="fk-look__body">{item.body}</p>
          </motion.div>
          <motion.figure className="fk-look__photo" style={reduce ? undefined : { scale, y }}>
            <img src={L.photo} alt={item.alt} loading="lazy" decoding="async" style={{ objectPosition: L.focus }} />
            <figcaption>{item.place}</figcaption>
          </motion.figure>
        </div>
      </article>
    </div>
  );
}

export default function Looks() {
  const m = useFashionCopy();
  return (
    <section id="looks" aria-labelledby="fk-looks" className="fk-looks">
      <h2 id="fk-looks" className="sr-only">
        {m.looks.title}
      </h2>
      {m.looks.list.map((item, i) => (
        <Look key={item.title} i={i} item={item} look={m.looks.look} />
      ))}
    </section>
  );
}
