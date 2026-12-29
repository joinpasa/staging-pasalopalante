import { useSearchParams, Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

import { useLanguage } from "@shared/contexts/LanguageContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import CommitFlow from "@/components/commit/CommitFlow";
import CommitRoles from "@/components/commit/CommitRoles";
import { usePledgeTotal } from "@/components/home/data";
import { EASE } from "@/lib/motion";
import PledgeStage, { STAGE_RIBBON } from "@/components/redesign/act/PledgeStage";
import PledgeThanks from "@/components/redesign/act/PledgeThanks";
import RollingNumber from "@/components/brand/RollingNumber";
import { localeFor, useActCopy } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

const GRANDMA = {
  src: "/act/grandma-cut-800.webp",
  srcSet: "/act/grandma-cut-800.webp 800w, /act/grandma-cut-1200.webp 1200w",
  aspect: 1200 / 1580,
};

/** The live count of acts pledged (pledge_totals), rolling. Never "acts logged" here (team, 3 Dec). */
export function PledgeCount({ className = "" }: { className?: string }) {
  const { lang } = useLanguage();
  const ac = useActCopy();
  const { data: pledged } = usePledgeTotal();
  return (
    <div className={`act-count ${className}`}>
      <span className="act-count__num text-pkf-navy">
        <RollingNumber value={pledged} locale={localeFor(lang)} placeholder="0" />
      </span>
      <span className="act-count__label">
        {ac.counter.label}
        <br />
        <span className="text-pkf-magenta">{ac.counter.goal}</span>
      </span>
      <span className="act-count__note">
        <span className="act-live-dot" aria-hidden="true" />
        {ac.counter.live}
      </span>
    </div>
  );
}

function Inner() {
  const ac = useActCopy();
  const reduce = useReducedMotion();
  const [params] = useSearchParams();
  const sentTo = params.get("sent");

  if (sentTo) return <PledgeThanks email={sentTo} />;

  return (
    <main>
      <div className="act-split">
        <section className="act-split__stage h-[600px] sm:h-[680px] lg:h-auto" aria-label={`${ac.commit.line1} ${ac.commit.giant}`}>
          <PledgeStage
            bg="var(--pkf-sky)"
            eyebrow={ac.season}
            eyebrowClass="tag-bar tag-bar--gold"
            line1={ac.commit.line1}
            giant={ac.commit.giant}
            giantClass="text-pkf-magenta"
            cut={{ ...GRANDMA, alt: ac.commit.photoAlt }}
            headLevel={{ wide: 0.6, phone: 0.78 }}
            cutBleed={0.12}
            cutBleedPhone={0.16}
            tone="sun"
            ribbon={STAGE_RIBBON}
            corner={<div className="max-sm:hidden"><PledgeCount /></div>}
          />
        </section>

        <section className="act-split__panel" aria-labelledby="pledge-title">
          <div className="mx-auto max-w-[600px]">
            <h1 id="pledge-title" className="sr-only">
              {ac.commit.line1} {ac.commit.giant}
            </h1>
            <motion.p
              className="lede mb-8 max-w-[46ch] font-semibold"
              {...(reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: EASE, delay: 0.3 } })}
            >
              {ac.commit.lede}
            </motion.p>
            <div className="mb-8 sm:hidden"><PledgeCount /></div>
            <CommitFlow />
            <p className="mt-12 border-t-2 border-pkf-hair pt-6 text-[0.97rem] font-semibold">
              {ac.commit.shareInstead}{" "}
              <Link to="/share" className="act-link">
                {ac.commit.shareInsteadCta}
              </Link>
            </p>
          </div>
        </section>
      </div>
      <CommitRoles />
    </main>
  );
}

export default function CommitPage() {
  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Make your kindness pledge | Kindness Forward"
        description="Someone near you could have a better day because of you. Pledge your kind acts in about a minute, on your own or with a whole group."
        path="/commit"
      />
      <Navbar />
      <Inner />
      <Footer />
    </div>
  );
}
