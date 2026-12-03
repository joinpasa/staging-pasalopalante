import { ArrowRight, Instagram } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@shared/contexts/LanguageContext";
import Ribbon from "@/components/brand/Ribbon";
import { loop, pt } from "@/lib/ribbon";
import { EASE } from "@/lib/motion";
import { usePledgeTotal } from "@/components/home/data";
import { Magnetic } from "@/components/home/motion";
import { useStoryCopy } from "../copy";
import { HANDLES, RollingNumber } from "../ui";

/*
 * The finale: the ribbon closes its one loop around the live pledge counter (Simone: "put the live acts counter"),
 * then the four ways to start, in the team's order: join, follow and share, register your pledge, amplify.
 * The loop is drawn in the section's own coordinates so its width on screen stays close to its viewBox width.
 */
// A cycloid loop of radius b and drift a has its hole a little above its anchor (about 0.12 b), so the counter is
// placed on the hole's centre rather than on the anchor. Desktop: b 330, hole about 340 x 510. Phone: b 180, about 190 x 280.
const D = { W: 1320, H: 780, CX: 900, CY: 400, B: 330, A: 86, HOLE_W: 340 };
const D_RIBBON = [pt(140, 700), loop(D.CX, D.CY), pt(1440, 560)];
const M = { W: 390, H: 440, CX: 195, CY: 215, B: 180, A: 46, HOLE_W: 190 };
const M_RIBBON = [pt(-60, 380), loop(M.CX, M.CY), pt(450, 330)];
const holeY = (g: { CY: number; B: number }) => g.CY - 0.12 * g.B;

function Counter({ big }: { big?: boolean }) {
  const t = useStoryCopy();
  const { lang } = useLanguage();
  const { data } = usePledgeTotal();
  return (
    <div className="text-center text-pkf-navy">
      <p className={`font-extrabold leading-none tracking-[-0.03em] ${big ? "text-[3.3rem]" : "text-[1.8rem]"}`}>
        <RollingNumber value={data} locale={lang === "es" ? "es-PR" : "en-US"} placeholder="39,000,000" />
      </p>
      <p className={`mx-auto mt-3 font-bold leading-snug ${big ? "max-w-[15rem] text-lg" : "max-w-[11rem] text-sm"}`}>{t.common.pledgedLabel}</p>
      <p className={`mx-auto mt-2 font-semibold text-pkf-navy/75 ${big ? "text-sm" : "max-w-[8.5rem] text-xs leading-snug"}`}>{t.common.pledgedSource}</p>
    </div>
  );
}

export default function AboutFinale() {
  const t = useStoryCopy();
  const a = t.about;
  const reduce = useReducedMotion();
  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });

  const STEP_COLOURS = [
    { bg: "#00a3e0", ink: "#0e234b" },
    { bg: "#fdb813", ink: "#0e234b" },
    { bg: "#d81b60", ink: "#ffffff" },
    { bg: "#f37023", ink: "#0e234b" },
  ];

  return (
    <section className="relative overflow-hidden bg-white pb-24 pt-16 md:pb-32 md:pt-20">
      {/* desktop: words on the left, the counter inside the loop on the right */}
      <div className="relative mx-auto hidden max-w-[1320px] lg:block" style={{ aspectRatio: `${D.W} / ${D.H}` }}>
        <Ribbon
          anchors={D_RIBBON}
          width={D.W}
          height={D.H}
          tone="sun"
          wmin={58}
          wmax={72}
          px={72}
          pxSmall={44}
          tip={240}
          loopA={D.A}
          loopB={D.B}
          duration={2.4}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        />
        <div className="absolute start-14 top-[9%] w-[37%]">
          <motion.h2 {...fade(0)} className="display-lg text-pkf-navy">
            <span className="hl-light block text-[0.6em] leading-[1.15]">{a.finaleH1}</span>
            <span className="hl-heavy block">{a.finaleH2}</span>
          </motion.h2>
          <motion.p {...fade(0.1)} className="mt-6 text-[1.08rem] font-medium leading-[1.7] text-pkf-navy">
            {a.finaleBody}
          </motion.p>
          <motion.div {...fade(0.2)} className="mt-8">
            <Magnetic>
              <Link to="/#get-involved-inline" className="btn-pkf text-base">
                {t.common.pledge}
                <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
              </Link>
            </Magnetic>
          </motion.div>
        </div>
        {/* a plain wrapper does the centring: framer's own transform would replace a translate class */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(D.CX / D.W) * 100}%`, top: `${(holeY(D) / D.H) * 100}%`, width: `${(D.HOLE_W / D.W) * 100}%` }}
        >
          <motion.div {...fade(0.6)}>
            <Counter big />
          </motion.div>
        </div>
      </div>

      {/* phones */}
      <div className="px-5 md:px-10 lg:hidden">
        <motion.h2 {...fade(0)} className="display-lg text-pkf-navy">
          <span className="hl-light block text-[0.6em] leading-[1.15]">{a.finaleH1}</span>
          <span className="hl-heavy block">{a.finaleH2}</span>
        </motion.h2>
        <motion.p {...fade(0.1)} className="mt-5 text-base font-medium leading-[1.7] text-pkf-navy">
          {a.finaleBody}
        </motion.p>
      </div>
      <div className="relative mx-auto w-full max-w-[390px] lg:hidden" style={{ aspectRatio: `${M.W} / ${M.H}` }}>
        <Ribbon
          anchors={M_RIBBON}
          width={M.W}
          height={M.H}
          tone="sun"
          wmin={32}
          wmax={40}
          px={42}
          pxSmall={40}
          tip={90}
          loopA={M.A}
          loopB={M.B}
          duration={2.2}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full overflow-visible"
        />
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: "50%", top: `${(holeY(M) / M.H) * 100}%`, width: `${(M.HOLE_W / M.W) * 100}%` }}
        >
          <Counter />
        </div>
      </div>
      <div className="mx-auto mt-2 max-w-[440px] px-5 lg:hidden">
        <Link to="/#get-involved-inline" className="btn-pkf w-full text-base">
          {t.common.pledge}
          <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
        </Link>
      </div>

      {/* the four ways to start, in order */}
      <div className="mx-auto mt-16 max-w-[1320px] px-5 lg:mt-10 md:px-10 lg:px-14">
        <motion.h3 {...fade(0)} className="text-2xl font-extrabold text-pkf-navy md:text-3xl">
          {a.stepsTitle}
        </motion.h3>
        <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {a.steps.map((s, i) => {
            const col = STEP_COLOURS[i];
            const href = ["/join", null, "/#get-involved-inline", "/get-involved"][i];
            const inner = (
              <>
                <span className="tabular text-[3.2rem] font-extrabold leading-none tracking-[-0.04em]" style={{ color: col.ink }}>
                  {i + 1}
                </span>
                <span className="mt-6 block text-xl font-extrabold leading-tight">{s.t}</span>
                <span className="mt-2 block text-[0.95rem] font-medium leading-relaxed" style={{ opacity: 0.92 }}>
                  {s.b}
                </span>
              </>
            );
            return (
              <motion.li
                key={s.t}
                initial={reduce ? false : { opacity: 0, y: 40, rotate: i % 2 ? 2 : -2 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                transition={{ duration: 0.75, ease: EASE, delay: i * 0.09 }}
                className="flex"
              >
                {href ? (
                  <Link
                    to={href}
                    className="group flex w-full flex-col rounded-[6px] p-6 transition-transform duration-300 hover:-translate-y-1.5"
                    style={{ background: col.bg, color: col.ink }}
                  >
                    {inner}
                    <ArrowRight size={22} className="mt-auto translate-y-3 pt-0 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <div className="flex w-full flex-col rounded-[6px] p-6" style={{ background: col.bg, color: col.ink }}>
                    {inner}
                    <span className="mt-4 flex flex-col gap-1.5">
                      {HANDLES.map((h) => (
                        <a
                          key={h.handle}
                          href={h.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-[0.98rem] font-extrabold underline-offset-4 hover:underline"
                        >
                          <Instagram size={16} aria-hidden="true" />
                          {h.handle}
                        </a>
                      ))}
                    </span>
                  </div>
                )}
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
