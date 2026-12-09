import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { useInvolveCopy } from "../copy";
import { LoopVideo } from "../ui";
import { WAYS } from "./ways";

const TOP = 92;
const STEP = 16;
const strip = (s: string) => s.replace(/^→\s*/, "");

/**
 * The four ways to take part, one big photo-led colour card each (Movember's get-involved model). On laptops and up,
 * when every card fits in the window, the cards stick and stack: each one settles back a little as the next lands on
 * top of it. Otherwise (phones, tablets, short windows) they simply scroll, so no card's lower half is ever hidden.
 */
export default function WayStack() {
  const { t } = useLanguage();
  const c = useInvolveCopy().hub;
  const tp = t.twoPaths;
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [stack, setStack] = useState(false);

  // stack only on wide screens, and only when the tallest card still fits under the header with room to spare
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      const inners = Array.from(el.querySelectorAll<HTMLElement>(".inv-way__inner"));
      const fits = inners.every((n, i) => TOP + i * STEP + n.offsetHeight <= window.innerHeight - 12);
      setStack(wide && fits);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    window.addEventListener("resize", check);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
    };
  }, []);

  useEffect(() => {
    if (!stack || prefersReducedMotion() || !ref.current) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      const cards = gsap.utils.toArray<HTMLElement>(".inv-way", ref.current);
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        const inner = card.querySelector(".inv-way__inner");
        if (!next || !inner) return;
        // each card steps back from the moment it sticks until the next one lands on it (on tall screens the next card
        // used to start the shrink before this one had even arrived)
        gsap.to(inner, {
          scale: 0.92,
          y: -10,
          ease: "none",
          scrollTrigger: {
            trigger: card,
            start: `top top+=${TOP + i * STEP}`,
            endTrigger: next,
            end: `top top+=${TOP + (i + 1) * STEP}`,
            scrub: true,
          },
        });
      });
    });
    return () => mm.revert();
  }, [stack]);

  const btn = (ink: "navy" | "white") => (ink === "white" ? "inv-btn-white" : "inv-btn-navy");
  const arrow = <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />;

  const content: { title: string; subtitle: string; body: string; bullets: string[]; cta: (cls: string) => ReactNode }[] = [
    {
      title: tp.indTitle,
      subtitle: tp.indSubtitle,
      body: tp.indBody,
      bullets: [tp.indBullet1, tp.indBullet2, tp.indBullet3, tp.indBullet4].map(strip),
      cta: (cls) => (
        <Link to="/commit" className={cls}>
          {tp.indCta}
          {arrow}
        </Link>
      ),
    },
    {
      title: tp.ambTitle,
      subtitle: tp.ambSubtitle,
      body: tp.ambBody,
      bullets: [tp.ambBullet1, tp.ambBullet2, tp.ambBullet3, tp.ambBullet4].map(strip),
      cta: (cls) => (
        <Link to="/get-involved/ambassadors" className={cls}>
          {tp.ambCta}
          {arrow}
        </Link>
      ),
    },
    {
      title: tp.grpTitle,
      subtitle: tp.grpSubtitle,
      body: tp.grpBody,
      bullets: [tp.grpBullet1, tp.grpBullet2, tp.grpBullet3, tp.grpBullet4].map(strip),
      cta: (cls) => (
        <button type="button" onClick={() => smoothScrollTo("doors")} className={cls}>
          {tp.grpCta}
          {arrow}
        </button>
      ),
    },
    {
      title: tp.champTitle,
      subtitle: tp.champSubtitle,
      body: tp.champBody,
      bullets: [tp.champBullet1, tp.champBullet2, tp.champBullet3, tp.champBullet4].map(strip),
      cta: (cls) => (
        <Link to="/commit?role=champion" className={cls}>
          {tp.champCta}
          {arrow}
        </Link>
      ),
    },
  ];

  return (
    <section className="relative bg-white py-16 md:py-24" aria-label={c.jumpLabel}>
      <div ref={ref} className="mx-auto max-w-[1360px] px-4 md:px-8 lg:px-10">
        {WAYS.map((w, i) => {
          const k = content[i];
          const flip = i % 2 === 1;
          const inkCls = w.ink === "white" ? "text-white" : "text-pkf-navy";
          return (
            <article
              key={w.key}
              id={`way-${w.key}`}
              className={`inv-way scroll-mt-24 last:mb-0 ${stack ? "inv-way--stick mb-[14vh]" : "mb-6 md:mb-8"}`}
              style={{ top: TOP + i * STEP }}
              aria-labelledby={`way-${w.key}-title`}
            >
              <div
                className="inv-way__inner grid overflow-hidden rounded-[8px] shadow-[0_40px_80px_-50px_rgba(14,35,75,0.55)] lg:min-h-[min(78vh,700px)] lg:grid-cols-12"
                style={{ background: w.color }}
              >
                <motion.div
                  className={`relative min-h-[260px] overflow-hidden sm:min-h-[340px] md:min-h-[420px] lg:col-span-7 lg:min-h-0 ${flip ? "lg:order-2" : ""}`}
                  initial={reduce ? false : { clipPath: flip ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" }}
                  whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  viewport={{ once: true, margin: "0px 0px -15% 0px" }}
                  transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1] }}
                >
                  {w.media.kind === "video" ? (
                    <div className="absolute inset-0">
                      <LoopVideo name={w.media.name} label={c.wayAlt[i]} />
                    </div>
                  ) : (
                    <img
                      src={w.media.src}
                      srcSet={w.media.srcSet}
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      alt={c.wayAlt[i]}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                      style={{ objectPosition: w.media.position }}
                    />
                  )}
                  <span
                    className={`tag-bar tag-bar--white absolute top-5 text-lg font-extrabold md:top-7 md:text-2xl ${flip ? "end-5 rotate-[2deg] md:end-7" : "start-5 rotate-[-2deg] md:start-7"}`}
                  >
                    {c.tags[i]}
                  </span>
                </motion.div>

                <div className={`flex flex-col p-7 sm:p-9 lg:col-span-5 lg:p-12 ${inkCls}`}>
                  <h2 id={`way-${w.key}-title`} className="display-md font-850">
                    {k.title}
                  </h2>
                  <p className="mt-4 text-xl font-bold leading-snug md:text-[1.4rem]">{k.subtitle}</p>
                  <p className="mt-4 text-[1.02rem] font-medium leading-relaxed">{k.body}</p>
                  <ul className="mt-6 space-y-2.5">
                    {k.bullets.map((b) => (
                      <li key={b} className="flex gap-3 text-[0.98rem] font-semibold leading-snug">
                        <span className={`mt-[0.45em] h-2 w-2 shrink-0 ${w.ink === "white" ? "bg-white" : "bg-pkf-navy"}`} aria-hidden="true" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-8">{k.cta(`${btn(w.ink)} w-full justify-between sm:w-auto`)}</div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
