import { Link } from "react-router-dom";
import { ArrowRight, Heart, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { useHomeCopy } from "./copy";
import { seasonDay, seasonDaysLeft } from "./data";

/*
 * Today's dose of kindness (#today), 30 Dec 2026: one small thing anyone can do today, near the top of the homepage and
 * above the partner logos. The ideas are the ones already on /ideas, in every language the site speaks; the day in
 * Puerto Rico picks which one, so everyone sees the same idea and it changes at midnight there. Only ideas that ask for
 * a person's words, time, hands or company are used here, none about spending. Nothing is asked of the visitor: no form,
 * no name, no account.
 */
const KINDS = ["words", "time", "hands", "group"] as const;

/** The dashes in the ideas' titles read better as commas at this size. */
const plain = (s: string) => s.replace(/\s+[—–]\s+/g, ", ");

export default function TodayKindness({ className = "" }: { className?: string }) {
  const { t, lang } = useLanguage();
  const c = useHomeCopy().today;
  const day = Math.max(0, seasonDay());
  const list = t.inspiration.ideas[KINDS[day % KINDS.length]];
  const idea = list[Math.floor(day / KINDS.length) % list.length];
  const date = new Intl.DateTimeFormat(lang === "es" ? "es-PR" : lang === "en" ? "en-US" : lang, {
    timeZone: "America/Puerto_Rico",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const share = async () => {
    trackEvent("daily_kindness_share", { day });
    const text = `${c.eyebrow}: ${plain(idea.title)}. ${plain(idea.why)}`;
    const url = `${window.location.origin}/#today`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success(c.copied);
      }
    } catch {
      // the visitor closed the share sheet
    }
  };

  return (
    <div id="today" data-thread-avoid="" className={`mx-auto max-w-[1680px] scroll-mt-[96px] px-3 sm:px-4 md:px-5 ${className}`}>
      <section
        aria-labelledby="today-title"
        className="grid gap-7 rounded-[6px] bg-pkf-gold px-5 py-8 text-pkf-navy md:px-10 md:py-11 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-14 lg:px-14"
      >
        <div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="tag-bar tag-bar--white tag-tilt-l text-base font-extrabold md:text-lg">
              <Heart size={18} className="me-2 inline-block fill-pkf-magenta align-[-0.12em] text-pkf-magenta" aria-hidden="true" />
              {c.eyebrow}
            </span>
            <span className="text-base font-extrabold md:text-lg">{date}</span>
          </p>
          <h2 id="today-title" className="mt-5 max-w-[22ch] text-[clamp(1.9rem,1.2rem+2.6vw,3.4rem)] font-extrabold leading-[1.04] tracking-[-0.03em] [text-wrap:balance]">
            {plain(idea.title)}
          </h2>
          <p className="mt-3 max-w-[46ch] text-lg font-semibold leading-snug md:text-xl">{plain(idea.why)}</p>
          {seasonDaysLeft() > 0 && <p className="mt-5 max-w-[52ch] text-base font-medium leading-relaxed">{c.everyDay}</p>}
        </div>
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:flex-col lg:items-stretch">
          <button type="button" onClick={share} className="btn-pkf inline-flex min-h-[52px] items-center justify-center gap-2 whitespace-nowrap">
            {c.share}
            <Share2 size={19} aria-hidden="true" />
          </button>
          <Link
            to="/ideas"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 whitespace-nowrap rounded-[4px] bg-white px-6 text-base font-extrabold text-pkf-navy transition-colors hover:bg-pkf-navy hover:text-white md:text-lg"
          >
            {c.more}
            <ArrowRight size={19} aria-hidden="true" />
          </Link>
          <p className="max-w-[30ch] text-sm font-semibold leading-snug sm:basis-full lg:basis-auto">{c.note}</p>
        </div>
      </section>
    </div>
  );
}
