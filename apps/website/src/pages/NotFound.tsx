import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useNoIndex } from "@/hooks/useNoIndex";
import { EASE } from "@/lib/motion";
import { loop, pt } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { RiseHeadline } from "@/components/home/motion";
import { useActCopy } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

/**
 * Dec 2026 redesign: a small delight on white. "404" where the zero is the brand ribbon tying its one loop between
 * the two fours (it draws itself in), then a kind line and the way back to the pledge.
 */
const NotFound = () => {
  useNoIndex();
  const location = useLocation();
  const ac = useActCopy();
  const reduce = useReducedMotion();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  const digit = (delay: number) =>
    reduce ? {} : { initial: { y: "105%" }, animate: { y: "0%" }, transition: { duration: 0.9, ease: EASE, delay } };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1 overflow-x-clip pt-[72px]">
        <section className="mx-auto max-w-[1100px] px-5 pb-20 pt-10 text-center md:px-10 md:pb-28 md:pt-16">
          {/* 4, the ribbon's loop as the 0, 4 */}
          <div className="act-404 relative mx-auto" aria-label="404" role="img">
            <div className="absolute inset-0 z-0" aria-hidden="true">
              <SectionRibbon
                anchors={[pt(-0.2, 0.92), pt(0.2, 0.86), loop(0.5, 0.5), pt(0.8, 0.18), pt(1.2, 0.1)]}
                tone="ember"
                wmin={44}
                wmax={52}
                tip={160}
                loopA={36}
                loopB={128}
                base={900}
                minScale={0.42}
                px={52}
                pxSmall={30}
                duration={2}
                delay={0.4}
              />
            </div>
            <span className="act-404__digit left-[4%]" aria-hidden="true">
              <motion.span className="block" {...digit(0.1)}>4</motion.span>
            </span>
            <span className="act-404__digit right-[4%]" aria-hidden="true">
              <motion.span className="block" {...digit(0.2)}>4</motion.span>
            </span>
          </div>

          <RiseHeadline
            as="h1"
            play="load"
            delay={0.5}
            className="act-h1 act-h1--panel mx-auto mt-10 text-pkf-navy"
            lines={[
              { segs: [{ text: ac.notFound.line1 }], className: "hl-light" },
              { segs: [{ text: ac.notFound.line2, className: "tag-bar tag-bar--magenta act-tilt-l", whole: true }], className: "hl-heavy mt-2" },
            ]}
          />
          <motion.p
            className="lede mx-auto mt-6 max-w-[52ch] font-medium"
            {...(reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: EASE, delay: 0.8 } })}
          >
            {ac.notFound.body}
          </motion.p>
          <motion.div
            className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-4"
            {...(reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: EASE, delay: 0.95 } })}
          >
            <Link to="/commit" className="btn-pkf">
              {ac.notFound.pledge}
              <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
            </Link>
            <Link to="/" className="act-link inline-flex min-h-[44px] items-center">
              {ac.notFound.home}
            </Link>
          </motion.div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
