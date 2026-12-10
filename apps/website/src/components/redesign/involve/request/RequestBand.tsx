import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import ambassadorsPhoto from "@/assets/home/way-ambassadors.webp";
import { useInvolveCopy } from "../copy";

/** The page's address (App.tsx); /ambassadors on its own still goes to /partners. */
export const REQUEST_PATH = "/ambassadors/request";

/**
 * On the ambassadors page: "Already an ambassador? Need something? Tell the team", a sky block with a real photo of
 * ambassadors that slides open, and one white button to the request form.
 */
export default function RequestBand() {
  const c = useInvolveCopy().ambassadorRequest;
  const reduce = useReducedMotion();

  return (
    <section className="bg-white pb-20 md:pb-28" aria-labelledby="ambassador-request-band">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <div className="grid overflow-hidden rounded-[6px] bg-pkf-sky text-pkf-navy lg:grid-cols-12">
          <div className="relative z-[1] px-6 py-10 md:px-12 md:py-14 lg:col-span-7">
            <FadeUp>
              <p className="inv-kicker">{c.bandEyebrow}</p>
            </FadeUp>
            <RiseHeadline
              as="h2"
              className="display-lg mt-5"
              lines={[
                { className: "hl-light", segs: [{ text: c.band1 }] },
                { className: "hl-heavy", segs: [{ text: c.band2 }] },
              ]}
            />
            <span id="ambassador-request-band" className="sr-only">
              {c.band1} {c.band2}
            </span>
            <FadeUp delay={0.1}>
              <p className="mt-6 max-w-[48ch] text-lg font-semibold leading-relaxed">{c.bandBody}</p>
            </FadeUp>
            <FadeUp delay={0.2} className="mt-8">
              <Magnetic>
                <Link to={REQUEST_PATH} className="inv-btn-white">
                  {c.bandCta}
                  <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                </Link>
              </Magnetic>
            </FadeUp>
          </div>
          <motion.div
            className="relative min-h-[240px] sm:min-h-[320px] lg:col-span-5 lg:min-h-0"
            initial={reduce ? false : { clipPath: "inset(0% 0% 0% 100%)" }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
            viewport={{ once: true, margin: "0px 0px -12% 0px" }}
            transition={{ duration: 1.1, ease: [0.77, 0, 0.18, 1], delay: 0.15 }}
          >
            <img
              src={ambassadorsPhoto}
              alt={c.alt}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: "50% 45%" }}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
