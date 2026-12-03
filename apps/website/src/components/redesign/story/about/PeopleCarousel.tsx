import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useStoryCopy } from "../copy";

/*
 * A drag carousel of real people from the 2025 campaign (after GoFundMe's "Kind 50"): the centre card is enlarged with
 * the person's name and one line, the others step back. Drag, flick, use the arrow buttons or the arrow keys.
 * Names and roles are the ones the site already carries for these photos.
 */
const CARD = 250;
const GAP = 22;

export default function PeopleCarousel() {
  const t = useStoryCopy();
  const a = t.about;
  const people = a.people;
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(2);
  const x = useMotionValue(0);
  const viewport = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState(1200);
  const step = CARD + GAP;

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setVw(el.clientWidth));
    ro.observe(el);
    setVw(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const target = useCallback((i: number) => vw / 2 - CARD / 2 - i * step, [vw, step]);

  useEffect(() => {
    const ctl = animate(x, target(index), reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 32 });
    return () => ctl.stop();
  }, [index, target, x, reduce]);

  const go = (d: number) => setIndex((i) => Math.max(0, Math.min(people.length - 1, i + d)));

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const projected = x.get() + info.velocity.x * 0.25;
    const i = Math.round((vw / 2 - CARD / 2 - projected) / step);
    const next = Math.max(0, Math.min(people.length - 1, i));
    if (next === index) animate(x, target(index), { type: "spring", stiffness: 260, damping: 32 });
    setIndex(next);
  };

  return (
    <section className="relative overflow-hidden bg-white pb-10 pt-20 md:pb-14 md:pt-28" aria-roledescription="carousel" aria-label={`${a.peopleH1} ${a.peopleH2} ${a.peopleH2b}`}>
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-8 px-5 md:px-10 lg:grid-cols-12 lg:px-14">
        <motion.h2
          className="display-lg text-pkf-navy lg:col-span-7"
          initial={reduce ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <span className="hl-light block text-[0.6em] leading-[1.15]">{a.peopleH1}</span>
          <span className="hl-heavy block">{a.peopleH2}</span>
          <span className="hl-heavy mt-1 block">
            <span className="tag-bar tag-bar--sky inline-block -rotate-1 whitespace-nowrap">{a.peopleH2b}</span>
          </span>
        </motion.h2>
        <div className="flex flex-col justify-end gap-5 lg:col-span-5">
          <p className="text-[1.05rem] font-medium leading-[1.7] text-pkf-navy">{a.peopleBody}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={index === 0}
              aria-label={a.prev}
              className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-pkf-navy text-white transition-transform duration-200 hover:-translate-x-0.5 disabled:opacity-30"
            >
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={index === people.length - 1}
              aria-label={a.next}
              className="flex h-12 w-12 items-center justify-center rounded-[4px] bg-pkf-magenta text-white transition-transform duration-200 hover:translate-x-0.5 disabled:opacity-30"
            >
              <ArrowRight size={20} aria-hidden="true" />
            </button>
            <span className="ms-2 text-sm font-semibold text-pkf-navy/75">{a.drag}</span>
          </div>
        </div>
      </div>

      <div
        ref={viewport}
        className="relative mt-10 h-[540px] cursor-grab select-none outline-none active:cursor-grabbing"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(-1);
          }
        }}
      >
        <motion.ul
          className="absolute left-0 top-6 flex"
          style={{ x, gap: GAP }}
          drag="x"
          dragElastic={0.12}
          dragConstraints={{ left: target(people.length - 1) - 60, right: target(0) + 60 }}
          onDragEnd={onDragEnd}
        >
          {people.map((p, i) => {
            const d = Math.abs(i - index);
            const isCentre = d === 0;
            return (
              <motion.li
                key={p.img}
                className="relative shrink-0"
                style={{ width: CARD }}
                animate={{ scale: isCentre ? 1.12 : d === 1 ? 0.94 : 0.86, y: isCentre ? 0 : 18, opacity: d > 3 ? 0.5 : 1 }}
                transition={{ type: "spring", stiffness: 240, damping: 26 }}
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${people.length}: ${p.name}`}
                aria-current={isCentre ? "true" : undefined}
                onClick={() => !isCentre && setIndex(i)}
              >
                <div
                  className="relative aspect-[9/16] w-full overflow-hidden rounded-[6px] bg-pkf-sky-wash"
                  style={{
                    boxShadow: isCentre
                      ? "0 0 0 6px #fdb813, 0 40px 60px -30px rgba(14,35,75,0.6)"
                      : "0 0 0 1px #dcecf5, 0 24px 40px -30px rgba(14,35,75,0.5)",
                  }}
                >
                  <img src={`/story/people/${p.img}.webp`} alt="" draggable={false} loading="lazy" decoding="async" className="pointer-events-none h-full w-full object-cover" />
                </div>
                <motion.div
                  className="absolute -bottom-3 start-3 end-3"
                  initial={false}
                  animate={{ opacity: isCentre ? 1 : 0, y: isCentre ? 0 : 10 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  <p className="tag-bar tag-bar--magenta -rotate-2 text-base font-extrabold">{p.name}</p>
                  <p className="mt-1.5 bg-white px-2.5 py-2 text-[0.82rem] font-semibold leading-snug text-pkf-navy shadow-[0_10px_20px_-12px_rgba(14,35,75,0.5)]">{p.line}</p>
                </motion.div>
              </motion.li>
            );
          })}
        </motion.ul>
      </div>
      <p className="sr-only" aria-live="polite">
        {people[index].name}: {people[index].line}
      </p>
    </section>
  );
}
