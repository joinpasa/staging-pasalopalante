import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Mail } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import { usePledgeTotal } from "@/components/home/data";
import PledgeStage from "./PledgeStage";
import RollingNumber from "@/components/brand/RollingNumber";
import { FollowHandles, TagThree } from "./FollowShare";
import { localeFor, useActCopy } from "./copy";
import { pt } from "@/lib/ribbon";

const HUG = {
  src: "/act/hug-cut-800.webp",
  srcSet: "/act/hug-cut-800.webp 800w, /act/hug-cut-1200.webp 1200w",
  aspect: 1200 / 1364,
};

/**
 * The moment after a pledge (/commit?sent=email): the same split as the form, so it feels like the next frame of one
 * story. The block turns gold, the giant word becomes "thank you" behind two people hugging, and the ribbon sweeps
 * on behind them. The panel confirms the pledge, rolls the live count on by one (visual only: it lands on the live total),
 * says where the sign-in link went, then asks for the next three things in the team's order: follow and share, tag 3
 * friends, share a first act.
 */
export default function PledgeThanks({ email }: { email: string }) {
  const { t, lang } = useLanguage();
  const ac = useActCopy();
  const reduce = useReducedMotion();
  const { data: pledged } = usePledgeTotal();
  // visual only: the count first rolls up to one short of the live total, then on by one to land on it
  const [bumped, setBumped] = useState(false);
  useEffect(() => {
    if (!pledged || reduce) return;
    const id = window.setTimeout(() => setBumped(true), 2600);
    return () => window.clearTimeout(id);
  }, [pledged, reduce]);
  const shown = pledged && !bumped && !reduce ? pledged - 1 : pledged;

  const item = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 26 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.75, ease: EASE, delay: 0.5 + i * 0.12 },
        };

  return (
    <main className="act-split">
      <section className="act-split__stage h-[560px] sm:h-[640px] lg:h-auto" aria-hidden="true">
        <PledgeStage
          bg="var(--pkf-gold)"
          eyebrow={ac.sent.eyebrow}
          eyebrowClass="tag-bar tag-bar--magenta"
          line1={ac.sent.stageLine1}
          giant={ac.sent.stageGiant}
          giantClass="text-pkf-magenta"
          cut={{ ...HUG, alt: ac.sent.photoAlt }}
          headLevel={{ wide: 0.55, phone: 0.8 }}
          cutBleed={0.02}
          cutBleedPhone={0.06}
          tone="sky"
          ribbon={{
            wide: [pt(-0.1, 0.52), pt(0.34, 0.72), pt(0.74, 0.58), pt(1.12, 0.76)],
            phone: [pt(-0.12, 0.64), pt(0.5, 0.86), pt(1.12, 0.7)],
          }}
        />
      </section>

      <section className="act-split__panel">
        <div className="mx-auto max-w-[600px]">
          <RiseHeadline
            as="h1"
            play="load"
            className="act-h1 act-h1--panel text-pkf-navy"
            lines={[
              { segs: [{ text: ac.sent.line1 }], className: "hl-light" },
              { segs: [{ text: ac.sent.line2, className: "tag-bar tag-bar--gold", whole: true }], className: "hl-heavy mt-1" },
            ]}
          />
          <motion.p className="lede mt-6 max-w-[44ch] font-medium" {...item(0)}>
            {ac.sent.body}
          </motion.p>

          {/* the live count rolls on by one */}
          <motion.div className="mt-8 border-y-2 border-pkf-hair py-6" {...item(1)}>
            <p className="text-[clamp(2.6rem,1.6rem+3vw,4.2rem)] font-[850] leading-none tracking-[-0.045em] text-pkf-magenta">
              <RollingNumber value={shown} locale={localeFor(lang)} placeholder="0" />
            </p>
            <p className="mt-2 text-lg font-bold">{ac.counter.label}</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold opacity-80">
              <span className="act-live-dot" aria-hidden="true" />
              {ac.counter.live}. {ac.counter.goal}.
            </p>
          </motion.div>

          {/* where the sign-in link went */}
          <motion.div className="mt-8 flex gap-4 rounded-[6px] bg-pkf-sky p-5 text-white sm:p-6" {...item(2)}>
            <span className="grid h-12 w-12 flex-none place-items-center rounded-[4px] bg-white text-pkf-sky" aria-hidden="true">
              <Mail size={24} strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold">{ac.sent.inboxTitle}</h2>
              <p className="mt-1 break-words font-semibold leading-relaxed">
                {t.auth.magicSentBody.split("{email}").flatMap((seg, i, arr) =>
                  i < arr.length - 1 ? [seg, <strong key={i} className="font-extrabold text-pkf-navy">{email}</strong>] : [seg],
                )}
              </p>
              <p className="mt-3 text-sm font-extrabold">{t.share.checkInboxDidntGet}</p>
              <p className="text-sm font-medium leading-relaxed">{t.share.checkInboxUsePersonalHelper}</p>
            </div>
          </motion.div>

          {/* next: follow and share, tag 3, share an act */}
          <motion.h2 className="act-h2 mt-12 font-[850]" {...item(3)}>
            {ac.sent.nextTitle}
          </motion.h2>
          <ol className="mt-6 space-y-7">
            <motion.li className="grid grid-cols-[44px_minmax(0,1fr)] gap-4" {...item(4)}>
              <span className="act-role__num" style={{ background: "var(--pkf-orange)" }}>1</span>
              <div>
                <h3 className="text-xl font-extrabold">{ac.sent.followTitle}</h3>
                <p className="mt-1 font-medium">{ac.sent.followBody}</p>
                <FollowHandles className="mt-3" />
              </div>
            </motion.li>
            <motion.li className="grid grid-cols-[44px_minmax(0,1fr)] gap-4" {...item(5)}>
              <span className="act-role__num" style={{ background: "var(--pkf-sky)" }}>2</span>
              <div>
                <h3 className="text-xl font-extrabold">{ac.sent.tagTitle}</h3>
                <p className="mt-1 font-medium">{ac.sent.tagBody}</p>
                <TagThree className="mt-3" />
              </div>
            </motion.li>
            <motion.li className="grid grid-cols-[44px_minmax(0,1fr)] gap-4" {...item(6)}>
              <span className="act-role__num" style={{ background: "var(--pkf-magenta)" }}>3</span>
              <div>
                <h3 className="text-xl font-extrabold">{ac.sent.actTitle}</h3>
                <p className="mt-1 font-medium">{ac.sent.actBody}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link to="/share" className="btn-pkf">
                    {ac.sent.actCta}
                    <ArrowRight size={20} className="btn-arrow" aria-hidden="true" />
                  </Link>
                  <Link to="/get-involved" className="act-link">
                    {ac.sent.waysCta}
                  </Link>
                </div>
              </div>
            </motion.li>
          </ol>
        </div>
      </section>
    </main>
  );
}
