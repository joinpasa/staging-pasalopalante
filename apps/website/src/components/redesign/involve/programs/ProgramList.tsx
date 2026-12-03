import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useUI } from "@shared/contexts/UIContext";
import { FadeUp, Magnetic } from "@/components/home/motion";
import waterPhoto from "@/assets/trail2-kindness-water-delivery.jpg";
import volunteersPhoto from "@/assets/getinvolved-build-1.jpg";
import civicPhoto from "@/assets/getinvolved-door-2.jpg";
import { useInvolveCopy } from "../copy";
import { LoopVideo } from "../ui";

type Media = { kind: "img"; src: string; position?: string } | { kind: "video"; name: string; base: string; mp4Only?: boolean; position?: string };

// order matches copy.programs.list; colours run through the brand palette
const PROGRAMS: { color: string; media: Media; to: string | "share" }[] = [
  { color: "#00a3e0", media: { kind: "video", name: "step-pledge", base: "/home/video/", mp4Only: true }, to: "/commit" },
  { color: "#f37023", media: { kind: "img", src: waterPhoto, position: "50% 40%" }, to: "/commit" },
  { color: "#fdb813", media: { kind: "img", src: volunteersPhoto, position: "50% 35%" }, to: "/get-involved/ambassadors" },
  { color: "#d81b60", media: { kind: "img", src: "/involve/img/schools-720.webp", position: "50% 55%" }, to: "/get-involved/schools" },
  { color: "#39b54a", media: { kind: "img", src: civicPhoto, position: "50% 30%" }, to: "/partners/apply" },
  { color: "#00b2a9", media: { kind: "video", name: "pr-seaside", base: "/home/video/", mp4Only: true }, to: "share" },
];

function MediaFill({ m, alt }: { m: Media; alt: string }) {
  if (m.kind === "video") return <LoopVideo name={m.name} base={m.base} mp4Only={m.mp4Only} label={alt} objectPosition={m.position} />;
  return <img src={m.src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: m.position }} />;
}

/**
 * The six programs on white. On wide screens a framed photo sits on the left and stays put while the programs scroll
 * past on the right; as each one reaches the middle of the screen its own photo wipes up into the frame and the
 * colour block behind it changes to the program's colour. On phones each program carries its own photo.
 */
export default function ProgramList() {
  const c = useInvolveCopy().programs;
  const { openShareModal } = useUI();
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="programs" className="scroll-mt-20 bg-white py-16 text-pkf-navy md:py-24">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-5 md:px-10 lg:grid-cols-12 lg:gap-14 lg:px-14">
        {/* the frame that stays (wide screens only) */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-[110px] py-6">
            <div className="relative mx-auto aspect-[4/5] max-h-[calc(100svh-170px)] w-full max-w-[480px]">
              <div
                aria-hidden="true"
                className="absolute -bottom-5 -right-5 left-10 top-10 rounded-[6px] transition-colors duration-700 ease-out-soft"
                style={{ background: PROGRAMS[active].color }}
              />
              {/* .photo-card sets position: relative, so it fills an absolute wrapper rather than taking `absolute` itself */}
              <div className="absolute inset-0 rotate-[-1deg]">
              <div className="photo-card h-full w-full">
                {PROGRAMS.map((p, i) => (
                  <div
                    key={i}
                    className="absolute inset-0 transition-[clip-path] duration-[900ms]"
                    style={{
                      clipPath: i === active ? "inset(0% 0% 0% 0%)" : i < active ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)",
                      transitionTimingFunction: "cubic-bezier(0.77, 0, 0.18, 1)",
                      zIndex: i === active ? 2 : 1,
                    }}
                    aria-hidden={i !== active}
                  >
                    <MediaFill m={p.media} alt={c.list[i].alt} />
                  </div>
                ))}
              </div>
              </div>
              <span className="tag-bar tag-bar--white absolute -left-4 bottom-8 z-[3] rotate-[-2deg] text-xl font-850" aria-hidden="true">
                {c.list[active].title}
              </span>
            </div>
          </div>
        </div>

        <ol className="lg:col-span-7">
          {PROGRAMS.map((p, i) => {
            const k = c.list[i];
            const btn = (
              <>
                {k.cta}
                <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
              </>
            );
            return (
              <li
                key={k.title}
                ref={(el) => (refs.current[i] = el)}
                data-i={i}
                className="flex flex-col justify-center border-t border-pkf-hair py-12 first:border-t-0 lg:min-h-[70vh] lg:py-16"
              >
                <motion.div
                  className="photo-card relative mb-8 aspect-[4/3] w-full lg:hidden"
                  initial={reduce ? false : { clipPath: "inset(0% 0% 100% 0%)" }}
                  whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
                  viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                  transition={{ duration: 1, ease: [0.77, 0, 0.18, 1] }}
                >
                  <MediaFill m={p.media} alt={k.alt} />
                  <span className="absolute inset-x-0 bottom-0 h-2" style={{ background: p.color }} aria-hidden="true" />
                </motion.div>
                <FadeUp>
                  <p className="tag-bar inline-block text-base font-extrabold md:text-lg" style={{ background: p.color, color: p.color === "#d81b60" ? "#fff" : "#0e234b" }}>
                    {k.who}
                  </p>
                </FadeUp>
                <FadeUp delay={0.05}>
                  <h2 className="display-md mt-5 font-850">{k.title}</h2>
                </FadeUp>
                <FadeUp delay={0.1}>
                  <p className="mt-5 max-w-[58ch] text-lg font-medium leading-relaxed">{k.body}</p>
                </FadeUp>
                <FadeUp delay={0.15} className="mt-8">
                  <Magnetic>
                    {p.to === "share" ? (
                      <button type="button" onClick={() => openShareModal()} className="inv-btn-navy">
                        {btn}
                      </button>
                    ) : (
                      <Link to={p.to} className="inv-btn-navy">
                        {btn}
                      </Link>
                    )}
                  </Magnetic>
                </FadeUp>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
