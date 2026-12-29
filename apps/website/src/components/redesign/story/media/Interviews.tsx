import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";
import { extractYouTubeId, interviewCountry, isYouTubeShort } from "@/lib/youtube";
import type { MediaItem } from "@/data/mediaCoverage";
import { useStoryCopy } from "@/components/redesign/story/copy";
import CardSlider from "./CardSlider";

/** One interview: its cover with a play button; YouTube loads and plays right here once it is pressed. */
function InterviewCard({ item }: { item: MediaItem }) {
  const { lang } = useLanguage();
  const m = useStoryCopy().media;
  const [playing, setPlaying] = useState(false);
  const id = extractYouTubeId(item.url)!;
  const upright = isYouTubeShort(item.url);
  const title = item.title ?? item.outlet;
  // a full-length interview starts with its captions on, in the visitor's language if there is one; the short clips have
  // their words on the picture already
  const captions = upright ? "" : `&cc_load_policy=1&cc_lang_pref=${lang}`;
  const player = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&hl=${lang}${captions}`;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_0_0_1px_#dcecf5,0_20px_40px_-32px_rgba(14,35,75,0.5)]">
      <div className={`relative w-full shrink-0 overflow-hidden bg-pkf-sky-wash ${upright ? "aspect-[9/16]" : "aspect-video"}`}>
        {playing ? (
          <iframe
            src={player}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setPlaying(true);
              trackEvent("media_interview_play", { video_id: id });
            }}
            aria-label={`${m.playIt}: ${title}, ${item.outlet}`}
            className="group absolute inset-0 h-full w-full"
          >
            <img src={item.imageUrl ?? `https://i.ytimg.com/vi/${id}/${upright ? "oar2" : "hqdefault"}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute bottom-4 end-4 flex h-14 w-14 items-center justify-center rounded-[4px] bg-pkf-magenta shadow-[0_12px_24px_-12px_rgba(14,35,75,0.7)] transition-transform duration-200 group-hover:scale-110" aria-hidden="true">
              <Play size={22} className="ms-0.5 fill-white text-white" />
            </span>
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4 md:p-5">
        <p className="text-base font-extrabold text-pkf-navy">{item.outlet}</p>
        <p className="mt-1.5 text-[1.05rem] font-bold leading-snug text-pkf-navy">{title}</p>
        {item.note && <p className="mt-1.5 text-base font-medium leading-snug text-pkf-navy/80">{item.note}</p>}
      </div>
    </article>
  );
}

/**
 * Interviews, grouped by the country they were made in and played on our own page (Argie, 30 Dec 2026). They are rows of
 * the PKF_Media sheet: Section "Videos", Type "youtube", and in the Event column "Interviews: Philippines" (Event ES
 * "Entrevistas: Filipinas"). A country appears with its first interview; with none at all the part doesn't show.
 */
export default function Interviews({ items }: { items: MediaItem[] }) {
  const { lang } = useLanguage();
  const m = useStoryCopy().media;
  const groups = useMemo(() => {
    const by = new Map<string, { label: string; items: MediaItem[] }>();
    for (const item of items) {
      const country = interviewCountry(item);
      if (!country || !extractYouTubeId(item.url)) continue;
      if (!by.has(country.en)) by.set(country.en, { label: lang === "es" ? country.es : country.en, items: [] });
      by.get(country.en)!.items.push(item);
    }
    return [...by.values()];
  }, [items, lang]);
  if (groups.length === 0) return null;
  return (
    <div id="interviews" className="mb-16 scroll-mt-28">
      <h3 className="mb-6 flex items-center gap-3 text-2xl font-extrabold tracking-[-0.02em] text-pkf-navy md:text-[2rem]">
        <span className="h-[0.55em] w-[0.55em] shrink-0 bg-pkf-gold" style={{ borderRadius: 2 }} aria-hidden="true" />
        {m.interviewsTitle}
      </h3>
      <div className="flex flex-col gap-6">
        {groups.map((g) => (
          <CardSlider
            key={g.label}
            label={`${m.interviewsTitle}: ${g.label}`}
            heading={<h4 className="tag-bar tag-bar--gold inline-block text-lg font-extrabold md:text-xl">{g.label}</h4>}
            itemClassName={g.items.every((i) => isYouTubeShort(i.url)) ? "w-[min(68vw,17rem)]" : "w-[min(84vw,25rem)]"}
          >
            {g.items.map((item) => (
              <InterviewCard key={item.url} item={item} />
            ))}
          </CardSlider>
        ))}
      </div>
    </div>
  );
}
