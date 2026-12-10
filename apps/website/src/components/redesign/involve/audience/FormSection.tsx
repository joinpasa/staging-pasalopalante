import { motion, useReducedMotion } from "framer-motion";
import { Check, Mail } from "lucide-react";
import GHLFormEmbed from "@/components/GHLFormEmbed";
import { EASE } from "@/lib/motion";
import { FadeUp, RiseHeadline } from "@/components/home/motion";
import type { AudienceConfig } from "../audiences";
import { useInvolveCopy } from "../copy";

/**
 * The form, on the audience's colour field: what you get on the left (it stays in view while the long form scrolls),
 * the live GoHighLevel form on the right on a white sheet. The form itself (fields, steps, validation, where it
 * submits) is HighLevel's and is untouched; only the frame around it is new.
 */
export default function FormSection({
  a,
  heading,
  gets,
  formTitle,
}: {
  a: AudienceConfig;
  heading: string;
  gets: string[];
  formTitle: string;
}) {
  const c = useInvolveCopy().common;
  const reduce = useReducedMotion();
  const white = a.ink === "white";
  const ink = white ? "text-white" : "text-pkf-navy";

  return (
    <section id="form" className={`relative scroll-mt-16 ${ink}`} style={{ background: a.color }}>
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12 lg:gap-14 lg:px-14">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <FadeUp>
              <p className="inv-kicker">{c.formEyebrow}</p>
            </FadeUp>
            <RiseHeadline
              className="display-lg mt-5"
              lines={[{ className: "hl-heavy", segs: [{ text: heading }] }]}
            />
            <FadeUp delay={0.1}>
              <p className="mt-10 text-lg font-850">{c.whatYouGet}</p>
              <ul className="mt-4 border-t-[3px] border-current">
                {gets.map((g) => (
                  <li key={g} className={`flex gap-3 border-b py-3.5 text-[1.05rem] font-semibold leading-snug ${white ? "border-white/35" : "border-pkf-navy/25"}`}>
                    <Check size={20} strokeWidth={3} className="mt-0.5 shrink-0" aria-hidden="true" />
                    {g}
                  </li>
                ))}
              </ul>
              <p className="mt-8 flex flex-wrap items-center gap-x-2 text-base font-semibold">
                <Mail size={18} aria-hidden="true" />
                {c.questions}{" "}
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
          <GHLFormEmbed formId={a.formId} title={formTitle} audience={a.formAudience} />
        </motion.div>
      </div>
    </section>
  );
}
