import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { trackEvent } from "@/lib/analytics";

/*
 * Watch live, United Nations World Meditation Day (21 December 2026): one YouTube player, under the hero on the
 * homepage and on /meditation-day. It plays the Heartfulness live stream until a few minutes before our broadcast,
 * then ours, and hides itself once 22 December is over in Puerto Rico. Visitors already on the page see the switch
 * without reloading. The 16:9 box is there from the first paint, so nothing below it moves when the player loads.
 */

type Stream = { from: number; id: string; who: "heartfulness" | "ours" };

/** The player's schedule, latest entry whose `from` has passed wins. */
const STREAMS: readonly Stream[] = [
  { from: Date.UTC(2026, 11, 1), id: "KHdQ2b-SuMU", who: "heartfulness" },
  // five minutes before our broadcast starts (14:30 UTC = 10:30 AM Puerto Rico = 8:00 PM India)
  { from: Date.UTC(2026, 11, 21, 14, 25), id: "ZqMITlgRJIM", who: "ours" },
];
/** The first moment after 22 December in Puerto Rico (UTC-4). */
const HIDE_AT = Date.UTC(2026, 11, 23, 4, 0);

/*
 * (21 Dec, Simone: "when it's our live we want it to be on top ... but only when we are live") While our broadcast is
 * on, the player is the first thing on the page, above the hero: from 10:25 to 11:30 AM Puerto Rico (the broadcast is
 * about 30 minutes from 10:30; the rest is room in case it runs long). Before and after, it sits under the hero.
 */
const ON_TOP_FROM = Date.UTC(2026, 11, 21, 14, 25);
const ON_TOP_UNTIL = Date.UTC(2026, 11, 21, 15, 30);

/**
 * Whether the player goes on top, decided once when the page opens: moving it while someone reads would push the
 * whole page down under them (and every scroll-linked part out of place). A visitor who opened the page earlier still
 * sees the switch to our broadcast, in the player under the hero.
 */
export function useLiveOnTop(): boolean {
  const [onTop] = useState(() => {
    const now = Date.now();
    return now >= ON_TOP_FROM && now < ON_TOP_UNTIL;
  });
  return onTop;
}

function streamAt(now: number): Stream | null {
  if (now >= HIDE_AT) return null;
  let on: Stream | null = null;
  for (const s of STREAMS) if (now >= s.from) on = s;
  return on;
}

/** The stream on air now, re-checked every 20 seconds. */
function useStream() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return streamAt(now);
}

type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });
const COPY = {
  kicker: c("Watch live", "En vivo"),
  title: c("United Nations World Meditation Day", "Día Mundial de la Meditación de las Naciones Unidas"),
  heartfulness: c(
    "Live now on the Heartfulness channel. On Monday 21 December, this player switches to our broadcast with Heartfulness.",
    "En vivo ahora en el canal de Heartfulness. El lunes 21 de diciembre, aquí mismo verás nuestra transmisión con Heartfulness.",
  ),
  ours: c(
    "Pass Kindness Forward and Heartfulness, live on our channel. A free 20-minute guided meditation with Daaji.",
    "Pass Kindness Forward y Heartfulness, en vivo en nuestro canal. Una meditación guiada gratuita de 20 minutos con Daaji.",
  ),
  when: c("Monday 21 December", "Lunes 21 de diciembre"),
  times: [
    c("10:30 AM Puerto Rico", "10:30 a. m. Puerto Rico"),
    c("9:30 AM New York", "9:30 a. m. Nueva York"),
    c("2:30 PM UK", "2:30 p. m. Reino Unido"),
    c("8:00 PM India", "8:00 p. m. India"),
  ],
  signup: c("Pre-register for free", "Preinscríbete gratis"),
  youtube: c("Open on YouTube", "Abrir en YouTube"),
  playerTitle: c("World Meditation Day live stream", "Transmisión en vivo del Día Mundial de la Meditación"),
};

type Props = {
  /** where the block sits, for the click events */
  placement: string;
  /** the content column of the page it sits on */
  wrapClassName: string;
  /** the sign-up link: /meditation-day from other pages, #register on that page itself */
  signupHref?: string;
  /** above the hero, while we are live (useLiveOnTop): less space above, and on a computer the player fits the screen */
  top?: boolean;
  /** on top: the space above the words (a page whose main does not clear the fixed 72 px navbar needs more) */
  topPad?: string;
};

export default function LiveStream({ placement, wrapClassName, signupHref = "/meditation-day", top = false, topPad = "pt-6 md:pt-8" }: Props) {
  const { lang } = useLanguage();
  const es = lang === "es";
  const stream = useStream();
  if (!stream) return null;
  const t = (x: Copy) => (es ? x.es : x.en);
  const ours = stream.who === "ours";
  const src = `https://www.youtube-nocookie.com/embed/${stream.id}?rel=0&playsinline=1`;
  const watch = `https://www.youtube.com/watch?v=${stream.id}`;
  const signupClass = "btn-pkf text-base md:text-[1.05rem]";

  return (
    <section id="watch-live" data-live-top={top ? "" : undefined} aria-labelledby="watch-live-title" className="relative scroll-mt-24 bg-white text-pkf-navy">
      <div className={`${wrapClassName} ${top ? `pb-10 md:pb-12 ${topPad}` : "py-12 md:py-16"}`}>
        {/* on top, the words and the whole player fit the first screen of a computer (the player keeps 16:9) */}
        <div className="mx-auto max-w-[1040px]" style={top ? { maxWidth: "min(1040px, calc((100svh - 400px) * 16 / 9))" } : undefined}>
          <div className="flex items-center gap-3">
            <span className="relative flex h-3.5 w-3.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pkf-magenta opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-pkf-magenta" />
            </span>
            <p className="tag-bar tag-bar--gold text-base font-extrabold md:text-lg">{t(COPY.kicker)}</p>
          </div>
          <h2 id="watch-live-title" className="mt-4 font-extrabold leading-[1.05] tracking-[-0.035em] text-balance" style={{ fontSize: "clamp(1.9rem, 1.1rem + 2.4vw, 3.2rem)" }}>
            {t(COPY.title)}
          </h2>
          <p className="mt-3 max-w-[46rem] text-lg font-semibold leading-snug md:text-xl">{ours ? t(COPY.ours) : t(COPY.heartfulness)}</p>

          <div className="relative mt-7 aspect-video w-full overflow-hidden rounded-[6px] bg-pkf-navy shadow-[0_30px_60px_-36px_rgba(14,35,75,0.7)]">
            <iframe
              key={stream.id}
              src={src}
              title={t(COPY.playerTitle)}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>

          <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-base leading-relaxed md:text-lg">
              <strong className="block font-extrabold">{t(COPY.when)}</strong>
              {/* each time keeps to one line; a line breaks only between them */}
              {COPY.times.map((x, i) => (
                <Fragment key={x.en}>
                  {i > 0 && (
                    <span aria-hidden="true" className="text-pkf-navy/40">
                      {" · "}
                    </span>
                  )}
                  <span className="whitespace-nowrap font-semibold">{t(x)}</span>
                </Fragment>
              ))}
            </p>
            <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
              {!ours &&
                (signupHref.startsWith("#") ? (
                  <a href={signupHref} onClick={() => trackEvent("meditation_preregister_click", { placement: `${placement}_live` })} className={signupClass}>
                    {t(COPY.signup)}
                    <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                  </a>
                ) : (
                  <Link to={signupHref} onClick={() => trackEvent("meditation_preregister_click", { placement: `${placement}_live` })} className={signupClass}>
                    {t(COPY.signup)}
                    <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                  </Link>
                ))}
              <a
                href={watch}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent("watch_on_youtube_click", { placement: `${placement}_live`, video_id: stream.id })}
                className="inline-flex min-h-11 items-center gap-1.5 font-bold text-pkf-magenta underline decoration-2 underline-offset-4 hover:text-pkf-navy"
              >
                {t(COPY.youtube)}
                <ExternalLink size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
