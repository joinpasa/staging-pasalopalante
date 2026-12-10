import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Lightbulb, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@shared/components/ui/dialog";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useUI } from "@shared/contexts/UIContext";
import ShareActFlow from "@shared/components/share/ShareActFlow";
import { useAccountIdeas } from "@/hooks/useAccountData";
import { useAccountCopy } from "./copy";
import { SkeletonBlock, useDemoGuard } from "./ui";

/** Today's idea for an act of kindness, with "I did this" opening the share flow. */
export default function InspirationCard() {
  const { t, lang } = useLanguage();
  const { c } = useAccountCopy();
  const { setLocalShareFlowOpen } = useUI();
  const guard = useDemoGuard();
  const { data: ideas, isLoading, isError, refresh } = useAccountIdeas(lang);
  const [idx, setIdx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => setIdx(0), [lang]);
  useEffect(() => {
    setLocalShareFlowOpen(open);
    return () => setLocalShareFlowOpen(false);
  }, [open, setLocalShareFlowOpen]);

  async function next() {
    if (!ideas?.length) return;
    if (idx + 1 < ideas.length) return setIdx(idx + 1);
    setRefreshing(true);
    try {
      await refresh();
      setIdx(0);
    } catch {
      toast.error(c.ideaError);
    } finally {
      setRefreshing(false);
    }
  }

  const idea = ideas?.[idx];

  return (
    <section className="overflow-hidden rounded-[3px] bg-[#fdb813] text-[#0e234b]">
      <div className="flex items-stretch">
        <div className="min-w-0 flex-1 p-5 md:p-7">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="m-0 flex items-center gap-1.5 text-[15px] font-extrabold">
              <Lightbulb className="h-[18px] w-[18px]" aria-hidden="true" />
              {c.ideaHeading}
            </p>
            <button
              type="button"
              onClick={next}
              disabled={refreshing || isLoading || !ideas?.length}
              className="flex h-9 items-center gap-1.5 rounded-sm bg-white px-3 text-[13px] font-extrabold text-[#0e234b] hover:brightness-95 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              {c.nextIdea}
            </button>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-2">
              <SkeletonBlock className="h-7 w-3/4 !bg-white" />
              <SkeletonBlock className="h-4 w-full !bg-white" />
            </div>
          ) : isError || !idea ? (
            <p className="m-0 text-[14px] font-bold">{c.ideaError}</p>
          ) : (
            <>
              <h3 className="m-0 max-w-[36rem] text-[26px] font-extrabold leading-[1.15] tracking-[-0.02em] md:text-[32px]">{idea.title}</h3>
              <p className="m-0 mt-3 max-w-[38rem] text-[15px] font-semibold leading-relaxed">{idea.why}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (guard()) return;
                    setOpen(true);
                  }}
                  className="acc-btn acc-btn-magenta"
                >
                  {t.inspiration.markDid}
                </button>
                <span className="inline-flex items-center gap-1 text-[13.5px] font-extrabold">
                  <Clock className="h-4 w-4" aria-hidden="true" />~{idea.time_minutes} {t.inspiration.minutes}
                </span>
                <Link to="/ideas" className="acc-btn-quiet ms-auto !text-[#0e234b] underline decoration-2 underline-offset-4">
                  {c.moreIdeas}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="headline-md text-foreground">{t.share.sectionHeading}</DialogTitle>
          </DialogHeader>
          <div className="pb-2 pt-2">
            <ShareActFlow
              initialMode="performed"
              initialDescription={idea?.title || ""}
              onClose={() => {
                setOpen(false);
                void next();
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
