import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import MinimalFooter from "@/components/MinimalFooter";
import SEO from "@/components/SEO";
import ShareActFlow from "@shared/components/share/ShareActFlow";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useUI } from "@shared/contexts/UIContext";
import { EASE } from "@/lib/motion";
import { RiseHeadline } from "@/components/home/motion";
import ShareStage from "@/components/redesign/act/ShareStage";
import { useActCopy, useCurated } from "@/components/redesign/act/copy";
import "@/components/redesign/act/act.css";

/**
 * Dec 2026 redesign: sharing an act is a moment of its own, on white. The stage on the left reads "Kindness given",
 * "received" or "seen" over a real photo, and follows the choice made in the form (it listens for clicks on the
 * form's own mode buttons, so the shared form stays exactly as it is). The form sits on the right under the logos,
 * restyled from outside (act.css, .act-share-form). Close still goes back, as before.
 */
function Inner() {
  const { t } = useLanguage();
  const ac = useActCopy();
  const curated = useCurated();
  const reduce = useReducedMotion();
  const { setLocalShareFlowOpen } = useUI();
  const navigate = useNavigate();
  const formRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState(0);

  useEffect(() => {
    setLocalShareFlowOpen(true);
    return () => setLocalShareFlowOpen(false);
  }, [setLocalShareFlowOpen]);

  // the form's first row of three buttons is its mode switch (gave, received, saw)
  const onFormClick = (e: React.MouseEvent) => {
    const btn = (e.target as HTMLElement).closest("button");
    const row = formRef.current?.querySelector(".grid.grid-cols-3");
    if (!btn || !row || btn.parentElement !== row) return;
    const i = Array.from(row.children).indexOf(btn);
    if (i >= 0) setMode(i);
  };

  const photos = [
    { src: "/act/hands-card-700.webp", srcSet: "/act/hands-card-700.webp 700w", pos: "50% 60%", alt: ac.share.altGave },
    { src: "/act/smile-card-1100.webp", srcSet: "/act/smile-card-1100.webp 1100w", pos: "30% 40%", alt: ac.share.altReceived },
    { src: "/act/friends3-1200.webp", srcSet: "/act/friends3-800.webp 800w, /act/friends3-1200.webp 1200w", pos: "50% 40%", alt: ac.share.altSaw },
  ];

  return (
    <main className="act-split act-split--share">
      <button type="button" onClick={() => navigate(-1)} aria-label="Close" title={ac.share.close} className="act-close">
        <X size={22} strokeWidth={2.6} />
      </button>

      <section className="act-split__stage h-[520px] sm:h-[620px] lg:h-auto" aria-hidden="true">
        <ShareStage mode={mode} line1={ac.share.stageLine1} words={ac.share.stageWords} photos={photos} />
      </section>

      <section className="act-split__panel">
        <div className="mx-auto max-w-[620px]">
          <Link to="/" className="mb-10 inline-flex min-h-[44px] items-center gap-4" aria-label={ac.share.home}>
            <img
              src="/logo-PKF-horizontal-color.png"
              srcSet="/logo-PKF-horizontal-color.png 1x, /logo-PKF-horizontal-color@2x.png 2x"
              alt="Kindness Forward"
              className="h-9 w-auto"
            />
            <span className="h-8 w-px bg-pkf-hair" aria-hidden="true" />
            <img src="/logo-PPL.png" alt="Pásalo Pa'lante" width={940} height={474} className="h-8 w-auto" />
          </Link>

          {curated ? (
            <RiseHeadline
              as="h1"
              play="load"
              className="act-h1 act-h1--panel text-pkf-navy"
              lines={[
                { segs: [{ text: ac.share.line1 }], className: "hl-light" },
                { segs: [{ text: ac.share.line2, className: "tag-bar tag-bar--magenta act-tilt-l", whole: true }], className: "hl-heavy mt-2" },
              ]}
            />
          ) : (
            <h1 className="act-h1 act-h1--panel hl-heavy text-pkf-navy">{t.share.sectionHeading}</h1>
          )}
          <motion.p
            className="lede mt-6 max-w-[46ch] font-medium"
            {...(reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: EASE, delay: 0.35 } })}
          >
            {ac.share.body}
          </motion.p>

          <div ref={formRef} className="act-share-form mt-10" onClickCapture={onFormClick}>
            <ShareActFlow onClose={() => navigate(-1)} />
          </div>
        </div>
        <MinimalFooter />
      </section>
    </main>
  );
}

export default function SharePage() {
  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Share an Act of Kindness — Kindness Forward"
        description="Share an act of kindness — given, received, or witnessed — and add a new ripple to the global Pásalo Pa'lante wave."
        path="/share"
      />
      <Inner />
    </div>
  );
}
