import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { smoothScrollTo } from "@shared/lib/smoothScrollTo";
import { EASE } from "@/lib/motion";
import { FadeUp, Magnetic, RiseHeadline } from "@/components/home/motion";
import type { AudienceConfig } from "../audiences";
import { useInvolveCopy } from "../copy";
import { WrappedPhoto } from "../ui";

export interface HeroSticker {
  value: string;
  label: string;
}

/**
 * The audience hero: a white ground with the audience's colour as a label and as a block behind a big real photo of
 * adults (or a clip), a two-weight headline, the page's existing short intro and one call to action. A thick ribbon
 * wraps the photo, drawn once behind it and once in front across its lower corner only, never over a face.
 */
export default function AudienceHero({
  a,
  label,
  line1,
  line2,
  body,
  alt,
  sticker,
  secondary,
  videoLabel,
  back,
  cta,
  aside,
}: {
  /** the colour, photo and ribbon (an audience's config, or any page in the same family) */
  a: Pick<AudienceConfig, "color" | "ink" | "ribbon" | "photo" | "video" | "flip">;
  label: string;
  line1: string;
  line2: string;
  body: string;
  alt: string;
  sticker?: HeroSticker;
  secondary?: { src: string; alt: string; position?: string };
  videoLabel?: string;
  /** where the small link above the label goes (default: all the ways to take part) */
  back?: { to: string; label: string };
  /** the button's words (default: fill in the form); it always scrolls to #form */
  cta?: string;
  /** a line under the button */
  aside?: ReactNode;
}) {
  const c = useInvolveCopy().common;
  const reduce = useReducedMotion();
  const flip = !!a.flip;

  return (
    <section className="relative isolate overflow-hidden bg-white text-pkf-navy">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 pb-16 pt-8 md:px-10 md:pb-20 md:pt-12 lg:min-h-[calc(92svh-72px)] lg:grid-cols-12 lg:gap-10 lg:px-14 lg:py-14">
        <div className={`relative z-[3] lg:col-span-7 ${flip ? "lg:order-2 lg:col-start-6" : ""}`}>
          <FadeUp y={12}>
            <Link to={back?.to ?? "/get-involved"} className="group inline-flex min-h-[44px] items-center gap-2 text-sm font-bold">
              <ArrowLeft size={16} className="transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
              {back?.label ?? c.back}
            </Link>
          </FadeUp>
          <motion.p
            className="tag-bar mt-6 inline-block rotate-[-1.5deg] text-lg font-extrabold md:text-xl"
            style={{ background: a.color, color: a.ink === "white" ? "#fff" : "#0e234b" }}
            initial={reduce ? false : { clipPath: "inset(0% 100% 0% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
          >
            {label}
          </motion.p>
          <RiseHeadline
            as="h1"
            play="load"
            delay={0.2}
            className="display-hero mt-5"
            lines={[
              { className: "hl-light", segs: [{ text: line1 }] },
              { className: "hl-heavy", segs: [{ text: line2 }] },
            ]}
          />
          <FadeUp delay={0.5}>
            <p className="lede mt-7 max-w-[54ch] font-medium">{body}</p>
          </FadeUp>
          <FadeUp delay={0.65} className="mt-9">
            <Magnetic>
              <button type="button" onClick={() => smoothScrollTo("form")} className="inv-btn-navy">
                {cta ?? c.formCta}
                <ArrowDown size={20} className="btn-arrow" aria-hidden="true" />
              </button>
            </Magnetic>
          </FadeUp>
          {aside && <FadeUp delay={0.8}>{aside}</FadeUp>}
        </div>

        {/* media: real photo or clip on a block of the audience colour, wrapped by the ribbon */}
        <div className={`relative z-[2] lg:col-span-5 ${flip ? "lg:order-1 lg:col-start-1 lg:row-start-1" : ""}`}>
          <WrappedPhoto
            src={a.photo.src}
            srcSet={a.photo.srcSet}
            sizes="(min-width: 1024px) 560px, 92vw"
            alt={videoLabel ?? alt}
            aspect={a.photo.aspect}
            position={a.video?.position ?? a.photo.position}
            video={a.video ? { name: a.video.name } : undefined}
            tone={a.ribbon}
            flip={flip}
            play="load"
            eager
            block={a.color}
          >
            {secondary && (
              <motion.div
                className={`absolute z-[3] hidden w-[42%] sm:block ${flip ? "-end-4 top-0 rotate-[3deg] md:-end-10" : "-start-4 top-0 rotate-[-3deg] md:-start-10"}`}
                initial={reduce ? false : { y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.9, ease: EASE, delay: 0.9 }}
              >
                <div className="photo-card aspect-[4/3] w-full">
                  <img src={secondary.src} alt={secondary.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: secondary.position }} />
                </div>
              </motion.div>
            )}
            {sticker && (
              <motion.div
                className={`absolute z-[4] max-w-[240px] rounded-[4px] bg-white px-5 py-4 text-pkf-navy shadow-[0_0_0_1px_#dcecf5,0_24px_40px_-24px_rgba(14,35,75,0.6)] ${flip ? "-start-2 bottom-0 rotate-[-2deg] md:-start-8" : "-end-2 bottom-0 rotate-[2deg] md:-end-8 lg:bottom-[12%]"}`}
                initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18, delay: 1.3 }}
              >
                <p className="text-[2rem] font-850 leading-none tracking-[-0.03em] tabular">{sticker.value}</p>
                <p className="mt-1.5 text-sm font-bold leading-snug">{sticker.label}</p>
              </motion.div>
            )}
          </WrappedPhoto>
        </div>
      </div>
    </section>
  );
}
