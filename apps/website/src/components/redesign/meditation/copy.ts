import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * Copy for /meditation-day (World Meditation Day with Heartfulness, 21 December 2026). English and Spanish per string,
 * read with `useMeditationCopy()`; other languages fall back to English until these move into the locale files.
 *
 * Wording rules for this page (checked 9 Dec 2026):
 *  - World Meditation Day was "proclaimed by the United Nations General Assembly". Never the UN emblem, never
 *    "official UN event", "UN-endorsed" or "in partnership with the UN".
 *  - Heartfulness's 2025 record is theirs: the Guinness World Records title "Most viewers of a guided meditation live
 *    stream on YouTube", 357,635, on 21 December 2025. The 20 million in 175 countries is always "an estimate by
 *    Heartfulness" and never tied to the Guinness record.
 *  - Our own record stays "more than 1.1 million pledges, recognised by Official World Record" (never Guinness).
 *  - Global coherence is HeartMath's hypothesis ("HeartMath's Global Coherence Initiative explores ..."), not proven.
 *  - IN TRUTH: "Garmin and other supported wearables"; never Fitbit, Apple Watch or Oura, never "measures coherence",
 *    never "clinical-grade". The app is rated 18+, so the words speak to adults.
 *  - No exclamation marks, no all caps, warm full sentences.
 */
type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

export const meditationCopy = {
  seoTitle: c(
    "World Meditation Day, 21 December: meditate with the world | Kindness Forward",
    "Día Mundial de la Meditación, 21 de diciembre: medita con el mundo | Kindness Forward",
  ),
  seoDesc: c(
    "Join Heartfulness and Kindness Forward on Monday 21 December for a free 20-minute guided meditation with Daaji, live on YouTube. Pre-register and we'll remind you.",
    "Únete a Heartfulness y Kindness Forward el lunes 21 de diciembre para una meditación guiada gratuita de 20 minutos con Daaji, en vivo por YouTube. Preinscríbete y te lo recordamos.",
  ),

  hero: {
    dayName: c("World Meditation Day", "Día Mundial de la Meditación"),
    date: c("Monday 21 December 2026", "Lunes 21 de diciembre de 2026"),
    with: c("with", "con"),
    h1a: c("On 21 December,", "El 21 de diciembre,"),
    h1b: c("the world meditates", "el mundo medita"),
    h1c: c("together", "unido"),
    lede: c(
      "Kindness Forward and Heartfulness invite you to a free 20-minute guided meditation with Daaji, live on YouTube. Last year Heartfulness brought together one of the largest meditations in history. This year, with your help, it can be bigger still.",
      "Kindness Forward y Heartfulness te invitan a una meditación guiada gratuita de 20 minutos con Daaji, en vivo por YouTube. El año pasado Heartfulness reunió una de las meditaciones más grandes de la historia. Este año, con tu ayuda, puede ser aún más grande.",
    ),
    timerLabel: c("Time left until World Meditation Day", "Tiempo que falta para el Día Mundial de la Meditación"),
    days: c("days", "días"),
    hours: c("hours", "horas"),
    minutes: c("minutes", "minutos"),
    seconds: c("seconds", "segundos"),
    yourTime: c("Your time:", "Tu hora:"),
    otherZones: c("See other time zones", "Ver otras zonas horarias"),
    cta: c("Pre-register", "Preinscríbete"),
    ctaHeartfulness: c("Get the livestream link from Heartfulness", "Recibe el enlace de la transmisión con Heartfulness"),
    liveNow: c(
      "Happening now. Heartfulness sends the livestream link to everyone who registers on their page.",
      "Está pasando ahora. Heartfulness envía el enlace de la transmisión a todas las personas que se registran en su página.",
    ),
    after: c(
      "The session has finished. Heartfulness keeps the recording up for 48 hours, so you can still meditate with it.",
      "La sesión terminó. Heartfulness deja la grabación disponible por 48 horas, así que todavía puedes meditar con ella.",
    ),
    ended: c(
      "Thank you to everyone who paused with the world. The kindness carries on all season.",
      "Gracias a todas las personas que hicieron una pausa con el mundo. La bondad sigue toda la temporada.",
    ),
    photoAlt: c(
      "Four people sit cross-legged on a rock above the sea at dawn, eyes closed, each with a hand on their heart",
      "Cuatro personas sentadas sobre una roca frente al mar al amanecer, con los ojos cerrados y una mano sobre el corazón",
    ),
    photoTag: c("A hand on the heart", "Una mano en el corazón"),
    // the giant date in the opening (decorative: the h1 says it too)
    dateDay: c("21", "21"),
    dateMonth: c("December", "de diciembre"),
    unNote: c(
      "World Meditation Day was proclaimed by the United Nations General Assembly in December 2024, marking 21 December each year.",
      "El Día Mundial de la Meditación fue proclamado por la Asamblea General de las Naciones Unidas en diciembre de 2024, para celebrarse cada 21 de diciembre.",
    ),
    source: c("Source", "Fuente"),
  },

  big: {
    h2a: c("Last year, one of the", "El año pasado, una de las"),
    h2b: c("largest meditations in history", "meditaciones más grandes de la historia"),
    recordLabel: c(
      "viewers of a guided meditation live stream on YouTube",
      "espectadores de una meditación guiada transmitida en vivo por YouTube",
    ),
    recordNote: c(
      "Heartfulness holds the Guinness World Records title for the most viewers of a guided meditation live stream on YouTube, set on 21 December 2025.",
      "Heartfulness tiene el título de Guinness World Records por la mayor cantidad de espectadores de una meditación guiada transmitida en vivo por YouTube, logrado el 21 de diciembre de 2025.",
    ),
    estimate: c("20 million", "20 millones"),
    estimateLabel: c("people in 175 countries took part", "de personas en 175 países participaron"),
    estimateNote: c("That is Heartfulness's own estimate of everyone who joined in.", "Es el estimado de Heartfulness de todas las personas que se unieron."),
    // Heartfulness's own press release, 28 Nov 2026 (D:/PKF/website-golive/press): checked wording only
    partnerLabel: c("Heartfulness and Global Kindness Season", "Heartfulness y la Global Kindness Season"),
    partnerMore: c("More than", "Más de"),
    partnerNumber: c("144 million", "144 millones"),
    partnerUnit: c("acts of kindness pledged by Heartfulness", "actos de bondad prometidos por Heartfulness"),
    partnerBody: c(
      "As a Global Strategic Partner of Global Kindness Season, Heartfulness has pledged more than 144 million acts of kindness toward the goal of one billion, and is bringing in its 5,000 meditation centres in 160 countries through 31 January 2027.",
      "Como Global Strategic Partner de la Global Kindness Season, Heartfulness prometió más de 144 millones de actos de bondad rumbo a la meta de mil millones, y suma sus 5,000 centros de meditación en 160 países hasta el 31 de enero de 2027.",
    ),
    quote: c(
      "True kindness is rarely forced; it flows naturally from a regulated, peaceful heart.",
      "La verdadera bondad rara vez se fuerza; fluye de forma natural de un corazón regulado y en paz.",
    ),
    quoteBy: c("Daaji, Global Guide of Heartfulness", "Daaji, guía global de Heartfulness"),
    // the Spanish is our own translation of Daaji's English words
    quoteNote: c("", "Traducción nuestra."),
    biggerA: c("This year,", "Este año,"),
    biggerB: c("let's make it bigger, together", "hagámosla más grande, juntos"),
    biggerBody: c(
      "Every person who pre-registers, and every friend they bring, adds another heart to the moment. Sign up for a reminder, then pass the invitation on to the people you love.",
      "Cada persona que se preinscribe, y cada amistad que trae, suma otro corazón al momento. Inscríbete para recibir un recordatorio y luego pasa la invitación a las personas que quieres.",
    ),
    count: c("people have pre-registered with us so far", "personas ya se preinscribieron con nosotros"),
    photoCircle: c(
      "A small group meditating together on a rock above the sea",
      "Un grupo pequeño medita junto sobre una roca frente al mar",
    ),
    photoElders: c("An older couple meditating side by side in a park", "Una pareja mayor medita lado a lado en un parque"),
  },

  coherence: {
    h2a: c("Why a shared pause matters", "Por qué importa una pausa compartida"),
    h2b: c("Many hearts, one rhythm", "Muchos corazones, un mismo ritmo"),
    body1: c(
      "HeartMath's Global Coherence Initiative explores a hopeful idea: when many people hold heart-focused states of care at the same time, it may help create a more coherent global field.",
      "La Global Coherence Initiative de HeartMath explora una idea esperanzadora: cuando muchas personas sostienen al mismo tiempo estados de cuidado centrados en el corazón, eso podría ayudar a crear un campo global más coherente.",
    ),
    body2: c(
      "It is a hypothesis their researchers are still studying, not settled science. What we can say for sure is that it's a beautiful reason to sit down together, all at the same moment.",
      "Es una hipótesis que sus investigadores siguen estudiando, no una ciencia comprobada. Lo que sí podemos decir es que es una razón hermosa para sentarnos juntos, todos en el mismo momento.",
    ),
    linkGci: c("About the Global Coherence Initiative", "Sobre la Global Coherence Initiative"),
    linkGlobal: c("What global coherence means", "Qué significa la coherencia global"),
    linkApp: c("The Global Coherence app", "La app Global Coherence"),
    linksNote: c("HeartMath's pages, in English", "Páginas de HeartMath, en inglés"),
    mapLabel: c(
      "Illustration: points of light around the world, pulsing out of step at first and then in one rhythm",
      "Ilustración: puntos de luz en todo el mundo que laten a destiempo al principio y luego al mismo ritmo",
    ),
    mapNote: c(
      "An illustration, not live data: hearts around the world falling into one rhythm as you scroll.",
      "Una ilustración, no datos en vivo: corazones de todo el mundo que encuentran un mismo ritmo mientras bajas.",
    ),
    syncLabel: c("in rhythm", "al mismo ritmo"),
    prTitle: c("What we saw in Puerto Rico last year", "Lo que vimos en Puerto Rico el año pasado"),
    // TODO when the map arrives: confirm the caption and credit with HeartMath.
    mapCaption: c("HeartMath's map from our Puerto Rico meditation, 2025.", "El mapa de HeartMath de nuestra meditación en Puerto Rico, 2025."),
    mapAlt: c("HeartMath's coherence map from Puerto Rico, 2025", "Mapa de coherencia de HeartMath en Puerto Rico, 2025"),
  },

  pause: {
    h2a: c("A five-minute pause", "Una pausa de cinco minutos"),
    h2b: c("Three ways to love", "Tres formas de amar"),
    intro: c(
      "Try it now, and come back to it on the 21st. Sit comfortably, let your shoulders drop and follow the sun: breathe in as it rises, breathe out as it settles.",
      "Pruébala ahora y vuelve a ella el 21. Siéntate con comodidad, relaja los hombros y sigue al sol: inhala cuando sube, exhala cuando baja.",
    ),
    stages: [
      {
        t: c("Love for yourself", "Amor por ti"),
        g: c(
          "Rest a hand on your heart. With each breath, offer yourself the patience you so easily give to others.",
          "Pon una mano sobre el corazón. Con cada respiración, regálate la paciencia que tan fácilmente das a los demás.",
        ),
        alt: c("A man with his eyes closed, his face turned up to the sky", "Un hombre con los ojos cerrados y el rostro hacia el cielo"),
      },
      {
        t: c("Love for all living beings", "Amor por todos los seres vivos"),
        g: c(
          "Bring to mind someone you love, then someone you find hard, then every creature that shares this world. Wish them all well.",
          "Piensa en alguien que amas, luego en alguien que te cuesta, y luego en cada criatura que comparte este mundo. Deséales a todos el bien.",
        ),
        alt: c("Two friends sitting on the grass in a park, palms together, smiling at each other", "Dos amigas sentadas en la grama de un parque, con las palmas juntas, se sonríen"),
      },
      {
        t: c("Love for planet Earth", "Amor por el planeta Tierra"),
        g: c(
          "Picture the oceans, the forests and the open sky. Breathe out thanks for the only home we all share.",
          "Imagina los océanos, los bosques y el cielo abierto. Exhala gratitud por el único hogar que todos compartimos.",
        ),
        alt: c("A woman outdoors with her arms open wide and her face to the sun", "Una mujer al aire libre con los brazos abiertos y el rostro hacia el sol"),
      },
    ],
    inhale: c("Breathe in", "Inhala"),
    exhale: c("Breathe out", "Exhala"),
    ready: c("Ready when you are", "Cuando quieras"),
    start: c("Begin the pause", "Comenzar la pausa"),
    pauseBtn: c("Pause", "Pausar"),
    resume: c("Continue", "Continuar"),
    restart: c("Start again", "Empezar de nuevo"),
    part: c("Part {n} of 3", "Parte {n} de 3"),
    left: c("left", "restantes"),
    done: c(
      "Thank you for pausing. Carry that feeling into one kind act today.",
      "Gracias por hacer esta pausa. Lleva ese sentimiento a un acto de bondad hoy.",
    ),
    reduced: c(
      "Your device asks for less motion, so the words will guide each breath instead of the sun.",
      "Tu dispositivo pide menos movimiento, así que las palabras guiarán cada respiración en lugar del sol.",
    ),
    jump: c("Go to part {n}", "Ir a la parte {n}"),
  },

  intruth: {
    h2a: c("Notice how you feel", "Observa cómo te sientes"),
    h2b: c("with our partner InTruth", "con nuestro aliado InTruth"),
    body: c(
      "InTruth is an emotion and wellbeing app, and our partner for World Meditation Day. They will be measuring how people feel around the meditation, so download the app before the 21st and use it when you sit down with us.",
      "InTruth es una app de emociones y bienestar, y nuestro aliado para el Día Mundial de la Meditación. Van a medir cómo se sienten las personas alrededor de la meditación, así que descarga la app antes del 21 y úsala cuando te sientes con nosotros.",
    ),
    wearT: c("With a Garmin or another supported wearable", "Con un Garmin u otro dispositivo compatible"),
    wearB: c(
      "InTruth reads your beat-to-beat heart data to estimate how you feel and gives you a Regulation Score. This is where the data is richest: InTruth works with more than 100 Garmin models.",
      "InTruth lee los datos de tu corazón latido a latido para estimar cómo te sientes y te da un Regulation Score. Aquí es donde los datos son más completos: InTruth funciona con más de 100 modelos de Garmin.",
    ),
    noWearT: c("No wearable? It still counts", "¿Sin dispositivo? También cuenta"),
    noWearB: c(
      "You can still use InTruth's journal check-ins to note how you feel, for example just before the meditation and again after it.",
      "Puedes usar las anotaciones del diario de InTruth para registrar cómo te sientes, por ejemplo justo antes de la meditación y otra vez después.",
    ),
    adults: c("InTruth is for adults: the app is rated 18+.", "InTruth es para personas adultas: la app tiene clasificación 18+."),
    appStore: c("Download on the App Store", "Descárgala en App Store"),
    play: c("Get it on Google Play", "Consíguela en Google Play"),
    site: c("Learn about InTruth", "Conoce InTruth"),
    photoAlt: c("A young woman meditating outdoors under a blue sky, eyes closed", "Una joven medita al aire libre bajo un cielo azul, con los ojos cerrados"),
  },

  when: {
    h2a: c("Monday 21 December,", "Lunes 21 de diciembre,"),
    h2b: c("wherever you are", "dondequiera que estés"),
    yours: c("Your time", "Tu hora"),
    note: c("Times are worked out from 14:30 UTC.", "Horas calculadas a partir de las 14:30 UTC."),
    what: c("What", "Qué"),
    whatV: c(
      "A 20-minute guided meditation with Daaji of Heartfulness, about 30 minutes in all, for first-time meditators and seasoned practitioners alike.",
      "Una meditación guiada de 20 minutos con Daaji de Heartfulness, unos 30 minutos en total, para quienes meditan por primera vez y para quienes ya tienen práctica.",
    ),
    where: c("Where", "Dónde"),
    whereV: c(
      "Live on YouTube from Kanha Shanti Vanam, Heartfulness's world headquarters near Hyderabad, India. Register with Heartfulness and they will send you the link by email or WhatsApp.",
      "En vivo por YouTube desde Kanha Shanti Vanam, la sede mundial de Heartfulness cerca de Hyderabad, India. Regístrate con Heartfulness y te enviarán el enlace por email o WhatsApp.",
    ),
    cost: c("Cost", "Costo"),
    costV: c(
      "Free and open to everyone. Heartfulness offers its meditation free of charge, through certified volunteer trainers.",
      "Gratis y abierta a todo el mundo. Heartfulness ofrece su meditación sin costo, a través de instructores voluntarios certificados.",
    ),
    missed: c("Missed it?", "¿Te la perdiste?"),
    missedV: c("The recording stays up for 48 hours after the session.", "La grabación queda disponible por 48 horas después de la sesión."),
    google: c("Add to Google Calendar", "Añadir a Google Calendar"),
    ics: c("Apple or Outlook (.ics)", "Apple u Outlook (.ics)"),
    photoAlt: c("A woman meditating on a quiet beach in the early morning", "Una mujer medita en una playa tranquila temprano en la mañana"),
    calTitle: c("World Meditation Day with Heartfulness", "Día Mundial de la Meditación con Heartfulness"),
    calDetails: c(
      "A free 20-minute guided meditation with Daaji, live on YouTube. Register with Heartfulness for the livestream link: https://meditationday.global/en/",
      "Una meditación guiada gratuita de 20 minutos con Daaji, en vivo por YouTube. Regístrate con Heartfulness para recibir el enlace: https://meditationday.global/en/",
    ),
  },

  form: {
    h2a: c("Pre-register", "Preinscríbete"),
    h2b: c("and we'll remind you", "y te lo recordamos"),
    body: c(
      "Leave your name and email and we'll remind you before the 21st. It also helps us show how many people are coming with Kindness Forward. To get the livestream link itself, you'll register on Heartfulness's page too: we'll take you there next.",
      "Déjanos tu nombre y tu email y te lo recordaremos antes del 21. También nos ayuda a mostrar cuántas personas llegan con Kindness Forward. Para recibir el enlace de la transmisión, también te registrarás en la página de Heartfulness: te llevamos allí en el próximo paso.",
    ),
    firstName: c("First name", "Nombre"),
    email: c("Email", "Email"),
    country: c("Country", "País"),
    countryPick: c("Choose your country", "Elige tu país"),
    whatsapp: c("WhatsApp number (optional)", "Número de WhatsApp (opcional)"),
    whatsappHelp: c(
      "With the country code, for example +1 787 555 0100. Only if you'd like a reminder there too.",
      "Con el código de país, por ejemplo +1 787 555 0100. Solo si quieres un recordatorio por ahí también.",
    ),
    reminders: c(
      "Yes, send me reminders about World Meditation Day by email, and on WhatsApp if I added my number.",
      "Sí, envíenme recordatorios del Día Mundial de la Meditación por email, y por WhatsApp si añadí mi número.",
    ),
    pledge: c(
      "I'd also like to pledge acts of kindness for Global Kindness Season.",
      "También quiero prometer actos de bondad para la Global Kindness Season.",
    ),
    privacy: c("We keep your details safe and never sell them. Read our", "Cuidamos tus datos y nunca los vendemos. Lee nuestra"),
    privacyLink: c("privacy policy", "política de privacidad"),
    submit: c("Pre-register", "Preinscribirme"),
    sending: c("Sending", "Enviando"),
    errFirst: c("Please add your first name.", "Por favor, escribe tu nombre."),
    errEmail: c("Please add a valid email.", "Por favor, escribe un email válido."),
    errCountry: c("Please choose your country.", "Por favor, elige tu país."),
    errWhatsapp: c("Please check the WhatsApp number and its country code.", "Por favor, revisa el número de WhatsApp y su código de país."),
    notLive: c(
      "Our reminder list isn't open just yet. You can already register with Heartfulness to get the livestream link, and please try us again soon.",
      "Nuestra lista de recordatorios todavía no está abierta. Ya puedes registrarte con Heartfulness para recibir el enlace, y vuelve a intentarlo con nosotros pronto.",
    ),
    rateLimited: c(
      "We've had a lot of sign-ups from your connection in a short time. Please try again in a few minutes.",
      "Recibimos muchas inscripciones desde tu conexión en poco tiempo. Por favor, inténtalo de nuevo en unos minutos.",
    ),
    error: c(
      "Something went wrong on our side. Please try again, or register directly with Heartfulness.",
      "Algo falló de nuestro lado. Inténtalo de nuevo o regístrate directamente con Heartfulness.",
    ),
    localPreview: c(
      "Local preview: nothing was sent. This is what people see after they sign up.",
      "Vista previa local: no se envió nada. Esto es lo que ven las personas después de inscribirse.",
    ),
  },

  thanks: {
    t1: c("Thank you, {name}.", "Gracias, {name}."),
    t1NoName: c("Thank you.", "Gracias."),
    t2: c("You're on the list.", "Ya estás en la lista."),
    s1T: c("Now get your livestream link", "Ahora recibe tu enlace de la transmisión"),
    s1B: c(
      "Heartfulness sends the YouTube link by email or WhatsApp to everyone who registers on their page. It takes a minute.",
      "Heartfulness envía el enlace de YouTube por email o WhatsApp a todas las personas que se registran en su página. Toma un minuto.",
    ),
    s1Btn: c("Register with Heartfulness", "Regístrate con Heartfulness"),
    s2T: c("Put it in your calendar", "Ponlo en tu calendario"),
    s3T: c("Bring someone with you", "Trae a alguien contigo"),
    s3B: c(
      "Every heart counts. Send the invitation to a friend, your family or your team.",
      "Cada corazón cuenta. Envía la invitación a una amistad, a tu familia o a tu equipo.",
    ),
    s4T: c("Make your kindness pledge", "Haz tu promesa de bondad"),
    s4B: c(
      "You said you'd like to pledge acts of kindness. It takes a minute, and it counts toward our goal: join us in sparking 1 billion acts of kindness.",
      "Nos dijiste que quieres prometer actos de bondad. Toma un minuto y cuenta para nuestra meta: únete para inspirar mil millones de actos de bondad.",
    ),
    s4Btn: c("Make your pledge", "Haz tu promesa"),
    shareText: c(
      "On 21 December, World Meditation Day, I'm joining a free 20-minute guided meditation with Heartfulness and Kindness Forward. Come and pause with me:",
      "El 21 de diciembre, Día Mundial de la Meditación, me uno a una meditación guiada gratuita de 20 minutos con Heartfulness y Kindness Forward. Ven a hacer una pausa conmigo:",
    ),
    copy: c("Copy the link", "Copiar el enlace"),
    copied: c("Link copied", "Enlace copiado"),
    again: c("Sign up someone else", "Inscribir a otra persona"),
  },

  finale: {
    l1: c("Meditate for peace.", "Medita por la paz."),
    l2: c("Act with kindness.", "Actúa con bondad."),
    l3: c("Pass it forward.", "Pásalo pa'lante."),
    body: c(
      "World Meditation Day falls in the middle of Global Kindness Season, from 1 November 2026 to 31 January 2027. It began in Puerto Rico with more than 1.1 million pledges, recognised by Official World Record. Now we're aiming for one billion acts of kindness.",
      "El Día Mundial de la Meditación cae en plena Global Kindness Season, del 1 de noviembre de 2026 al 31 de enero de 2027. Todo empezó en Puerto Rico con más de 1.1 millones de promesas, reconocidas por Official World Record. Ahora vamos por mil millones de actos de bondad.",
    ),
    join: c("Join the movement", "Únete al movimiento"),
    follow: c("Follow and share", "Sigue y comparte"),
    pledge: c("Register your pledge", "Registra tu promesa"),
    amplify: c("Amplify it: the four ways to take part", "Amplifícalo: las cuatro formas de participar"),
    partners: c("Together on 21 December", "Juntos el 21 de diciembre"),
    logoAlt: c("{name} logo", "Logo de {name}"),
    sources: c("Sources", "Fuentes"),
    srcUn: c("UN News: World Meditation Day (resolution 79/137, adopted by consensus on 6 December 2024)", "UN News: Día Mundial de la Meditación (resolución 79/137, adoptada por consenso el 6 de diciembre de 2024)"),
    srcGuinness: c("Guinness World Records: most viewers of a guided meditation live stream on YouTube", "Guinness World Records: mayor cantidad de espectadores de una meditación guiada en vivo por YouTube"),
    srcEstimate: c("Report of Heartfulness's estimate of 20 million people in 175 countries", "Nota sobre el estimado de Heartfulness de 20 millones de personas en 175 países"),
    srcRelease: c(
      "Heartfulness press release, 28 November 2026: Heartfulness's pledge of more than 144 million acts of kindness, the broadcast from Kanha Shanti Vanam, and Daaji's words",
      "Comunicado de prensa de Heartfulness, 28 de noviembre de 2026: la promesa de Heartfulness de más de 144 millones de actos de bondad, la transmisión desde Kanha Shanti Vanam y las palabras de Daaji",
    ),
    photoCredit: c("Photos: Pexels (models, used under the Pexels License).", "Fotos: Pexels (modelos, bajo la licencia de Pexels)."),
  },
};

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

export type MeditationCopy = Resolved<typeof meditationCopy>;

/** The page's copy in the visitor's language (Spanish or English; others fall back to English). */
export function useMeditationCopy(): MeditationCopy {
  const { lang } = useLanguage();
  return useMemo(() => resolve(meditationCopy, lang === "es"), [lang]);
}
