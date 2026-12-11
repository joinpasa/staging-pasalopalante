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
 *    stream on YouTube", 357,635, on 21 December 2025. The 20 million in 175 countries is Heartfulness's estimate.
 *    Their own headline joins the two, so it only appears as a quotation, with its attribution.
 *  - Guests (Simone, 10 Dec): say special guests WILL join (leaders from government and education, business and
 *    community leaders, celebrities, scientists) but never name or confirm anyone. Daaji and Heartfulness are confirmed.
 *  - No livestream or registration links yet (Simone, 10 Dec): "we'll send you the link" to people who pre-register.
 *  - Our own record stays "more than 1.1 million pledges, recognised by Official World Record" (never Guinness).
 *  - Global coherence is HeartMath's hypothesis ("HeartMath's Global Coherence Initiative explores ..."), not proven.
 *  - IN TRUTH: "Garmin and other supported wearables"; never Fitbit, Apple Watch or Oura, never "measures coherence",
 *    never "clinical-grade". The app is rated 18+, so the words speak to adults.
 *  - No exclamation marks, no all caps, warm full sentences. British spelling, as on the rest of the site.
 *
 * Version 2 (Simone, 10 Dec 2026): D:/PKF/website-golive/meditation-v2-copy.md, used word for word, section by section.
 */
type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

export const meditationCopy = {
  seoTitle: c(
    "United Nations World Meditation Day, 21 December: meditate with the world | Kindness Forward",
    "Día Mundial de la Meditación de las Naciones Unidas, 21 de diciembre: medita con el mundo | Kindness Forward",
  ),
  seoDesc: c(
    "Join Heartfulness and Kindness Forward on Monday 21 December for a free 20-minute guided meditation with Daaji, live on YouTube. Pre-register and we'll remind you.",
    "Únete a Heartfulness y Kindness Forward el lunes 21 de diciembre para una meditación guiada gratuita de 20 minutos con Daaji, en vivo por YouTube. Preinscríbete y te lo recordamos.",
  ),

  // 1. Hero
  hero: {
    kicker: c("United Nations World Meditation Day · Monday 21 December", "Día Mundial de la Meditación de las Naciones Unidas · Lunes 21 de diciembre"),
    unNote: c("Proclaimed by the UN General Assembly", "Proclamado por la Asamblea General de la ONU"),
    h1a: c("Join millions", "Únete a millones"),
    h1b: c("around the world", "en todo el mundo"),
    h1c: c("for a heart-centred moment", "en un momento centrado en el corazón"),
    loves: [
      c("Love for oneself", "Amor por uno mismo"),
      c("Love for all living beings", "Amor por todos los seres vivos"),
      c("Love for planet Earth", "Amor por el planeta Tierra"),
    ],
    // the teaser right under the headline (Simone, 10 Dec: people should think "who are these people, I have to sign up")
    guestsKicker: c("Special guests to be revealed", "Invitados especiales por revelar"),
    guestsTop: c("Special guests to be revealed: pre-register to hear first", "Invitados especiales por revelar: preinscríbete y entérate primero"),
    guests: c(
      "Leaders from government and education, business and community leaders, celebrities and scientists will join Daaji and Heartfulness on the global broadcast. Pre-register and you'll be the first to know who.",
      "Líderes de gobierno y de educación, líderes empresariales y comunitarios, celebridades y científicos se unirán a Daaji y Heartfulness en la transmisión global. Preinscríbete y serás de las primeras personas en saber quiénes.",
    ),
    lede: c(
      "Join us for a guided heart-centred moment with Daaji and Heartfulness, live on YouTube. Come to meditate, to pray or simply to sit in silence. Whatever you believe, you're welcome.",
      "Acompáñanos en un momento guiado centrado en el corazón con Daaji y Heartfulness, en vivo por YouTube. Ven a meditar, a orar o simplemente a estar en silencio. Creas en lo que creas, aquí hay un lugar para ti.",
    ),
    timesLabel: c("When it starts", "Cuándo empieza"),
    yourTime: c("Your time:", "Tu hora:"),
    otherZones: c("See other time zones", "Ver otras zonas horarias"),
    cta: c("Pre-register", "Preinscríbete"),
    followLabel: c("Follow us for the latest", "Síguenos para enterarte primero"),
    timerLabel: c("Time left until United Nations World Meditation Day", "Tiempo que falta para el Día Mundial de la Meditación de las Naciones Unidas"),
    days: c("days", "días"),
    hours: c("hours", "horas"),
    minutes: c("minutes", "minutos"),
    seconds: c("seconds", "segundos"),
    liveNow: c(
      "Happening now. Everyone who pre-registered has the livestream link from us by email, and on WhatsApp if they added a number.",
      "Está pasando ahora. Todas las personas que se preinscribieron recibieron el enlace de la transmisión por email, y por WhatsApp si añadieron su número.",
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
    source: c("Source", "Fuente"),
  },

  // 2. The broadcast, with the counter
  broadcast: {
    kicker: c("A global broadcast", "Una transmisión global"),
    h2: c("One of the largest heart-centred moments in history", "Uno de los momentos centrados en el corazón más grandes de la historia"),
    body1: c(
      "On 21 December, millions of people around the world will pause together. Daaji and Heartfulness lead the global broadcast, and special guests will join them: leaders from government and education, heart-centred community and business leaders, celebrities and scientists from every corner of the world.",
      "El 21 de diciembre, millones de personas en todo el mundo harán una pausa juntas. Daaji y Heartfulness guían la transmisión global, y se les unirán invitados especiales: líderes de gobierno y de educación, líderes comunitarios y empresariales que viven con el corazón al centro, celebridades y científicos de todos los rincones del mundo.",
    ),
    body2: c(
      "This is going to be big. We'll reveal the names soon, and people who pre-register hear first, along with the livestream link.",
      "Esto va a ser grande. Pronto revelaremos los nombres, y quienes se preinscriban se enterarán primero, junto con el enlace de la transmisión.",
    ),
    photoAlt: c(
      "Five adults, women and men, meditate together on a sunlit rock above the sea",
      "Cinco personas adultas, mujeres y hombres, meditan juntas sobre una roca soleada frente al mar",
    ),
  },
  counter: {
    sofar: c("{n} hearts pre-registered so far", "{n} corazones preinscritos hasta ahora"),
    next: c("Next milestone: {m} hearts", "Siguiente meta: {m} corazones"),
    help: c("Help us get there: pre-register and bring a friend", "Ayúdanos a llegar: preinscríbete y trae a alguien"),
    // ES: the gender-neutral alternative from the copy file
    first: c("Be one of the first 1,000 hearts", "Súmate a los primeros 1,000 corazones"),
    barLabel: c("Pre-registrations toward the next milestone", "Preinscripciones rumbo a la siguiente meta"),
  },

  // 3. Everyone is welcome
  welcome: {
    kicker: c("Open to everyone", "Abierto a todo el mundo"),
    h2: c("Meditate, pray or sit in silence", "Medita, ora o quédate en silencio"),
    body: c(
      "This moment belongs to everyone. However you find stillness, in meditation, in prayer or in quiet, you are welcome, whatever your faith or none.",
      "Este momento es de todos. Encuentres la calma como la encuentres, meditando, orando o en silencio, aquí hay un lugar para ti, tengas la fe que tengas o ninguna.",
    ),
    cards: [
      {
        t: c("Meditate", "Medita"),
        b: c(
          "Follow Daaji's guided meditation, a simple practice that turns your attention to the heart.",
          "Sigue la meditación guiada de Daaji, una práctica sencilla que lleva tu atención al corazón.",
        ),
        alt: c("A young woman meditating outdoors under a blue sky, eyes closed", "Una joven medita al aire libre bajo un cielo azul, con los ojos cerrados"),
      },
      {
        t: c("Pray", "Ora"),
        b: c(
          "Pray in your own words and your own tradition, alongside millions of others.",
          "Ora con tus propias palabras y en tu propia tradición, junto a millones de personas.",
        ),
        alt: c("A man with grey hair, eyes closed and palms together, in a sunny park", "Un hombre de pelo canoso, con los ojos cerrados y las palmas juntas, en un parque soleado"),
      },
      {
        t: c("Sit in silence", "Quédate en silencio"),
        b: c(
          "Close your eyes, rest a hand on your heart and simply be still with the world.",
          "Cierra los ojos, pon una mano sobre el corazón y quédate en calma con el mundo.",
        ),
        alt: c("An older man sits in warm evening sun with his eyes closed and a hand on his heart", "Un hombre mayor sentado bajo el sol de la tarde, con los ojos cerrados y una mano sobre el corazón"),
      },
    ],
  },

  // 4. Three ways to love (the five-minute pause, kept, with a shorter intro)
  pause: {
    h2a: c("A five-minute pause", "Una pausa de cinco minutos"),
    h2b: c("Three ways to love", "Tres formas de amar"),
    intro: c(
      "Try it now, then come back to it on the 21st. Follow the sun: breathe in as it rises, breathe out as it settles.",
      "Pruébala ahora y vuelve a ella el 21. Sigue al sol: inhala cuando sube, exhala cuando baja.",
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

  // 5. Heartfulness
  heartfulness: {
    kicker: c("Our partner, Heartfulness", "Nuestro aliado, Heartfulness"),
    h2: c("Last year, Heartfulness made history", "El año pasado, Heartfulness hizo historia"),
    // their media's own words (ANI), shown only as a quotation with its attribution
    quote: c(
      "Heartfulness Sets Guinness World Record as 20 Million Participate in Global Meditation on World Meditation Day",
      "Heartfulness establece un Récord Mundial Guinness con 20 millones de participantes en la meditación global del Día Mundial de la Meditación",
    ),
    quoteSource: c(
      "Heartfulness, United Nations World Meditation Day 2025 announcement, 31 December 2025",
      "Heartfulness, anuncio del Día Mundial de la Meditación de las Naciones Unidas 2025, 31 de diciembre de 2025",
    ),
    quoteNote: c("", "Traducción nuestra."),
    recordLabel: c(
      "viewers, the Guinness World Records title for the most viewers of a guided meditation live stream on YouTube, 21 December 2025",
      "espectadores, el título de Guinness World Records por la mayor cantidad de espectadores de una meditación guiada transmitida en vivo por YouTube, 21 de diciembre de 2025",
    ),
    estimate: c("20 million", "20 millones"),
    estimateLabel: c("people in 175 countries took part, by Heartfulness's estimate", "de personas en 175 países participaron, según el estimado de Heartfulness"),
    about: c(
      "Heartfulness is a global non-profit offering simple, secular meditation for inner calm and heart-centred living, always free of charge. Thousands of certified volunteer trainers serve more than 5,000 centres in 160 countries.",
      "Heartfulness es una organización global sin fines de lucro que ofrece meditación sencilla y secular para la calma interior y una vida centrada en el corazón, siempre gratis. Miles de instructores voluntarios certificados atienden más de 5,000 centros en 160 países.",
    ),
    partner: c(
      "As a Global Strategic Partner of Global Kindness Season, Heartfulness is helping us reach our goal of one billion acts of kindness.",
      "Como Global Strategic Partner de la Global Kindness Season, Heartfulness nos acompaña rumbo a nuestra meta de mil millones de actos de bondad.",
    ),
    daaji: c(
      "True kindness is rarely forced; it flows naturally from a regulated, peaceful heart.",
      "La verdadera bondad rara vez se fuerza; fluye de forma natural de un corazón regulado y en paz.",
    ),
    daajiBy: c("Daaji, Global Guide of Heartfulness", "Daaji, guía global de Heartfulness"),
    // the Spanish is our own translation of Daaji's English words
    daajiNote: c("", "Traducción nuestra."),
    srcGuinness: c("Guinness World Records", "Guinness World Records"),
    srcAni: c("The ANI story", "La nota de ANI"),
    srcEstimate: c("Report of the estimate", "Nota sobre el estimado"),
    photoAlt: c("An older couple meditating side by side in a park", "Una pareja mayor medita lado a lado en un parque"),
  },

  // 6. Why a shared pause matters (coherence, shorter)
  coherence: {
    h2a: c("Why a shared pause matters", "Por qué importa una pausa compartida"),
    h2b: c("Many hearts, one rhythm", "Muchos corazones, un mismo ritmo"),
    body: c(
      "HeartMath's Global Coherence Initiative explores a hopeful idea: when many people hold heart-focused care at the same moment, it may help create a more coherent global field. It is still being studied, and it is a beautiful reason to pause together.",
      "La Global Coherence Initiative de HeartMath explora una idea esperanzadora: cuando muchas personas sostienen un cuidado centrado en el corazón en el mismo momento, eso podría ayudar a crear un campo global más coherente. Todavía se estudia, y es una razón hermosa para hacer una pausa juntos.",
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

  intruth: {
    h2a: c("Notice how you feel", "Observa cómo te sientes"),
    h2b: c("with our partner InTruth", "con nuestro aliado InTruth"),
    body: c(
      "InTruth is an emotion and wellbeing app, and our partner for United Nations World Meditation Day. They will be measuring how people feel around the meditation, so download the app before the 21st and use it when you sit down with us.",
      "InTruth es una app de emociones y bienestar, y nuestro aliado para el Día Mundial de la Meditación de las Naciones Unidas. Van a medir cómo se sienten las personas alrededor de la meditación, así que descarga la app antes del 21 y úsala cuando te sientes con nosotros.",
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
      "Live on YouTube from Kanha Shanti Vanam, Heartfulness's world headquarters near Hyderabad, India. Pre-register here and we'll send you the link by email, and on WhatsApp if you add your number.",
      "En vivo por YouTube desde Kanha Shanti Vanam, la sede mundial de Heartfulness cerca de Hyderabad, India. Preinscríbete aquí y te enviaremos el enlace por email, y por WhatsApp si añades tu número.",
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
    calTitle: c("United Nations World Meditation Day with Heartfulness", "Día Mundial de la Meditación de las Naciones Unidas con Heartfulness"),
    calDetails: c(
      "A free 20-minute guided meditation with Daaji, live on YouTube. Pre-register at passkindnessforward.com/meditation-day and we'll send you the livestream link.",
      "Una meditación guiada gratuita de 20 minutos con Daaji, en vivo por YouTube. Preinscríbete en passkindnessforward.com/meditation-day y te enviaremos el enlace de la transmisión.",
    ),
  },

  form: {
    h2a: c("Pre-register", "Preinscríbete"),
    h2b: c("and we'll keep you updated", "y te mantenemos al tanto"),
    body: c(
      "Leave your name and email and we'll send you the livestream link, the news about the special guests and a reminder before the 21st. It also helps us show how many people are coming with Kindness Forward.",
      "Déjanos tu nombre y tu email y te enviaremos el enlace de la transmisión, las novedades sobre los invitados especiales y un recordatorio antes del 21. También nos ayuda a mostrar cuántas personas llegan con Kindness Forward.",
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
      "Yes, send me reminders about United Nations World Meditation Day by email, and on WhatsApp if I added my number.",
      "Sí, envíenme recordatorios del Día Mundial de la Meditación de las Naciones Unidas por email, y por WhatsApp si añadí mi número.",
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
      "Our list isn't open just yet. Please try again soon, and follow us for the latest in the meantime.",
      "Nuestra lista todavía no está abierta. Vuelve a intentarlo pronto y, mientras tanto, síguenos para enterarte de todo.",
    ),
    rateLimited: c(
      "We've had a lot of sign-ups from your connection in a short time. Please try again in a few minutes.",
      "Recibimos muchas inscripciones desde tu conexión en poco tiempo. Por favor, inténtalo de nuevo en unos minutos.",
    ),
    error: c(
      "Something went wrong on our side. Please try again in a moment.",
      "Algo falló de nuestro lado. Por favor, inténtalo de nuevo en un momento.",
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
    s1T: c("Watch your inbox", "Revisa tu bandeja de entrada"),
    s1B: c(
      "We'll send you the livestream link and the news about the special guests by email, and on WhatsApp if you added your number.",
      "Te enviaremos el enlace de la transmisión y las novedades sobre los invitados especiales por email, y por WhatsApp si añadiste tu número.",
    ),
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
      "On 21 December, United Nations World Meditation Day, I'm joining a free 20-minute guided meditation with Heartfulness and Kindness Forward. Come and pause with me:",
      "El 21 de diciembre, Día Mundial de la Meditación de las Naciones Unidas, me uno a una meditación guiada gratuita de 20 minutos con Heartfulness y Kindness Forward. Ven a hacer una pausa conmigo:",
    ),
    copy: c("Copy the link", "Copiar el enlace"),
    copied: c("Link copied", "Enlace copiado"),
    again: c("Sign up someone else", "Inscribir a otra persona"),
  },

  // 10. Finale
  finale: {
    tagline: c("Millions of hearts. One moment.", "Millones de corazones. Un solo momento."),
    h2: c("Let's make it even bigger, together", "Hagámoslo aún más grande, juntos"),
    body: c(
      "Pre-register, follow us, and invite every friend and organisation you can. Every heart that joins makes the moment bigger.",
      "Preinscríbete, síguenos e invita a todas las amistades y organizaciones que puedas. Cada corazón que se suma hace el momento más grande.",
    ),
    follow: c("Follow {h}", "Sigue a {h}"),
    share: c("Share the invitation", "Comparte la invitación"),
    l1: c("Meditate for peace.", "Medita por la paz."),
    l2: c("Act with kindness.", "Actúa con bondad."),
    l3: c("Pass it forward.", "Pásalo pa'lante."),
    season: c(
      "United Nations World Meditation Day falls in the middle of Global Kindness Season, from 1 November 2026 to 31 January 2027. It began in Puerto Rico with more than 1.1 million pledges, recognised by Official World Record. Now we're aiming for one billion acts of kindness.",
      "El Día Mundial de la Meditación de las Naciones Unidas cae en plena Global Kindness Season, del 1 de noviembre de 2026 al 31 de enero de 2027. Todo empezó en Puerto Rico con más de 1.1 millones de promesas, reconocidas por Official World Record. Ahora vamos por mil millones de actos de bondad.",
    ),
    pledge: c("Register your pledge", "Registra tu promesa"),
    partners: c("Together on 21 December", "De la mano el 21 de diciembre"),
    logoAlt: c("{name} logo", "Logo de {name}"),
    sources: c("Sources", "Fuentes"),
    srcUn: c("UN News: United Nations World Meditation Day (resolution 79/137, adopted by consensus on 6 December 2024)", "UN News: Día Mundial de la Meditación de las Naciones Unidas (resolución 79/137, adoptada por consenso el 6 de diciembre de 2024)"),
    srcGuinness: c("Guinness World Records: most viewers of a guided meditation live stream on YouTube", "Guinness World Records: mayor cantidad de espectadores de una meditación guiada en vivo por YouTube"),
    srcAni: c(
      "ANI: Heartfulness's United Nations World Meditation Day 2025 announcement (the headline quoted above)",
      "ANI: el anuncio de Heartfulness del Día Mundial de la Meditación de las Naciones Unidas 2025 (el titular citado arriba)",
    ),
    srcEstimate: c("Report of Heartfulness's estimate of 20 million people in 175 countries", "Nota sobre el estimado de Heartfulness de 20 millones de personas en 175 países"),
    srcRelease: c(
      "Heartfulness press release, 28 November 2026: the broadcast from Kanha Shanti Vanam, and Daaji's words",
      "Comunicado de prensa de Heartfulness, 28 de noviembre de 2026: la transmisión desde Kanha Shanti Vanam y las palabras de Daaji",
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
