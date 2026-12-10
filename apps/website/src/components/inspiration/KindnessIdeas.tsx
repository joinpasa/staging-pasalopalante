import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@shared/components/ui/dialog";
import { useLanguage } from "@shared/contexts/LanguageContext";
import type { Translations } from "@shared/i18n/translations";
import { useUI } from "@shared/contexts/UIContext";
import ShareActFlow from "@shared/components/share/ShareActFlow";
import { FIELD } from "@/components/redesign/story/ui";
import { useStoryCopy } from "@/components/redesign/story/copy";

type CategoryKey = "words" | "time" | "money" | "hands" | "business" | "group";

// Dec 2026 redesign: each way of giving wears its own brand colour (ink is the text colour that reads on it)
const CATEGORIES: {
  key: CategoryKey;
  labelKey: Extract<keyof Translations["inspiration"], `category${string}`>;
  bg: string;
  ink: string;
}[] = [
  { key: "words", labelKey: "categoryWords", bg: FIELD.magenta, ink: "#ffffff" },
  { key: "time", labelKey: "categoryTime", bg: FIELD.sky, ink: FIELD.navy },
  { key: "money", labelKey: "categoryMoney", bg: FIELD.green, ink: FIELD.navy },
  { key: "hands", labelKey: "categoryHands", bg: FIELD.orange, ink: FIELD.navy },
  { key: "business", labelKey: "categoryBusiness", bg: FIELD.gold, ink: FIELD.navy },
  { key: "group", labelKey: "categoryGroup", bg: FIELD.coral, ink: FIELD.navy },
];
const TILTS = [-2, 1.5, -1, 2, -1.5, 1];

export default function KindnessIdeas() {
  const { t } = useLanguage();
  const story = useStoryCopy();
  const reduce = useReducedMotion();
  const { setLocalShareFlowOpen } = useUI();
  const [active, setActive] = useState<CategoryKey>("words");
  const [openIdea, setOpenIdea] = useState<string | null>(null);

  const ideas = useMemo(() => {
    const all: Record<CategoryKey, readonly { title: string; why: string }[]> = t.inspiration.ideas;
    return (all[active] || []).slice(0, 6);
  }, [t, active]);
  const tone = CATEGORIES.find((c) => c.key === active) ?? CATEGORIES[0];
  const filterLabel = t.inspiration.ideasFilterLabel.replace(/[:：]\s*$/, "");

  useEffect(() => {
    setLocalShareFlowOpen(openIdea !== null);
    return () => setLocalShareFlowOpen(false);
  }, [openIdea, setLocalShareFlowOpen]);

  return (
    <section id="ideas" className="scroll-mt-28 bg-white pb-24 pt-8 md:pb-32 md:pt-12">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <h2 className="display-lg text-pkf-navy lg:col-span-8">
            <span className="hl-light block text-[0.6em] leading-[1.15]">{t.inspiration.ideasHeading}</span>
            <span className="hl-heavy block">{filterLabel}</span>
          </h2>
          <p className="max-w-[42ch] text-[1.05rem] font-medium leading-[1.65] text-pkf-navy lg:col-span-4 lg:pb-2">{t.inspiration.ideasBody}</p>
        </div>

        {/* the ways of giving, as tag bars that finish the sentence above */}
        <div className="mt-8 flex flex-wrap gap-x-3 gap-y-4 md:mt-10" role="group" aria-label={filterLabel}>
          {CATEGORIES.map((c, i) => {
            const isActive = c.key === active;
            return (
              <motion.button
                key={c.key}
                type="button"
                onClick={() => setActive(c.key)}
                aria-pressed={isActive}
                className="min-h-[46px] px-4 py-2 text-lg font-extrabold leading-tight md:px-5 md:text-[1.4rem]"
                style={{
                  borderRadius: 3,
                  background: isActive ? c.bg : "#ffffff",
                  color: isActive ? c.ink : FIELD.navy,
                  boxShadow: isActive ? "0 16px 26px -18px rgba(14,35,75,0.7)" : `inset 0 0 0 3px ${c.bg}`,
                }}
                initial={false}
                animate={{ rotate: isActive ? TILTS[i] : 0, scale: isActive ? 1.06 : 1 }}
                whileHover={reduce ? undefined : { rotate: TILTS[i] / 2, y: -2 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
              >
                {t.inspiration[c.labelKey]}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-14 lg:grid-cols-3 lg:gap-7"
          >
            {ideas.map((idea, i) => {
              // the first idea of each way is filled with its colour; the rest are white cards with a colour bar
              const filled = i === 0;
              const ink = filled ? tone.ink : FIELD.navy;
              return (
                <motion.div
                  key={`${active}-${i}`}
                  className="flex flex-col p-6 md:p-7"
                  style={{
                    borderRadius: 6,
                    background: filled ? tone.bg : "#ffffff",
                    color: ink,
                    boxShadow: filled ? "0 26px 40px -30px rgba(14,35,75,0.6)" : "0 0 0 1px #dcecf5, 0 26px 40px -30px rgba(14,35,75,0.4)",
                  }}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: i * 0.06 }}
                >
                  <span aria-hidden="true" className="block h-2 w-14" style={{ background: filled ? "#ffffff" : tone.bg, borderRadius: 1 }} />
                  <h3 className="mt-5 text-[1.3rem] font-extrabold leading-snug tracking-[-0.01em] md:text-[1.4rem]">{idea.title}</h3>
                  <p className="mb-6 mt-2 flex-1 text-[0.98rem] font-medium leading-relaxed">{idea.why}</p>
                  <button
                    type="button"
                    onClick={() => setOpenIdea(idea.title)}
                    className={
                      filled
                        ? "inline-flex min-h-[46px] items-center gap-2 self-start rounded-[4px] bg-white px-4 text-[0.95rem] font-extrabold text-pkf-navy transition-transform hover:-translate-y-0.5"
                        : "group/share -my-2 inline-flex min-h-[44px] items-center gap-2 self-start text-[0.95rem] font-extrabold text-pkf-magenta"
                    }
                  >
                    <span className={filled ? undefined : "border-b-2 border-pkf-magenta pb-0.5"}>{t.inspiration.shareThis}</span>
                    <ArrowRight size={17} aria-hidden="true" className="transition-transform group-hover/share:translate-x-1" />
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
        <p className="mt-10 text-base font-semibold text-pkf-navy/80">{story.ideas.shareHint}</p>
      </div>

      <Dialog open={openIdea !== null} onOpenChange={(o) => !o && setOpenIdea(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-[6px]" data-lenis-prevent>
          <DialogHeader>
            <DialogTitle className="text-2xl font-extrabold text-pkf-navy">
              {t.share.sectionHeading}
            </DialogTitle>
          </DialogHeader>
          <div className="pt-2 pb-2">
            <ShareActFlow
              initialMode="performed"
              initialDescription={openIdea ?? ""}
              onClose={() => setOpenIdea(null)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
