import { ExternalLink, Smartphone, Watch } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { DriftImg, Parallax } from "./scroll";
import { Wipe } from "@/components/redesign/story/ui";
import { trackEvent } from "@/lib/analytics";
import { PHOTOS, intruthAppStore, intruthPlay, intruthUrl } from "./config";
import { useMeditationCopy } from "./copy";

/*
 * IN TRUTH, our partner: "encourage them to download the app" (Chin). What it does, in the checked wording: with a Garmin
 * or another supported wearable it reads beat-to-beat heart data to estimate how you feel and gives a Regulation Score;
 * without one, its journal check-ins. Adults only (the app is rated 18+). Every link carries our campaign tags.
 */

export default function InTruthBlock() {
  const m = useMeditationCopy();
  const reduce = useReducedMotion();
  const fade = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "0px 0px -10% 0px" },
    transition: { duration: 0.8, ease: EASE, delay },
  });
  const click = (placement: string) => () => trackEvent("intruth_app_click", { placement, page: "meditation_day" });

  return (
    <section id="intruth" className="relative scroll-mt-24 overflow-hidden bg-white pb-14 pt-20 md:py-28">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-14 lg:px-14">
        {/* a real pause under a real sky */}
        <div className="relative order-2 lg:order-1 lg:col-span-5">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px]">
            <Parallax className="!absolute" style={{ left: "-6%", top: "10%", width: "70%", bottom: "-5%" }} from={70} to={-50}>
              <motion.span
                aria-hidden="true"
                className="absolute inset-0"
                style={{ background: "#39b54a", borderRadius: 6 }}
                initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
                whileInView={{ clipPath: "inset(0 0% 0 0)" }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{ duration: 1, ease: [0.77, 0, 0.18, 1] }}
              />
            </Parallax>
            <Wipe from="bottom" className="photo-card !absolute" style={{ left: "8%", top: "0%", width: "86%", height: "94%" }}>
              <DriftImg
                src={PHOTOS.sit.src}
                srcSet={`${PHOTOS.sit.small} 560w, ${PHOTOS.sit.src} 900w`}
                sizes="(min-width: 1024px) 400px, 80vw"
                alt={m.intruth.photoAlt}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: "50% 35%" }}
              />
            </Wipe>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-7">
          {/* the partner's official logo, straight on the page */}
          <motion.img {...fade()} src="/partners/corporate_intruth.svg" alt="InTruth" loading="lazy" className="mb-7 h-6 w-auto md:h-7" />
          <RiseHeadline
            className="display-lg text-pkf-navy"
            lines={[
              { segs: [{ text: m.intruth.h2a, className: "hl-light" }], className: "text-[0.62em] leading-[1.25]" },
              { segs: [{ text: m.intruth.h2b, className: "hl-heavy" }] },
            ]}
          />
          <motion.p {...fade(0.08)} className="lede mt-6 max-w-[40rem] font-medium">
            {m.intruth.body}
          </motion.p>

          <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <motion.div {...fade(0.1)} className="flex flex-col gap-3 rounded-[6px] p-6 text-pkf-navy md:p-7" style={{ background: "#00a3e0" }}>
              <span className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-white" aria-hidden="true">
                <Watch size={22} />
              </span>
              <h3 className="text-xl font-extrabold leading-snug">{m.intruth.wearT}</h3>
              <p className="text-[0.98rem] font-semibold leading-relaxed">{m.intruth.wearB}</p>
            </motion.div>
            <motion.div {...fade(0.18)} className="flex flex-col gap-3 rounded-[6px] p-6 text-pkf-navy md:p-7" style={{ background: "#fdb813" }}>
              <span className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-white" aria-hidden="true">
                <Smartphone size={22} />
              </span>
              <h3 className="text-xl font-extrabold leading-snug">{m.intruth.noWearT}</h3>
              <p className="text-[0.98rem] font-semibold leading-relaxed">{m.intruth.noWearB}</p>
            </motion.div>
          </div>

          <motion.div {...fade(0.22)} className="mt-8 flex flex-wrap items-center gap-3">
            <a href={intruthAppStore("app_store")} target="_blank" rel="noopener noreferrer" onClick={click("app_store")} className="btn-pkf text-base">
              {m.intruth.appStore}
            </a>
            <a href={intruthPlay("google_play")} target="_blank" rel="noopener noreferrer" onClick={click("google_play")} className="btn-pkf-line text-base">
              {m.intruth.play}
            </a>
            <a
              href={intruthUrl("meditation_section")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={click("website")}
              className="inline-flex min-h-11 items-center gap-1.5 px-2 text-base font-bold text-pkf-navy underline decoration-pkf-sky decoration-2 underline-offset-4 hover:text-pkf-magenta"
            >
              {m.intruth.site} <ExternalLink size={15} aria-hidden="true" />
            </a>
          </motion.div>
          <p className="mt-4 text-sm font-semibold text-pkf-navy/80">{m.intruth.adults}</p>
        </div>
      </div>
    </section>
  );
}
