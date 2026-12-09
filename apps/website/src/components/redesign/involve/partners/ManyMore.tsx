import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { PartnerEntry } from "@/hooks/usePartnerDirectory";
import { EASE } from "@/lib/motion";

/** A small deck of the next partners' logos that fans open when it comes into view: there are more behind these. */
export function LogoFan({ logos, size = 60 }: { logos: PartnerEntry[]; size?: number }) {
  const reduce = useReducedMotion();
  const cards: (PartnerEntry | null)[] = logos.slice(0, 3);
  while (cards.length < 3) cards.push(null);
  // drawn back to front: the first logo sits on top, the other two fan out behind it
  const spread = [
    { rotate: 0, x: 0, y: 0 },
    { rotate: -11, x: -size * 0.46, y: size * 0.06 },
    { rotate: 10, x: size * 0.46, y: size * 0.08 },
  ];
  return (
    <div className="relative shrink-0" style={{ width: size * 2.05, height: size * 1.2 }} aria-hidden="true">
      {[2, 1, 0].map((i) => {
        const p = cards[i];
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 flex items-center justify-center overflow-hidden rounded-[4px] bg-white shadow-[0_0_0_1px_rgba(14,35,75,0.12),0_14px_22px_-14px_rgba(14,35,75,0.55)]"
            style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
            initial={reduce ? false : { rotate: 0, x: 0, y: 0 }}
            whileInView={spread[i]}
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
            transition={{ duration: 0.9, ease: EASE, delay: 0.25 + (2 - i) * 0.06 }}
          >
            {p?.logoUrl ? (
              <img src={p.logoUrl} alt="" loading="lazy" decoding="async" className={`max-h-[72%] max-w-[78%] object-contain ${p.dark ? "rounded-[2px] bg-pkf-sky p-1" : ""}`} />
            ) : i === 0 ? (
              <Plus size={size * 0.42} strokeWidth={3} className="text-pkf-navy" />
            ) : null}
          </motion.span>
        );
      })}
    </div>
  );
}

/**
 * The end of every partner group (Chin, 8 Dec 2026: "don't make it seem like that's it, say and many more"): a block
 * in the group's colour with the next few logos fanned out, the words, one line, and the ways on (see all, join).
 * `band` is a full-width row under a logo wall; `tile` is a card at the end of a directory grid.
 */
export default function ManyMore({
  variant,
  color,
  ink,
  logos,
  title,
  body,
  children,
}: {
  variant: "band" | "tile";
  color: string;
  ink: "navy" | "white";
  logos: PartnerEntry[];
  title: string;
  body: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const text = ink === "white" ? "text-white" : "text-pkf-navy";

  if (variant === "tile") {
    return (
      <motion.div
        className={`flex h-full min-h-[220px] flex-col justify-between gap-5 rounded-[4px] p-5 ${text}`}
        style={{ background: color }}
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -6% 0px" }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <LogoFan logos={logos} size={52} />
        <div>
          <p className="text-[1.7rem] font-850 leading-[1.02] tracking-[-0.03em]">{title}</p>
          <p className="mt-2 text-base font-semibold leading-snug">{body}</p>
          <div className="mt-3 flex flex-wrap gap-x-5">{children}</div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className={`mt-6 flex flex-col gap-5 rounded-[6px] px-5 py-6 sm:flex-row sm:items-center sm:justify-between md:px-8 md:py-7 ${text}`}
      style={{ background: color }}
      initial={reduce ? false : { opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center md:gap-6">
        <LogoFan logos={logos} size={56} />
        <div>
          <p className="font-850 leading-[1] tracking-[-0.035em]" style={{ fontSize: "clamp(1.8rem, 1.2rem + 1.8vw, 2.9rem)" }}>
            {title}
          </p>
          <p className="mt-1.5 text-[0.98rem] font-semibold leading-snug">{body}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-7 gap-y-1 sm:justify-end">{children}</div>
    </motion.div>
  );
}

/** A plain text link in the block's ink: thick underline that fills in on hover. */
export function manyMoreLink(ink: "navy" | "white") {
  const line = ink === "white" ? "decoration-white/50 hover:decoration-white" : "decoration-pkf-navy/35 hover:decoration-pkf-navy";
  return `group inline-flex min-h-[44px] items-center gap-1.5 text-[0.98rem] font-850 underline decoration-[3px] underline-offset-[6px] transition-colors ${line}`;
}
