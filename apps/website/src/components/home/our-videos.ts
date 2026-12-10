import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * "Our videos" on the homepage (9 Dec 2026, Simone: "I want the side scrolling thing with our contents back ... just
 * a place with some of our vids and contents etc. Make it look amazing."). The films, the moments and the posts, with
 * their words in English and Spanish (other languages fall back to English, as in copy.ts).
 *
 * Only things that are ours and already public. How each was checked (Kindness Hub, read 9 Dec):
 * - gratitude: hub cards abe4e706 (EN, Kindness Forward accounts) and dbd73e42 (ES, Pásalo Pa'lante + @joinpasa),
 *   scheduled for 27 Nov 22:00 UTC and sent to HighLevel that day. Consent for everyone on screen confirmed by Simone.
 * - recap: hub cards 5575a967 (EN) and be5982b0 (ES), scheduled for 17 Nov 15:11 UTC (the soft version).
 * - trend: hub card 2b62e900, scheduled for 19 Nov 22:00 UTC (Instagram @passkindnessforward, TikTok, YouTube).
 * - anthem: the official music video on YouTube (Te Amo PR's upload); it only loads when someone presses play.
 * - moments: the campaign loops the world strip already used (public/home/video, cut from D:/PKF/reel/footage).
 * - posts: carousel slides from hub cards d63f07ed (Tolerance, up close, 16 Nov), a5974ce4 / 78f7fcae (The thank-you
 *   you never said, 23 Nov) and e64915ec (Día de la Cultura Puertorriqueña, 19 Nov, @joinpasa).
 *
 * Wording rules: no exclamation marks, no all caps, "Latin Grammy" for Sie7e, warm full sentences.
 */

export type Lang = "en" | "es";
type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

/* ------------------------------------------------------------------ the films */

export type FilmId = "gratitude" | "recap" | "trend";

export interface Film {
  kind: "film";
  id: FilmId;
  /** languages the film exists in; the first one that matches the visitor plays, else the first in the list */
  langs: Lang[];
  /** length in seconds, per language */
  seconds: Partial<Record<Lang, number>>;
  /** the Instagram account it went out on, per language (the card links there) */
  account: Partial<Record<Lang, string>>;
}

export interface YouTubeFilm {
  kind: "youtube";
  id: "anthem";
  youtubeId: string;
  seconds: number;
  account: string;
}

export const FILMS: Record<FilmId, Film> = {
  gratitude: { kind: "film", id: "gratitude", langs: ["en", "es"], seconds: { en: 47, es: 47 }, account: { en: "@passkindnessforward", es: "@joinpasa" } },
  recap: { kind: "film", id: "recap", langs: ["en", "es"], seconds: { en: 43, es: 41 }, account: { en: "@passkindnessforward", es: "@joinpasa" } },
  trend: { kind: "film", id: "trend", langs: ["en"], seconds: { en: 24 }, account: { en: "@passkindnessforward" } },
};

export const ANTHEM: YouTubeFilm = { kind: "youtube", id: "anthem", youtubeId: "7QYC6u6xH0o", seconds: 173, account: "@te.amo_pr" };

const V = "/videos/";
/** the web files for a film (see public/videos, made with ffmpeg from the posted renders) */
export const filmFiles = (id: FilmId | "anthem", lang: Lang) => ({
  src: `${V}${id}-${lang}.mp4`,
  loop: id === "anthem" ? `${V}anthem-loop.mp4` : `${V}${id}-loop-${lang}.mp4`,
  poster: id === "anthem" ? `${V}anthem-loop.webp` : `${V}${id}-loop-${lang}.webp`,
  cover: id === "anthem" ? `${V}anthem-loop.webp` : `${V}${id}-cover-${lang}.webp`,
});

/** the version to show first: the visitor's language if the film has it */
export const pickLang = (langs: Lang[], visitor: Lang): Lang => (langs.includes(visitor) ? visitor : langs[0]);

/* ------------------------------------------------------------------ the rail */

export type MomentKey = "stairs" | "seaside" | "florida" | "ny" | "sl" | "de";
export type RailItem =
  | { kind: "film"; id: Exclude<FilmId, "gratitude"> }
  | { kind: "youtube" }
  | { kind: "moment"; key: MomentKey; file: string; position: string }
  | { kind: "end" };

/** films (9:16, they open with sound) between real moments (4:5, muted loops with their place), then the way to more */
export const RAIL: RailItem[] = [
  { kind: "film", id: "recap" },
  { kind: "moment", key: "de", file: "de-hug", position: "26% 50%" },
  { kind: "film", id: "trend" },
  { kind: "moment", key: "stairs", file: "pr-stairs", position: "80% 50%" },
  { kind: "youtube" },
  { kind: "moment", key: "ny", file: "ny-un", position: "50% 62%" },
  { kind: "moment", key: "sl", file: "sl-voice", position: "50% 30%" },
  { kind: "moment", key: "florida", file: "pr-florida", position: "46% 50%" },
  { kind: "moment", key: "seaside", file: "pr-seaside", position: "56% 50%" },
  { kind: "end" },
];

/* ------------------------------------------------------------------ the posts */

export interface Post {
  /** file stem in public/feed (…-480.webp and …-860.webp) */
  file: string;
  /** the account it was posted on */
  account: string;
  /** when it went out (for the caption) */
  date: Copy;
  alt: Copy;
}

const tolerance = (stem: string, alt: Copy): Record<Lang, Post> => ({
  en: { file: `${stem}-en`, account: "@passkindnessforward", date: c("16 November", "16 de noviembre"), alt },
  es: { file: `${stem}-es`, account: "@joinpasa", date: c("16 November", "16 de noviembre"), alt },
});
const thanks = (stem: string, alt: Copy): Record<Lang, Post> => ({
  en: { file: `${stem}-en`, account: "@passkindnessforward", date: c("23 November", "23 de noviembre"), alt },
  es: { file: `${stem}-es`, account: "@joinpasa", date: c("23 November", "23 de noviembre"), alt },
});
const cultura = (stem: string, alt: Copy): Record<Lang, Post> => {
  const p: Post = { file: `${stem}-es`, account: "@joinpasa", date: c("19 November", "19 de noviembre"), alt };
  return { en: p, es: p };
};

/** six posts, the visitor's language where both exist (the Puerto Rican culture post was made in Spanish only) */
export const POSTS: Record<Lang, Post>[] = [
  tolerance(
    "tolerance-listening",
    c(
      "Our post for the International Day for Tolerance: \"Listening all the way to the end\", with an older woman listening to a friend.",
      "Nuestra publicación del Día Internacional para la Tolerancia: \"Escuchar hasta el final\", con una señora mayor escuchando a una amiga.",
    ),
  ),
  thanks(
    "thanks-colleague",
    c(
      "From our thank-you week: \"A colleague who cheered you on\", two colleagues sharing a high five at work.",
      "De nuestra semana de gracias: \"Un compañero que te animó\", dos compañeros chocando las manos en el trabajo.",
    ),
  ),
  cultura(
    "cultura-platito",
    c(
      "From @joinpasa for Puerto Rican Culture Day: \"El platito pa' la vecina\", a smiling grandmother.",
      "De @joinpasa en el Día de la Cultura Puertorriqueña: \"El platito pa' la vecina\", una abuela sonriente.",
    ),
  ),
  tolerance(
    "tolerance-as-they-are",
    c(
      "\"Loving people exactly as they are\": three friends hugging and laughing together.",
      "\"Querer a la gente tal como es\": tres amigos abrazados, riéndose juntos.",
    ),
  ),
  thanks(
    "thanks-friend",
    c(
      "From our thank-you week: \"A friend who checked in\", two friends greeting each other.",
      "De nuestra semana de gracias: \"La amiga que preguntó por ti\", dos amigas saludándose.",
    ),
  ),
  cultura(
    "cultura-avisame",
    c(
      "From @joinpasa: \"El 'avísame si necesitas algo' que de verdad se cumple\", two neighbours outside their homes.",
      "De @joinpasa: \"El 'avísame si necesitas algo' que de verdad se cumple\", dos vecinas frente a sus casas.",
    ),
  ),
];

/** the three accounts' colours for the follow tiles (Pásalo coral, Te Amo PR green, Kindness Forward sky) */
export const ACCOUNT_TONE: Record<string, string> = {
  "@joinpasa": "#f7583e",
  "@te.amo_pr": "#39B54A",
  "@passkindnessforward": "#00a3e0",
};

/* ------------------------------------------------------------------ the words */

export const ourVideosCopy = {
  eyebrow: c("Watch, then pass it on", "Míralo y pásalo pa'lante"),
  line1: c("This is what", "Así se ve"),
  line2: c("kindness looks like", "la bondad"),
  body: c(
    "Short films and posts from our community, with real people and real thank-yous. Press play with the sound on, and send the one you love to a friend.",
    "Videos cortos y publicaciones de nuestra comunidad, con gente real y gracias de verdad. Dale play con sonido y envíale a alguien el que más te guste.",
  ),
  featured: {
    tag: c("Our newest film", "Nuestro video más reciente"),
    line1: c("What are we", "¿Por qué"),
    line2: c("grateful for?", "damos gracias?"),
    body: c(
      "A grandma asks her granddaughters what they are grateful for. Their answers turn into thank-yous for a coach, a courier, a nurse, a mum, a neighbour and friends, and then Grandma goes out and says a real one herself.",
      "Una abuela les pregunta a sus nietas por qué dan gracias. Sus respuestas se convierten en gracias para un entrenador, un mensajero, una enfermera, una mamá, un vecino y unos amigos, y luego la abuela sale a dar unas gracias de verdad.",
    ),
    watch: c("Watch with sound", "Ver con sonido"),
    stillGrandma: c("A grandmother resting her cheek on someone she loves, from the film", "Una abuela con la mejilla apoyada en alguien que quiere, del video"),
    stillNeighbour: c("A neighbour laughing, from the film", "Un vecino riéndose, del video"),
  },
  films: {
    gratitude: { title: c("What are we grateful for?", "¿Por qué damos gracias?"), sub: c("A week of thank-yous", "Una semana de gracias") },
    recap: { title: c("What we heard on 11.11", "Lo que escuchamos el 11.11"), sub: c("Voices from our 24-hour broadcast", "Voces de nuestra transmisión de 24 horas") },
    trend: { title: c("Who taught you kindness?", "¿Quién te enseñó la bondad?"), sub: c("Jake Turner, Global Kindness Ambassador", "Jake Turner, Global Kindness Ambassador") },
    anthem: {
      title: c("Pásalo Pa'lante, the anthem", "Pásalo Pa'lante, el himno"),
      sub: c("Written by Latin Grammy winner Sie7e, with Choco Orta", "Escrito por Sie7e, ganador del Latin Grammy, con Choco Orta"),
    },
  },
  seconds: c("{n} seconds", "{n} segundos"),
  minutes: c("{m} min {s} s", "{m} min {s} s"),
  onYouTube: c("On YouTube", "En YouTube"),
  inEnglish: c("In English", "En inglés"),
  play: c("Play", "Reproducir"),
  langLabel: c("Watch in", "Ver en"),
  langs: { en: c("English", "inglés"), es: c("Spanish", "español") },
  langNames: { en: c("English", "English"), es: c("Español", "Español") },
  rail: {
    title: c("Keep watching", "Sigue viendo"),
    hintTouch: c("Swipe for more", "Desliza para ver más"),
    hintMouse: c("Drag, or use the arrows", "Arrastra o usa las flechas"),
    label: c("Our films and real moments", "Nuestros videos y momentos reales"),
    prev: c("Show earlier videos", "Ver videos anteriores"),
    next: c("Show more videos", "Ver más videos"),
    momentTag: c("A real moment", "Un momento real"),
    endTitle: c("More every week", "Más cada semana"),
    endBody: c("New films and posts go up on Instagram every week.", "Cada semana subimos videos y publicaciones nuevas a Instagram."),
    endCta: c("See them on Instagram", "Míralos en Instagram"),
  },
  feed: {
    line1: c("From", "De nuestras"),
    line2: c("our feed", "redes"),
    body: c("A few of our recent posts. Tap one to see the rest on Instagram.", "Algunas de nuestras publicaciones recientes. Toca una para ver el resto en Instagram."),
    open: c("See {handle} on Instagram", "Ver {handle} en Instagram"),
  },
  follow: {
    line1: c("Follow us", "Síguenos"),
    line2: c("and share what moves you", "y comparte lo que te mueva"),
    body: c(
      "New films and posts every week, in English and Spanish. Following and sharing is the quickest way to pass kindness forward today.",
      "Videos y publicaciones nuevas cada semana, en inglés y en español. Seguirnos y compartir es la forma más rápida de pasar la bondad pa'lante hoy.",
    ),
    follow: c("Follow", "Seguir"),
    roles: {
      "@joinpasa": c("Pásalo Pa'lante, from Puerto Rico, in Spanish", "Pásalo Pa'lante, desde Puerto Rico, en español"),
      "@te.amo_pr": c("Te Amo PR, the nonprofit behind the movement", "Te Amo PR, la organización detrás del movimiento"),
      "@passkindnessforward": c("Kindness Forward, the movement worldwide, in English", "Kindness Forward, el movimiento en todo el mundo, en inglés"),
    } as Record<string, Copy>,
  },
  lightbox: {
    close: c("Close the video", "Cerrar el video"),
    onInstagram: c("This film on {handle}", "Este video en {handle}"),
    youtubeTitle: c("Pásalo Pa'lante, the anthem, on YouTube", "Pásalo Pa'lante, el himno, en YouTube"),
  },
};

/* ------------------------------------------------------------------ resolve to the visitor's language */

type Resolved<T> = T extends Copy ? string : T extends readonly (infer U)[] ? Resolved<U>[] : T extends object ? { [K in keyof T]: Resolved<T[K]> } : T;

function isCopy(v: unknown): v is Copy {
  return !!v && typeof v === "object" && typeof (v as Copy).en === "string" && typeof (v as Copy).es === "string";
}
function resolve<T>(node: T, es: boolean): Resolved<T> {
  if (isCopy(node)) return (es ? node.es : node.en) as Resolved<T>;
  if (Array.isArray(node)) return node.map((n) => resolve(n, es)) as Resolved<T>;
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) out[k] = resolve(v, es);
    return out as Resolved<T>;
  }
  return node as Resolved<T>;
}

export type OurVideosCopy = Resolved<typeof ourVideosCopy>;

/** The section's words in the visitor's language (Spanish or English; others fall back to English). */
export function useOurVideosCopy(): { c: OurVideosCopy; lang: Lang } {
  const { lang } = useLanguage();
  const es = lang === "es";
  return useMemo(() => ({ c: resolve(ourVideosCopy, es), lang: (es ? "es" : "en") as Lang }), [es]);
}

/** "47 seconds", "2 min 53 s" */
export function formatLength(c: OurVideosCopy, s: number): string {
  if (s < 90) return c.seconds.replace("{n}", String(s));
  return c.minutes.replace("{m}", String(Math.floor(s / 60))).replace("{s}", String(s % 60));
}
