import { useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import FilmStrip, { FilmTile } from "@/components/brand/FilmStrip";
import LoopVideo from "@/components/brand/LoopVideo";
import FilmLightbox from "@/components/brand/FilmLightbox";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { pt } from "@/lib/ribbon";
import { useHomeCopy } from "./copy";
import { FadeUp, RiseHeadline } from "./motion";

const V = "/home/video/";
const ANTHEM_ID = "7QYC6u6xH0o";

type Clip = { key: "stairs" | "seaside" | "florida" | "ny" | "sl" | "de"; file: string; shape: "landscape" | "portrait"; position?: string };
// Real footage from the campaign, cut into short muted loops (D:/PKF/reel/footage). No children from our own shoots.
const CLIPS: Clip[] = [
  { key: "stairs", file: "pr-stairs", shape: "landscape" },
  { key: "ny", file: "ny-un", shape: "portrait" },
  { key: "florida", file: "pr-florida", shape: "landscape", position: "40% 50%" },
  { key: "sl", file: "sl-voice", shape: "portrait" },
  { key: "seaside", file: "pr-seaside", shape: "landscape" },
  { key: "de", file: "de-hug", shape: "landscape" },
];

// A long gold ribbon weaving behind the tiles: over the top edge, under the bottom edge, never across the words.
const WEAVE = [pt(0.05, 1.04), pt(0.2, 0.93), pt(0.43, 0.06), pt(0.66, 0.95), pt(0.86, 0.05), pt(1.02, 0.5)];

/**
 * On white (Simone, Dec 2026: "dominantly white"): the colour lives in the footage, the tags and the gold ribbon.
 * "The world is already passing it on": a pinned horizontal strip of big, muted, autoplaying loops of real people
 * (each with its place), the 36-second film in a lightbox, and the anthem (YouTube loads only on click).
 */
export default function WorldStrip() {
  const { t, lang } = useLanguage();
  const c = useHomeCopy().strip;
  const es = lang === "es";
  const [film, setFilm] = useState(false);
  const [anthem, setAnthem] = useState(false);

  const intro = (
    <div className="text-pkf-navy">
      <FadeUp>
        <p className="tag-bar tag-bar--sky tag-tilt-l mb-6 text-base font-extrabold md:text-lg">{c.eyebrow}</p>
      </FadeUp>
      <RiseHeadline
        className="display-xl"
        lines={[
          { className: "hl-light", segs: [{ text: c.line1 }] },
          { className: "hl-heavy", segs: [{ text: c.line2 }] },
        ]}
      />
      <FadeUp delay={0.15}>
        <p className="mt-6 max-w-md text-lg font-semibold leading-relaxed md:text-xl">{c.body}</p>
      </FadeUp>
      <FadeUp delay={0.25}>
        <p className="mt-8 inline-flex items-center gap-2 text-base font-extrabold lg:hidden">
          {c.swipe}
          <ArrowRight size={20} aria-hidden="true" />
        </p>
      </FadeUp>
    </div>
  );

  const filmSrc = `${V}film-${es ? "es" : "en"}.mp4`;
  const filmPoster = `${V}film-${es ? "es" : "en"}.webp`;

  return (
    <>
      <FilmStrip
        id="world"
        label={`${c.line1} ${c.line2}`}
        className="bg-white"
        intro={intro}
        // wide screens only: on phones the strip is a swipe row whose scroll box would cut the ribbon flat (9 Dec)
        behind={
          <div className="hidden lg:contents">
            <SectionRibbon anchors={WEAVE} tone="sun" wmin={70} wmax={88} tip={320} px={68} base={1e6} minScale={1} viewAmount={0} duration={3.2} />
          </div>
        }
      >
        {/* the film: the first tile, opens in a lightbox with sound */}
        <FilmTile shape="portrait" className="group">
          <button type="button" onClick={() => setFilm(true)} className="absolute inset-0 h-full w-full text-start" aria-label={`${c.filmTitle}, ${c.filmMeta}`}>
            <img src={filmPoster} alt="" loading="lazy" decoding="async" className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]" />
            <span className="absolute inset-x-4 bottom-4 flex flex-col items-start gap-2">
              <span className="grid h-16 w-16 place-items-center rounded-[4px] bg-pkf-magenta text-white shadow-[0_16px_30px_-14px_rgba(14,35,75,0.7)] transition-transform duration-300 group-hover:scale-110 md:h-20 md:w-20">
                <Play size={30} className="ms-1" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="tag-bar tag-bar--white text-lg font-extrabold md:text-xl">{c.filmTitle}</span>
              <span className="tag-bar tag-bar--gold text-sm font-bold">{c.filmMeta}</span>
            </span>
          </button>
        </FilmTile>

        {CLIPS.map((clip, i) => (
          <FilmTile key={clip.key} shape={clip.shape} place={c.clips[clip.key].place} caption={c.clips[clip.key].caption} tagClass={i % 2 ? "tag-bar--magenta" : "tag-bar--gold"}>
            <LoopVideo src={`${V}${clip.file}.mp4`} poster={`${V}${clip.file}.webp`} label={`${c.clips[clip.key].caption}, ${c.clips[clip.key].place}`} position={clip.position} />
          </FilmTile>
        ))}

        {/* the anthem: YouTube loads only when someone presses play */}
        <FilmTile shape="landscape" className="group" place={t.anthem.eyebrow} caption={anthem ? undefined : c.anthemMeta} tagClass="tag-bar--magenta">
          <div id="anthem" className="absolute inset-0 scroll-mt-28">
            {anthem ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ANTHEM_ID}?autoplay=1&playsinline=1&rel=0`}
                title="Pásalo Pa'lante Anthem"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <button type="button" onClick={() => setAnthem(true)} aria-label={t.anthem.playAria} className="absolute inset-0 h-full w-full">
                <img src={`https://i.ytimg.com/vi/${ANTHEM_ID}/maxresdefault.jpg`} alt="" loading="lazy" decoding="async" className="transition-transform duration-700 ease-out-soft group-hover:scale-[1.04]" />
                <span className="absolute end-4 top-4 grid h-16 w-16 place-items-center rounded-[4px] bg-pkf-magenta text-white shadow-[0_16px_30px_-14px_rgba(14,35,75,0.7)] transition-transform duration-300 group-hover:scale-110 md:h-20 md:w-20">
                  <Play size={30} className="ms-1" fill="currentColor" aria-hidden="true" />
                </span>
              </button>
            )}
          </div>
        </FilmTile>
      </FilmStrip>

      <FilmLightbox open={film} onClose={() => setFilm(false)} src={filmSrc} poster={filmPoster} title={c.filmTitle} closeLabel={c.filmClose} />
    </>
  );
}
