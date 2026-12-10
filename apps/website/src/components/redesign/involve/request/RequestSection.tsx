import { Link } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import { useInvolveCopy } from "../copy";
import RequestForm from "./RequestForm";

/**
 * The request form on the ambassadors' gold field, the same frame as the audience pages' forms: what happens next on
 * the left (it stays in view while the form scrolls), the form on a white sheet on the right.
 */
export function RequestSection() {
  const copy = useInvolveCopy();
  const c = copy.ambassadorRequest;
  const reduce = useReducedMotion();

  return (
    <section id="form" className="relative scroll-mt-16 bg-pkf-gold text-pkf-navy">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-14 lg:px-14">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <FadeUp>
              <p className="inv-kicker">{c.formEyebrow}</p>
            </FadeUp>
            <RiseHeadline className="display-lg mt-5" lines={[{ className: "hl-heavy", segs: [{ text: c.formHeading }] }]} />
            <FadeUp delay={0.1}>
              <p className="mt-10 text-lg font-850">{c.nextTitle}</p>
              <ol className="mt-4 border-t-[3px] border-pkf-navy">
                {c.next.map((line, i) => (
                  <li key={line} className="flex gap-4 border-b border-pkf-navy/25 py-4 text-[1.05rem] font-semibold leading-snug">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-white text-base font-850 tabular-nums" aria-hidden="true">
                      {i + 1}
                    </span>
                    <span className="pt-1">{line}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-8 flex flex-wrap items-center gap-x-2 text-base font-semibold">
                <Mail size={18} aria-hidden="true" />
                {copy.common.questions}{" "}
                <a href="mailto:info@passkindnessforward.com" className="inline-flex min-h-[44px] items-center font-850 underline decoration-2 underline-offset-4">
                  info@passkindnessforward.com
                </a>
              </p>
            </FadeUp>
          </div>
        </div>

        <motion.div
          className="relative lg:col-span-7"
          initial={reduce ? false : { y: 60, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 0.9, ease: EASE }}
        >
          <div className="rounded-[6px] bg-white p-5 shadow-[0_30px_60px_-40px_rgba(14,35,75,0.7)] sm:p-8 md:p-10">
            <RequestForm />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/** "Not an ambassador yet?": a short white band back to the ambassador application. */
export function NotYetBand() {
  const c = useInvolveCopy().ambassadorRequest;
  return (
    <section className="bg-white py-20 md:py-24">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 md:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-14">
        <div>
          <RiseHeadline
            className="display-md text-pkf-navy"
            lines={[
              { className: "hl-light", segs: [{ text: c.notYet1 }] },
              { className: "hl-heavy", segs: [{ text: c.notYet2 }] },
            ]}
          />
          <FadeUp delay={0.1}>
            <p className="lede mt-5 max-w-[48ch] font-medium">{c.notYetBody}</p>
          </FadeUp>
        </div>
        <FadeUp delay={0.15}>
          <Magnetic>
            <Link to="/get-involved/ambassadors" className="inv-btn-navy">
              {c.notYetCta}
              <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
            </Link>
          </Magnetic>
        </FadeUp>
      </div>
    </section>
  );
}
