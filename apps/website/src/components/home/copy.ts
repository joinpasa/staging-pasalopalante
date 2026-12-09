import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * New homepage copy for the Dec 2026 redesign (local only). English and Spanish per string; every other language
 * falls back to English until these move into the locale files when the redesign ships.
 *
 * Wording rules (team): "more than 1.1 million pledges, recognised by Official World Record"; never "acts" for the
 * 2025 record, never Guinness, never "broke the record"; countries are "invited"; no exclamation marks, no all caps.
 */
type Copy = { en: string; es: string };

const c = (en: string, es: string): Copy => ({ en, es });

export const homeCopy = {
  hero: {
    eyebrow: c("Global Kindness Season, 1 November to 31 January", "Global Kindness Season, del 1 de noviembre al 31 de enero"),
    line1: c("Join us in sparking", "Únete para impulsar"),
    tag: c("1 billion", "mil millones"),
    line2: c("acts of kindness", "de actos de bondad"),
    cta: c("Make your pledge", "Haz tu promesa"),
    body: c(
      "It began in Puerto Rico: more than 1.1 million pledges, recognised by Official World Record. Now the whole world is invited.",
      "Empezó en Puerto Rico: más de 1.1 millones de promesas, reconocidas por Official World Record. Ahora el mundo entero está invitado.",
    ),
    wall: c("Wall of Kindness", "Muro de la Bondad"),
    counterLabel: c("acts of kindness pledged so far", "actos de bondad prometidos hasta ahora"),
    counterGoal: c("Our goal is 1 billion", "Nuestra meta es mil millones"),
    asOf: c("Live from our pledge count, as of", "En vivo de nuestro conteo de promesas, a las"),
    secondary: c("How it works", "Cómo funciona"),
    // the partner logos along the bottom of the hero
    partnersLabel: c("Our partners", "Nuestros aliados"),
    partnersLink: c("Meet our partners", "Conoce a nuestros aliados"),
    // the live count in the small chip above the headline (short, so it fits a phone on one line)
    counterShort: c("acts of kindness pledged", "actos de bondad prometidos"),
    live: c("Live", "En vivo"),
    // the hero photo (bright stock, Pexels License; not PKF participants, so the words never say who they are)
    photo: c(
      "Three volunteers laughing together as they sort and hand over clothes to give away",
      "Tres voluntarios ríen juntos mientras organizan y entregan ropa para regalar",
    ),
  },
  strip: {
    eyebrow: c("Real people, real places", "Gente real, lugares reales"),
    line1: c("The world is already", "El mundo ya lo está"),
    line2: c("passing it on", "pasando pa'lante"),
    body: c(
      "Moments from the people taking part, from Puerto Rico to New York, Sierra Leone and Germany. Keep scrolling.",
      "Momentos de la gente que participa, de Puerto Rico a Nueva York, Sierra Leona y Alemania. Sigue bajando.",
    ),
    swipe: c("Swipe for more", "Desliza para ver más"),
    filmTitle: c("Watch the film", "Mira el video"),
    filmMeta: c("36 seconds, sound on", "36 segundos, con sonido"),
    filmClose: c("Close the film", "Cerrar el video"),
    anthemMeta: c("Sung by artists from across Puerto Rico", "Con artistas de todo Puerto Rico"),
    clips: {
      stairs: { place: c("Puerto Rico", "Puerto Rico"), caption: c("A hand up the stairs", "Una mano para subir") },
      seaside: { place: c("Puerto Rico", "Puerto Rico"), caption: c("Looking after each other by the sea", "Cuidándonos frente al mar") },
      florida: { place: c("Florida, Puerto Rico", "Florida, Puerto Rico"), caption: c("A hand off the bus", "Una mano para bajar de la guagua") },
      ny: { place: c("New York", "Nueva York"), caption: c("Kindness at the United Nations", "La bondad en las Naciones Unidas") },
      sl: { place: c("Sierra Leone", "Sierra Leona"), caption: c("Passing the message on", "Pasando el mensaje") },
      de: { place: c("Germany", "Alemania"), caption: c("A gathering of open hearts", "Un encuentro de corazones abiertos") },
    },
  },
  ripple: {
    eyebrow: c("The idea", "La idea"),
    line1: c("One act,", "Un acto"),
    line2: c("passed forward", "que se pasa pa'lante"),
    steps: [
      c("It starts with one act of kindness. Yours.", "Empieza con un acto de bondad. El tuyo."),
      c("You share it and invite three people to do the same.", "Lo compartes e invitas a tres personas a hacer lo mismo."),
      c("Each of them passes it to three more.", "Cada una se lo pasa a tres más."),
      c(
        "Keep passing it forward. After 19 rounds, that is more than a billion acts of kindness.",
        "Sigue pasándolo pa'lante. Después de 19 rondas, son más de mil millones de actos de bondad.",
      ),
    ],
    round: c("Round", "Ronda"),
    unit: c("acts of kindness", "actos de bondad"),
    // the big number is maths, not a count: say so right under it
    note: c(
      "An illustration of what happens if each person passes it to three people.",
      "Una ilustración de lo que pasa si cada persona lo pasa a tres personas.",
    ),
    gridAlt: c("Real acts of kindness from the movement", "Actos de bondad reales del movimiento"),
  },
  join: {
    eyebrow: c("How to join", "Cómo unirte"),
    line1: c("Join our movement", "Únete a nuestro movimiento"),
    line2: c("in three steps", "en tres pasos"),
    step1Title: c("Follow and share", "Sigue y comparte"),
    step1Body: c("Follow our three accounts and share what we post.", "Sigue nuestras tres cuentas y comparte lo que publicamos."),
    step2Title: c("Register your pledge", "Registra tu promesa"),
    step2Body: c(
      "Say how many acts of kindness you will do this season. It takes a minute.",
      "Di cuántos actos de bondad harás esta temporada. Toma un minuto.",
    ),
    step2Cta: c("Pledge right here", "Promete aquí mismo"),
    step3Title: c("Amplify it", "Amplifícalo"),
    step3Body: c(
      "If you can open doors, help us reach more people through our four pillars.",
      "Si puedes abrir puertas, ayúdanos a llegar a más gente a través de nuestros cuatro pilares.",
    ),
    pillars: [c("Education", "Educación"), c("Media", "Medios"), c("Kindness Champions", "Campeones de la Bondad"), c("Organizations", "Organizaciones")],
    pillarsLink: c("See the four ways to take part", "Mira las cuatro formas de participar"),
    formEyebrow: c("Step 2, right here", "Paso 2, aquí mismo"),
    formLine1: c("Make your", "Haz tu"),
    formLine2: c("pledge", "promesa"),
    formBody: c(
      "Tell us how many acts of kindness you will do this season. Then do them, and pass the card on.",
      "Dinos cuántos actos de bondad harás esta temporada. Luego hazlos y pasa la tarjeta.",
    ),
    photoAlt: c("A Pásalo Pa'lante kindness card passed from hand to hand", "Una tarjeta de bondad de Pásalo Pa'lante pasando de mano en mano"),
    photoTag: c("Pass it on", "Pásalo"),
  },
  ways: {
    eyebrow: c("Four ways to take part", "Cuatro formas de participar"),
    line1: c("However you show up,", "Como sea que participes,"),
    line2: c("you belong here", "aquí perteneces"),
    champTileTag: c("#PassKindnessForward", "#PassKindnessForward"),
  },
  proof: {
    eyebrow: c("Where it started", "Dónde empezó"),
    big1: c("More than", "Más de"),
    big2: c("1.1 million pledges,", "1.1 millones de promesas,"),
    big3: c("recognised by Official World Record", "reconocidas por Official World Record"),
    body: c(
      "After Hurricanes María and Fiona, neighbours simply showed up for each other. In November 2025, Pásalo Pa'lante gave that instinct a shape: five days, the whole island, and a record. Now it's the world's turn.",
      "Después de los huracanes María y Fiona, los vecinos se apoyaron unos a otros. En noviembre de 2025, Pásalo Pa'lante le dio forma a ese instinto: cinco días, toda la isla y un récord. Ahora le toca al mundo.",
    ),
    stats: [
      { value: 78, suffix: "", decimals: 0, label: c("municipalities, the whole island", "municipios, toda la isla") },
      { value: 270000, suffix: "+", decimals: 0, label: c("students and educators", "estudiantes y educadores") },
      { value: 200, suffix: "", decimals: 0, label: c("countries invited this season", "países invitados esta temporada") },
    ],
    pressLabel: c("On air across Puerto Rico", "En el aire en todo Puerto Rico"),
    pressLink: c("See all press coverage", "Ver toda la cobertura de prensa"),
    partnersLink: c("Meet our partners", "Conoce a nuestros aliados"),
  },
  map: {
    eyebrow: c("The wave is spreading", "La ola se expande"),
    line1: c("From one island", "De una isla"),
    line2: c("to the whole world", "al mundo entero"),
    body: c(
      "Every country in gold already has people pledging or sharing acts of kindness. 200 countries are invited, and yours could be next. Drag the globe to look around.",
      "Cada país en dorado ya tiene gente prometiendo o compartiendo actos de bondad. 200 países están invitados, y el tuyo puede ser el próximo. Arrastra el globo para mirar alrededor.",
    ),
    countries: c("countries taking part so far", "países participando hasta ahora"),
    origin: c("Where it started", "Donde empezó"),
    cta: c("Bring it to your country", "Llévalo a tu país"),
    mapLink: c("Open the live map", "Abrir el mapa en vivo"),
    mapAlt: c("World map showing the countries taking part", "Mapa del mundo con los países que participan"),
  },
  stories: {
    eyebrow: c("Real stories", "Historias reales"),
    line1: c("Real people,", "Gente real"),
    line2: c("passing it forward", "pasándolo pa'lante"),
    drag: c("Drag or swipe to see more", "Arrastra o desliza para ver más"),
    prev: c("Previous story", "Historia anterior"),
    next: c("Next story", "Siguiente historia"),
    cards: [
      { name: c("Ada Monzón", "Ada Monzón"), line: c("Meteorologist, with a kindness card on air", "Meteoróloga, con una tarjeta de bondad al aire") },
      { name: c("A mayor", "Un alcalde"), line: c("Holding a kindness card at the office", "Con una tarjeta de bondad en la oficina") },
      { name: c("Helping hands", "Manos que ayudan"), line: c("A university mascot helping someone cross the street", "La mascota de una universidad ayuda a cruzar la calle") },
      { name: c("In the studio", "En el estudio"), line: c("A reporter shows a kindness card in the studio", "Una reportera muestra una tarjeta de bondad en el estudio") },
      { name: c("Gary Rodríguez", "Gary Rodríguez"), line: c("Chef, after receiving an act of kindness", "Chef, después de recibir un acto de bondad") },
      { name: c("Andrew Wong", "Andrew Wong"), line: c("Passing it forward", "Pasándolo pa'lante") },
      { name: c("UPR Mayagüez", "UPR Mayagüez"), line: c("A university office joins the movement", "Una oficina universitaria se une al movimiento") },
      { name: c("Volunteers", "Voluntarios"), line: c("Together for the common good", "Juntos por el bienestar colectivo") },
    ],
  },
  closing: {
    tagline: c("One billion acts. One world.", "Mil millones de actos. Un mundo."),
    big1: c("Pass kindness", "Pásalo"),
    big2: c("forward", "pa'lante"),
    line2: c("It starts with you.", "Empieza contigo."),
    body: c(
      "Make your pledge, share it with #PassKindnessForward, and invite three people to join you.",
      "Haz tu promesa, compártela con #PassKindnessForward e invita a tres personas a unirse.",
    ),
    donateLead: c("Want to help in another way?", "¿Quieres ayudar de otra forma?"),
    donate: c("Donate to the movement", "Dona al movimiento"),
    url: c("passkindnessforward.com", "pasalopalante.com"),
    photoAlt: c("Four friends laughing together", "Cuatro amigas riendo juntas"),
  },
  nav: {
    menu: c("Menu", "Menú"),
    close: c("Close menu", "Cerrar menú"),
    open: c("Open menu", "Abrir menú"),
  },
};

type Resolved<T> = T extends Copy
  ? string
  : T extends readonly (infer U)[]
    ? Resolved<U>[]
    : T extends object
      ? { [K in keyof T]: Resolved<T[K]> }
      : T;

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

export type HomeCopy = Resolved<typeof homeCopy>;

/** The homepage copy in the visitor's language (Spanish or English; others fall back to English). */
export function useHomeCopy(): HomeCopy {
  const { lang } = useLanguage();
  return useMemo(() => resolve(homeCopy, lang === "es"), [lang]);
}
