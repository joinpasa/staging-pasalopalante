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
    // 30 Dec 2026: the season's main message, with its date and two buttons
    line1: c("A little kindness can change your day.", "Un poco de bondad puede cambiar tu día."),
    tag: c("Together,", "Juntos,"),
    line2: c("we can change the world.", "podemos cambiar el mundo."),
    cta: c("Take the Kindness Pledge", "Haz la Promesa de Bondad"),
    ctaToday: c("Get Today's Dose of Kindness", "Recibe tu dosis de bondad de hoy"),
    body: c(
      "Simple acts of kindness can bring more happiness, connection and hope into your life and the lives of others. Join us by January 31 to inspire one billion acts of kindness.",
      "Los actos sencillos de bondad pueden traer más alegría, conexión y esperanza a tu vida y a la de otras personas. Únete hasta el 31 de enero para inspirar mil millones de actos de bondad.",
    ),
    // once the season is over (from 1 February, Puerto Rico time) the date drops out by itself
    bodyAfter: c(
      "Simple acts of kindness can bring more happiness, connection and hope into your life and the lives of others. Do one kind act today, and pass kindness forward.",
      "Los actos sencillos de bondad pueden traer más alegría, conexión y esperanza a tu vida y a la de otras personas. Haz un acto de bondad hoy y pásalo pa'lante.",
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
  // Today's dose of kindness: one small idea a day, in the hero above the partner logos (TodayKindness.tsx)
  today: {
    eyebrow: c("Today's dose of kindness", "Tu dosis de bondad de hoy"),
    note: c("You never need an account to do an act of kindness.", "Nunca necesitas una cuenta para hacer un acto de bondad."),
    share: c("Pass this idea on", "Pasa esta idea"),
    copied: c("Copied, ready to paste to a friend", "Copiado, listo para enviárselo a alguien"),
    more: c("More kind ideas", "Más ideas de bondad"),
    everyDay: c(
      "Kindness is for every day. Let's make this season the moment the world gets started.",
      "La bondad es para todos los días. Hagamos de esta temporada el momento en que el mundo empieza.",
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
    ctaNote: c("It takes a minute, and you don't need money to be kind.", "Toma un minuto, y no necesitas dinero para ser amable."),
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
    world1: c("People are passing it on", "La gente lo pasa pa'lante"),
    world2: c("around the world", "por todo el mundo"),
    worldBody: c(
      "People around the world are promising small acts of kindness to the people near them. Join them this Global Kindness Season, until 31 January 2027, and help spark one billion acts of kindness.",
      "Personas de todo el mundo están prometiendo pequeños actos de bondad a la gente que tienen cerca. Únete a esta Global Kindness Season, hasta el 31 de enero de 2027, y ayuda a impulsar mil millones de actos de bondad.",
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
  // World Meditation Day, 21 December 2026: the replay (22 Dec)
  meditation: {
    eyebrow: c("United Nations World Meditation Day, 21 December", "Día Mundial de la Meditación de las Naciones Unidas, 21 de diciembre"),
    line1: c("Watch the replay", "Mira la repetición"),
    line2: c("of our global broadcast", "de nuestra transmisión global"),
    body: c(
      "Pass Kindness Forward and Heartfulness came together, with Daaji, Chin Yao and guests from around the world. The replay opens right after the meditation, with their words on kindness.",
      "Pass Kindness Forward y Heartfulness se unieron, con Daaji, Chin Yao e invitados de todo el mundo. La repetición empieza justo después de la meditación, con sus palabras sobre la bondad.",
    ),
    youtube: c("Open on YouTube", "Abrir en YouTube"),
    cta: c("See more from the day", "Ver más de ese día"),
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
    step1Body: c("Get your daily dose of kindness, and send it to someone who needs a little hope.", "Recibe tu dosis diaria de bondad y envíasela a alguien que necesite un poco de esperanza."),
    step2Title: c("Register your pledge", "Registra tu promesa"),
    step2Body: c(
      "Choose one, two or three kind acts a day. A kind word counts, and so does listening.",
      "Elige uno, dos o tres actos de bondad al día. Una palabra amable cuenta, y escuchar también.",
    ),
    step2Cta: c("Pledge right here", "Promete aquí mismo"),
    step3Title: c("Amplify it", "Amplifícalo"),
    step3Body: c(
      "Bring your school, your team, your town or your community with you, through our four pillars.",
      "Trae contigo a tu escuela, tu equipo, tu pueblo o tu comunidad, a través de nuestros cuatro pilares.",
    ),
    pillars: [c("Education", "Educación"), c("Media", "Medios"), c("Kindness Champions", "Campeones de la Bondad"), c("Organizations", "Organizaciones")],
    pillarsLink: c("See the four ways to take part", "Mira las cuatro formas de participar"),
    formEyebrow: c("Step 2, right here", "Paso 2, aquí mismo"),
    formLine1: c("Make your", "Haz tu"),
    formLine2: c("pledge", "promesa"),
    formBody: c(
      "Promise a few kind acts by January 31. Helping, listening and saying thank you all count, and you don't need money to start today.",
      "Promete algunos actos de bondad hasta el 31 de enero. Ayudar, escuchar y dar las gracias cuentan, y no necesitas dinero para empezar hoy.",
    ),
    // from 1 February (Puerto Rico time) the date drops out by itself
    formBodyAfter: c(
      "Promise a few kind acts. Helping, listening and saying thank you all count, and you don't need money to start today.",
      "Promete algunos actos de bondad. Ayudar, escuchar y dar las gracias cuentan, y no necesitas dinero para empezar hoy.",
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
    eyebrow: c("Real people, real stories", "Gente real, historias reales"),
    line1: c("The world is kinder", "El mundo es más amable"),
    line2: c("than we think", "de lo que creemos"),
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
    tagline: c("Together, let's make the world better", "Juntos, hagamos un mundo mejor"),
    big1: c("Pass kindness", "Pásalo"),
    big2: c("forward", "pa'lante"),
    line2: c("It starts with you.", "Empieza contigo."),
    body: c(
      "Make your day better, make someone else's day better, and invite three people to do the same. Share it with #PassKindnessForward.",
      "Mejora tu día, mejora el día de alguien más e invita a tres personas a hacer lo mismo. Compártelo con #PassKindnessForward.",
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
