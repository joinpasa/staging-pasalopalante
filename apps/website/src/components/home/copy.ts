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
    // Simone, 10 Dec: "a good fishhook that makes people pledge" instead of "Join us in sparking ..."
    line1: c("One kind act from you", "Un acto de bondad tuyo"),
    tag: c("can start a wave", "puede empezar una ola"),
    line2: c("around the world", "que recorra el mundo"),
    cta: c("Make your pledge", "Haz tu promesa"),
    body: c(
      "Pledge your acts of kindness in a minute, pass the card to three people and watch it spread, all the way to one billion. It began in Puerto Rico with more than 1.1 million pledges, recognised by Official World Record.",
      "Promete tus actos de bondad en un minuto, pasa la tarjeta a tres personas y mira cómo se expande, hasta llegar a mil millones. Empezó en Puerto Rico con más de 1.1 millones de promesas, reconocidas por Official World Record.",
    ),
    wall: c("Wall of Kindness", "Muro de la Bondad"),
    // the small row under the pledge button (Simone, 9 Dec: "our main CTA is pledge and socials")
    follow: c("Follow us", "Síguenos"),
    followLabel: c("Follow us on Instagram", "Síguenos en Instagram"),
    counterLabel: c("acts of kindness pledged so far", "actos de bondad prometidos hasta ahora"),
    counterGoal: c("Our goal is 1 billion", "Nuestra meta es mil millones"),
    asOf: c("Live from our pledge count, as of", "En vivo de nuestro conteo de promesas, a las"),
    secondary: c("How it works", "Cómo funciona"),
    // the partner logos along the bottom of the hero: a sample, never the full list (Chin, 8 Dec)
    partnersLabel: c("Some of our partners", "Algunos de nuestros aliados"),
    partnersLink: c("And many more: meet them all", "Y muchos más: conócelos a todos"),
    // the live count in the small chip above the headline (short, so it fits a phone on one line)
    counterShort: c("acts of kindness pledged", "actos de bondad prometidos"),
    live: c("Live", "En vivo"),
    // the hero photo (10 Dec 2026, Simone: bright and light, kindness with children, bigger): Pexels 8813511, stock
    // models, not PKF participants, so the words never say who they are
    photo: c(
      "Children from different backgrounds stand arm in arm on a sunny lawn, smiling",
      "Niñas y niños de distintos orígenes, abrazados por los hombros en un jardín soleado, sonríen",
    ),
  },
  // The big, gamified pledge counter right after the partner logos, with the interactive globe (Simone, 10 Dec: "a big
  // gamified counter of the pledges ... with a bar ... the globe is there interactive ... then a big pledge button").
  counter: {
    eyebrow: c("The world's kindness count", "El conteo de bondad del mundo"),
    label: c("acts of kindness pledged so far", "actos de bondad prometidos hasta ahora"),
    goal: c("Goal: 1 billion this season", "Meta: mil millones esta temporada"),
    progress: c("{p} of the way to one billion", "{p} del camino a mil millones"),
    next: c("Next milestone: {m}", "Próxima meta: {m}"),
    reached: c("Reached", "Logrado"),
    yours: c("Your pledge could be number {n}.", "Tu promesa podría ser la número {n}."),
    countries: c("countries taking part so far", "países participando hasta ahora"),
    globeHint: c("Every country in gold already has people pledging. Drag the globe to look around.", "Cada país en dorado ya tiene personas prometiendo. Arrastra el globo para explorarlo."),
    cta: c("Make your pledge", "Haz tu promesa"),
    ctaNote: c("It takes a minute.", "Toma un minuto."),
    asOf: c("Live from our pledge count", "En vivo de nuestro conteo de promesas"),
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
  // The "why" story right after the hero (Chin, 8 Dec: "you always gotta start with a why"). The figures and the
  // New York video link live in why-facts.ts.
  why: {
    label: c("Why this movement matters", "Por qué importa este movimiento"),
    chaptersLabel: c("Chapters of the story", "Capítulos de la historia"),
    chapters: [
      c("Connected", "Conectados"),
      c("Loneliness", "Soledad"),
      c("War", "Guerra"),
      c("Poverty", "Pobreza"),
      c("Kindness", "Bondad"),
      c("Puerto Rico", "Puerto Rico"),
      c("The world", "El mundo"),
    ],
    line1: c("We live in the most digitally connected age in history,", "Vivimos en la era más conectada digitalmente de la historia,"),
    line2: c("yet we have never been more humanly disconnected.", "y, sin embargo, nunca habíamos estado tan desconectados como personas."),
    scroll: c("Keep scrolling", "Sigue bajando"),
    loneliness: c("Loneliness", "Soledad"),
    wars: c("War", "Guerra"),
    poverty: c("Poverty", "Pobreza"),
    source: c("Source:", "Fuente:"),
    turn1: c("That's why we started", "Por eso empezamos"),
    turn2: c("a movement for kindness", "un movimiento por la bondad"),
    turnBody: c(
      "To spread love, compassion and kindness, and to bring the world together, whatever our politics or religion.",
      "Para sembrar amor, compasión y bondad, y unir al mundo, sin importar la política ni la religión.",
    ),
    prTag: c("Where it began", "Donde empezó"),
    pr1: c("After Hurricane Fiona, neighbours in Puerto Rico came together.", "Después del huracán Fiona, los vecinos en Puerto Rico se unieron."),
    pr2: c("Pásalo Pa'lante grew from that, and in November 2025 it gathered", "De ahí nació Pásalo Pa'lante, y en noviembre de 2025 reunió"),
    prBig: c("more than 1.1 million pledges,", "más de 1.1 millones de promesas,"),
    prRecord: c("recognised by Official World Record", "reconocidas por Official World Record"),
    prAerial: c("Colourful hillside homes in Puerto Rico, seen from above", "Casas de colores en una loma de Puerto Rico, vistas desde el aire"),
    prShirts: c("Volunteers in Pásalo Pa'lante T-shirts, 2025", "Voluntarias con camisetas de Pásalo Pa'lante, 2025"),
    prGroup: c("A team holding up their kindness cards", "Un equipo muestra sus tarjetas de bondad"),
    worldTag: c("Now, the world", "Ahora, el mundo"),
    world1: c("Kindness Forward is taking it", "Kindness Forward lo lleva"),
    world2: c("around the world", "por todo el mundo"),
    worldBody: c(
      "The Global Kindness Season runs from 1 November 2026 to 31 January 2027, with partners in many countries. Our goal: to spark one billion acts of kindness.",
      "La Global Kindness Season va del 1 de noviembre de 2026 al 31 de enero de 2027, con aliados en muchos países. Nuestra meta: impulsar mil millones de actos de bondad.",
    ),
    countries: c("countries taking part so far, live", "países participando hasta ahora, en vivo"),
    goal: c("1 billion", "mil millones"),
    goalLabel: c("acts of kindness, our goal", "de actos de bondad, nuestra meta"),
    nyc: c("Watch our New York City video", "Mira nuestro video de Nueva York"),
    nycMeta: c("From our Instagram", "De nuestro Instagram"),
    nycTitle: c("Kindness Forward in New York City", "Kindness Forward en Nueva York"),
    nycOpen: c("Open it on Instagram", "Ábrelo en Instagram"),
    partnersAlt: c("Some of our partners", "Algunos de nuestros aliados"),
    // the four real moments from Pásalo Pa'lante's 2025 music video: someone on their own, then someone being kind to them
    people: [
      {
        apart: c("A man playing a wooden flute on his own by the sea in La Perla, San Juan", "Un hombre toca una flauta de madera, solo, junto al mar en La Perla, San Juan"),
        together: c("Another man sits down beside him and they laugh together", "Otro hombre se sienta a su lado y ríen juntos"),
      },
      {
        apart: c("A man playing guitar on his own in Old San Juan", "Un hombre toca guitarra, solo, en el Viejo San Juan"),
        together: c("He stops to shake hands with someone sitting by the big San Juan letters", "Se detiene a darle la mano a alguien sentado junto a las letras grandes de San Juan"),
      },
      {
        apart: c("A woman driving through town, smiling", "Una mujer maneja por el pueblo, sonriente"),
        together: c("She hands a kindness card out of her car window", "Entrega una tarjeta de bondad por la ventana del carro"),
      },
      {
        apart: c("A young man carrying a box of fruit past a white cathedral", "Un joven lleva una caja de frutas frente a una catedral blanca"),
        together: c("He hands the fruit to a man resting on a park bench", "Le entrega las frutas a un hombre que descansa en un banco del parque"),
      },
    ],
  },
  meditation: {
    barLabel: c("United Nations World Meditation Day announcement", "Anuncio del Día Mundial de la Meditación de las Naciones Unidas"),
    barTitle: c("United Nations World Meditation Day, 21 December:", "Día Mundial de la Meditación de las Naciones Unidas, 21 dic:"),
    barBody: c(
      "a live global broadcast with Daaji and Heartfulness, and special guests from around the world to be revealed soon. Pre-register to hear first.",
      "una transmisión global en vivo con Daaji y Heartfulness, y con invitados especiales de todo el mundo que revelaremos pronto. Preinscríbete para enterarte primero.",
    ),
    barClose: c("Hide this announcement", "Ocultar este anuncio"),
    eyebrow: c("United Nations World Meditation Day, 21 December", "Día Mundial de la Meditación de las Naciones Unidas, 21 de diciembre"),
    month: c("December", "de diciembre"),
    // Simone, 10 Dec: lead with universal, inclusive words (meditate, pray or sit in silence); times in India, EST and UK
    line1: c("Meditate, pray or sit in silence", "Medita, ora o quédate en silencio"),
    line2: c("with millions around the world", "con millones de personas en todo el mundo"),
    when: c(
      "Monday 21 December · 8:00 PM India (IST) · 9:30 AM New York (EST) · 2:30 PM UK",
      "Lunes 21 de diciembre · 8:00 p. m. India (IST) · 9:30 a. m. Nueva York (EST) · 2:30 p. m. Reino Unido",
    ),
    body: c(
      "Join us for a guided heart-centred moment with Daaji and Heartfulness, live on YouTube: love for oneself, love for all living beings and love for planet Earth. Whatever you believe, you're welcome.",
      "Acompáñanos en un momento guiado centrado en el corazón con Daaji y Heartfulness, en vivo por YouTube: amor por uno mismo, amor por todos los seres vivos y amor por el planeta Tierra. Creas en lo que creas, aquí hay un lugar para ti.",
    ),
    // the teaser: guests are coming, nobody is named (Simone, 10 Dec)
    guestsKicker: c("Special guests to be revealed", "Invitados especiales por revelar"),
    guests: c(
      "The global broadcast will bring together leaders from government and education, business leaders, community leaders, celebrities and scientists. We'll reveal who soon, and people who pre-register hear first.",
      "La transmisión global reunirá a líderes de gobierno y de educación, líderes empresariales, líderes comunitarios, celebridades y científicos. Pronto revelaremos quiénes, y quienes se preinscriban se enterarán primero.",
    ),
    linkNote: c("Pre-register and we'll send you the livestream link and every update.", "Preinscríbete y te enviaremos el enlace de la transmisión y cada novedad."),
    cta: c("Pre-register", "Pre-regístrate"),
    daysToGo: c("{n} days to go", "Faltan {n} días"),
    oneDay: c("Tomorrow", "Es mañana"),
    breatheIn: c("Breathe in", "Inhala"),
    breatheOut: c("Breathe out", "Exhala"),
    note: c(
      "United Nations World Meditation Day was proclaimed by the UN General Assembly.",
      "El Día Mundial de la Meditación de las Naciones Unidas fue proclamado por la Asamblea General de la ONU.",
    ),
  },
  live: {
    eyebrow: c("Live numbers", "En vivo"),
    line1: c("The season so far,", "Así va la temporada,"),
    line2: c("updated as it happens", "al momento"),
    pledges: c("pledges so far", "promesas hasta ahora"),
    pledgesNote: c("Every pledge registered with us, from people and from partners.", "Cada promesa registrada, de personas y de aliados."),
    countries: c("countries taking part", "países participando"),
    partners: c("partners, from schools to whole municipalities", "aliados, desde escuelas hasta municipios enteros"),
    daysLeft: c("days left in the Global Kindness Season", "días quedan de la Global Kindness Season"),
    seasonOver: c("The Global Kindness Season has ended", "La Global Kindness Season terminó"),
    seasonDates: c("1 Nov 2026 to 31 Jan 2027", "1 nov 2026 al 31 ene 2027"),
    goal: c("Goal: 1 billion acts of kindness", "Meta: mil millones de actos de bondad"),
    asOf: c("Live from our records, updated", "En vivo de nuestros registros, actualizado a las"),
    partnersLink: c("See our partners", "Ver los aliados"),
    mapLink: c("Open the live map", "Abrir el mapa en vivo"),
  },
  latest: {
    title: c("Latest pledges", "Últimas promesas"),
    live: c("Live", "En vivo"),
    from: c("from", "desde"),
    note: c("First names only. Pledges from organisations aren't on the map, as they span many countries.", "Solo nombres de pila. Las promesas de organizaciones no salen en el mapa, porque abarcan muchos países."),
  },
  join: {
    eyebrow: c("How to join", "Cómo unirte"),
    lead: c("Now it's your turn.", "Ahora te toca a ti."),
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
    // a small way in to /fashion under the four cards (Simone, 14 Dec 2026)
    fashionAsk: c("Work in fashion?", "¿Trabajas en la moda?"),
    fashionCta: c("Kindness is fashionable", "La bondad está de moda"),
    fashionWith: c("with LA Fashion Closet", "con LA Fashion Closet"),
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
