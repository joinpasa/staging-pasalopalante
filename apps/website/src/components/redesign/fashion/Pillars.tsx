import { useRef, type CSSProperties } from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "framer-motion";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import Thread from "@/components/redesign/meditation/Thread";
import { trackEvent } from "@/lib/analytics";
import { togglePillar, useCloset } from "./closet";
import { RACKS } from "./config";
import { useFashionCopy, type FashionCopy } from "./copy";
import { HANGER_PATH } from "./label";
import { PillarIcon } from "./PillarIcon";

/*
 * The four pillars of kindness, each on a full screen that sticks while the next slides over it. Every screen is half
 * and half: one Kindness Forward colour with the words, and LA Fashion Closet's black (or cream) with their gowns
 * hanging from a champagne rail, sewn together down a slanted seam. The rail is an ordinary sideways scroller, so it
 * swipes on a phone and the clothes sway as they go. Each pillar has a swing tag: one side says what it gives, and the
 * other what the person who is given it can say ("I matter"). "Add to my closet" turns the tag over, and the pillar
 * comes out on the person's care label (closet.ts).
 */
type Style = { field: string; ink: string; house: "noir" | "cream"; ribbon: readonly [string, string]; loopAt: number };
const STYLES: Style[] = [
  { field: "#d81b60", ink: "#ffffff", house: "noir", ribbon: ["#fdb813", "#f37023"], loopAt: 0.3 },
  { field: "#00a3e0", ink: "#0e234b", house: "noir", ribbon: ["#fdb813", "#f37023"], loopAt: 0.3 },
  { field: "#fdb813", ink: "#0e234b", house: "noir", ribbon: ["#d81b60", "#f37023"], loopAt: 0.3 },
  { field: "#f37023", ink: "#0e234b", house: "cream", ribbon: ["#fdb813", "#fdb813"], loopAt: 0.3 },
];

type Item = FashionCopy["pillars"]["list"][number];
const clamp = (n: number, most: number) => Math.max(-most, Math.min(most, n));

export function Hanger({ on, size = 26 }: { on?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="fk-hanger" data-on={on || undefined}>
      <path d={HANGER_PATH} />
    </svg>
  );
}

/** The swing tag: what this pillar gives. It swings with the scroll; a tap turns it over, as the button below does. */
function Tag({ i, item, turned, onTurn }: { i: number; item: Item; turned: boolean; onTurn: () => void }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const lean = useTransform(useVelocity(scrollY), [-2400, 2400], [6, -6]);
  const hang = useSpring(lean, { stiffness: 70, damping: 5, mass: 0.8 });
  const push = useMotionValue(0);
  const rotate = useTransform([hang, push], ([a, b]: number[]) => a + b - 3);
  const swing = () => void (reduce || animate(push, [push.get(), 9, -7, 4, -2, 0], { duration: 1.7, ease: "easeInOut" }));
  return (
    <motion.div className="fk-tag" style={reduce ? undefined : { rotate }} onPointerEnter={swing} onPointerDown={swing} onClick={onTurn}>
      <span aria-hidden="true" className="fk-tag__string" />
      <span className="fk-tag__card" data-turned={turned || undefined}>
        <span className="fk-tag__side">
          <span className="fk-tag__k">0{i + 1}</span> <strong className="fk-tag__v fk-serif">{item.need}</strong>
        </span>
        <span aria-hidden="true" className="fk-tag__side fk-tag__side--back">
          <strong className="fk-tag__v fk-serif" data-long={item.feel.length > 24 || undefined}>
            {item.feel}
          </strong>
        </span>
      </span>
    </motion.div>
  );
}

/** A rail of gowns: swipe, drag, arrow keys or the two buttons. `come` slides it in along the rail, 100 (away) to 0. */
function Rack({ i, item, come }: { i: number; item: Item; come: MotionValue<number> }) {
  const m = useFashionCopy();
  const list = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();
  const { scrollX } = useScroll({ container: list });
  const x = useMotionTemplate`${come}%`;
  const speed = useTransform([useVelocity(scrollX), useVelocity(come)], ([a, b]: number[]) => clamp(a / 260 + b / -22, 7));
  const rotate = useSpring(speed, { stiffness: 55, damping: 5, mass: 0.7 });
  const step = (dir: 1 | -1) => {
    const el = list.current;
    const card = el?.querySelector("li");
    if (el && card) el.scrollBy({ left: dir * (card.clientWidth + 28), behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div className="fk-rack" role="group" aria-label={m.pillars.rack}>
      <span aria-hidden="true" className="fk-rack__rod" />
      <motion.ul ref={list} className="fk-rack__list" tabIndex={0} aria-label={m.pillars.rack} style={reduce ? undefined : { x }}>
        {RACKS[i].map((src, k) => (
          <li key={src} className="fk-rack__item">
            <motion.figure style={reduce ? undefined : { rotate }}>
              <svg aria-hidden="true" viewBox="0 0 120 70" className="fk-rack__hook">
                <path d="M60 26v-3c0-4 10-4 10-13a10 10 0 1 0-20 0" />
                <path d="M60 25 108 54a5 5 0 0 1-3 9H15a5 5 0 0 1-3-9z" />
              </svg>
              <div className="fk-frame">
                <img src={src} alt={item.photos[k].alt} loading="lazy" decoding="async" draggable={false} />
                <figcaption className="fk-serif">{item.photos[k].place}</figcaption>
              </div>
            </motion.figure>
          </li>
        ))}
      </motion.ul>
      <div className="fk-rack__nav">
        <button type="button" aria-label={m.pillars.prev} onClick={() => step(-1)}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
        <button type="button" aria-label={m.pillars.next} onClick={() => step(1)}>
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function Pillar({ i, item }: { i: number; item: Item }) {
  const m = useFashionCopy();
  const ref = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const closet = useCloset();
  const mine = closet.includes(i);
  // 0 as the look's top edge comes in at the foot of the screen, 1 a little after it has reached the top and stuck
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start -0.18"] as never });
  const come = useTransform(p, [0, 0.3, 1], [72, 72, 0]);
  // let down on the tag's string, so the words never cross the seam below them
  const textY = useTransform(p, [0, 0.3, 0.85, 1], [-70, -70, 0, 0]);
  const textFade = useTransform(p, [0, 0.25, 0.6, 1], [0, 0, 1, 1]);
  const L = STYLES[i];
  const add = () => {
    if (!mine) trackEvent("fashion_closet_add", { pillar: i + 1 });
    togglePillar(i);
  };
  return (
    <div ref={ref} className="fk-look-run">
      <article className="fk-look" data-house={L.house} style={{ ["--field" as string]: L.field, ["--ink" as string]: L.ink } as CSSProperties}>
        <div className="fk-look__ribbon" aria-hidden="true">
          <div className="absolute inset-x-0 bottom-0">
            <div ref={band} className="md-band" />
          </div>
          <Thread order={0} band={band} loopAt={L.loopAt} colors={L.ribbon} flat />
        </div>
        <div className="fk-look__inner">
          <motion.div className="fk-look__text" style={reduce ? undefined : { y: textY, opacity: textFade }}>
            <Tag i={i} item={item} turned={mine} onTurn={add} />
            <h3 className="fk-look__title">
              <span>{item.title1}</span> <span className="fk-serif">{item.title2}</span>
            </h3>
            <p className="fk-look__body">{item.body}</p>
            <p className="fk-patch">
              <PillarIcon i={i} />
              <span>
                <strong>{m.pillars.inAction}:</strong> {item.action}
              </span>
            </p>
            <div className="fk-look__do">
              <button type="button" className="fk-add" aria-pressed={mine} onClick={add}>
                {mine ? <Check size={24} aria-hidden="true" /> : <Hanger />}
                {mine ? m.pillars.added : m.pillars.add}
              </button>
              {closet.length > 0 && (
                <a href="#pledge" className="fk-look__next">
                  {m.pillars.seeLabel}
                </a>
              )}
            </div>
            <p className="fk-look__count">
              <span aria-hidden="true">
                {STYLES.map((_, k) => (
                  <Hanger key={k} on={closet.includes(k)} size={30} />
                ))}
              </span>
              <span className="sr-only">{m.pillars.count.replace("{n}", String(closet.length))}</span>
            </p>
          </motion.div>
          <div className="fk-house">
            <div aria-hidden="true" className="fk-house__cloth" />
            <svg aria-hidden="true" className="fk-house__seam" viewBox="0 0 100 100" preserveAspectRatio="none">
              <g className="fk-house__seam--wide">
                <line x1="54" y1="0" x2="47" y2="100" />
                <line x1="55.100" y1="0" x2="48.100" y2="100" />
              </g>
              <g className="fk-house__seam--tall">
                <line x1="0" y1="9" x2="100" y2="0.400" />
                <line x1="0" y1="11.600" x2="100" y2="3" />
              </g>
            </svg>
            <Rack i={i} item={item} come={come} />
          </div>
        </div>
      </article>
    </div>
  );
}

export default function Pillars() {
  const m = useFashionCopy();
  return (
    <section id="pillars" aria-labelledby="fk-pillars" className="fk-looks">
      <h2 id="fk-pillars" className="sr-only">
        {m.pillars.title}
      </h2>
      {m.pillars.list.map((item, i) => (
        <Pillar key={item.need} i={i} item={item} />
      ))}
    </section>
  );
}
