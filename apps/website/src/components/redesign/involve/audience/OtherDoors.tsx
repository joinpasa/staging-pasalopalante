import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { AUDIENCES, type AudienceKey } from "../audiences";
import { useInvolveCopy } from "../copy";
import { useDoorText } from "../hub/Doors";

const ALL: AudienceKey[] = ["schools", "nonprofits", "companies", "municipalities", "ambassadors", "partners"];

/** "Not quite you? Try another door": the other audience pages as small colour doors with their photo. */
export default function OtherDoors({ current }: { current: AudienceKey }) {
  const c = useInvolveCopy().common;
  const text = useDoorText();
  const reduce = useReducedMotion();
  const others = ALL.filter((k) => k !== current);

  return (
    <section className="border-t border-pkf-hair bg-white py-20 md:py-24">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-14">
        <RiseHeadline
          className="display-md text-pkf-navy"
          lines={[
            { className: "hl-light", segs: [{ text: c.otherDoors1 }] },
            { className: "hl-heavy", segs: [{ text: c.otherDoors2 }] },
          ]}
        />
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-5">
          {others.map((k, i) => {
            const a = AUDIENCES[k];
            const d = text[k];
            const ink = a.ink === "white" ? "text-white" : "text-pkf-navy";
            return (
              <motion.li
                key={k}
                initial={reduce ? false : { opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -8% 0px" }}
                transition={{ duration: 0.7, ease: EASE, delay: i * 0.07 }}
              >
                <Link to={a.path} className="group block h-full overflow-hidden rounded-[6px]" style={{ background: a.color }}>
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={a.photo.src}
                      srcSet={a.photo.srcSet}
                      sizes="(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 50vw"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.06]"
                      style={{ objectPosition: a.photo.position }}
                    />
                  </div>
                  <div className={`flex items-start justify-between gap-2 p-4 ${ink}`}>
                    <span className="text-[1.02rem] font-850 leading-tight md:text-lg">{d.title}</span>
                    <ArrowRight size={18} className="mt-1 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
