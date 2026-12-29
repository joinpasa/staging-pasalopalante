import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * New copy for the story pages of the Dec 2026 redesign (/about, /media, /live, /map, /wall, /ideas, /contact). English
 * and Spanish per string, read with `useStoryCopy()`; other languages fall back to English until these move into the
 * locale files when the redesign ships. Existing translation keys on these pages keep working for every language.
 *
 * Wording rules (team): "more than 1.1 million pledges, recognised by Official World Record"; never "acts" for the 2025
 * record, never Guinness, never "broke the record"; Latin Grammy for Sie7e; countries are "invited"; no exclamation
 * marks, no all caps; the movement is about the collective, so team members are not named here.
 */
type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

export const storyCopy = {
  common: {
    pledge: c("Make your pledge", "Haz tu promesa"),
    join: c("Join the movement", "Únete al movimiento"),
    fourWays: c("See the four ways to take part", "Mira las cuatro formas de participar"),
    pledgedLabel: c("acts of kindness pledged so far", "actos de bondad prometidos hasta ahora"),
    pledgedSource: c("Live from our pledge count", "En vivo, de nuestro conteo de promesas"),
    goal: c("Join us in sparking 1 billion acts of kindness", "Únete para inspirar mil millones de actos de bondad"),
    followShare: c("Follow and share", "Sigue y comparte"),
    hashtag: c("#PassKindnessForward", "#PassKindnessForward"),
  },

  about: {
    seoTitle: c("Our story: from Puerto Rico to the world | Kindness Forward", "Nuestra historia: de Puerto Rico al mundo | Kindness Forward"),
    seoDesc: c(
      "Pásalo Pa'lante began in Puerto Rico with Te Amo PR, a U.S. 501(c)(3). After more than 1.1 million pledges, recognised by Official World Record, the whole world is invited to spark 1 billion acts of kindness.",
      "Pásalo Pa'lante nació en Puerto Rico con Te Amo PR, una 501(c)(3) de EE. UU. Tras más de 1.1 millones de promesas, reconocidas por Official World Record, el mundo entero está invitado a inspirar mil millones de actos de bondad.",
    ),
    kicker: c("Our story", "Nuestra historia"),
    h1a: c("Born in", "Nació en"),
    h1b: c("Puerto Rico,", "Puerto Rico,"),
    h1c: c("passed forward", "y pasó pa'lante"),
    h1d: c("to the world", "al mundo"),
    lede: c(
      "In November 2025 Puerto Rico made more than 1.1 million pledges of kindness in five days, recognised by Official World Record. Now, as Kindness Forward, we are inviting everyone to join us.",
      "En noviembre de 2025 Puerto Rico hizo más de 1.1 millones de promesas de bondad en cinco días, reconocidas por Official World Record. Ahora, como Kindness Forward, invitamos a todos a unirse.",
    ),
    readStory: c("Read the story", "Lee la historia"),
    heroCaption: c("Puerto Rico, from above", "Puerto Rico, desde el aire"),
    heroFrontCaption: c("La Perla, San Juan", "La Perla, San Juan"),
    chaptersLabel: c("The story in four chapters", "La historia en cuatro capítulos"),
    chapters: [
      {
        short: c("Roots", "Raíces"),
        when: c("From 2022", "Desde 2022"),
        h1: c("It began with", "Empezó con"),
        h2: c("neighbours helping neighbours", "vecinos ayudando a vecinos"),
        body: c(
          "Te Amo PR was born in Puerto Rico after Hurricane Fiona, doing hands-on relief work in towns across the island. Kindness was practical from the very first day: repairing roofs, supporting local farmers and checking in on the people next door.",
          "Te Amo PR nació en Puerto Rico después del huracán Fiona, con trabajo de ayuda directa en pueblos de toda la isla. La bondad fue práctica desde el primer día: reparar techos, apoyar a agricultores locales y ver cómo estaba la gente de al lado.",
        ),
        cap: c("Acts of kindness shared from across Puerto Rico", "Actos de bondad compartidos desde todo Puerto Rico"),
      },
      {
        short: c("The anthem", "El himno"),
        when: c("October 2025", "Octubre de 2025"),
        h1: c("Then the island", "Luego la isla"),
        h2: c("found its song", "encontró su canción"),
        body: c(
          "The movement got its anthem, Pásalo Pa'lante, written by Latin Grammy winner Sie7e and sung with Choco Orta. Its video followed ordinary people doing small, generous things in the streets of Puerto Rico, and it played on radio, on billboards and in cinemas across the island.",
          "El movimiento tuvo su himno, Pásalo Pa'lante, escrito por el ganador del Latin Grammy Sie7e y cantado con Choco Orta. Su video siguió a gente común haciendo gestos pequeños y generosos en las calles de Puerto Rico, y sonó en la radio, en vallas y en cines de toda la isla.",
        ),
        cap: c("From the Pásalo Pa'lante video, Puerto Rico", "Del video de Pásalo Pa'lante, Puerto Rico"),
      },
      {
        short: c("Five days", "Cinco días"),
        when: c("7 to 11 November 2025", "Del 7 al 11 de noviembre de 2025"),
        h1: c("Five days,", "Cinco días,"),
        h2: c("more than 1.1 million pledges", "más de 1.1 millones de promesas"),
        body: c(
          "In all 78 municipalities, mayors, teachers, meteorologists, chefs, reporters, students and neighbours made more than 1.1 million pledges of kindness in five days, recognised by Official World Record. Kindness cards passed from hand to hand, and every one of them asked the same thing: pass it on.",
          "En los 78 municipios, alcaldes, maestros, meteorólogas, chefs, periodistas, estudiantes y vecinos hicieron más de 1.1 millones de promesas de bondad en cinco días, reconocidas por Official World Record. Las tarjetas de bondad pasaron de mano en mano, y todas pedían lo mismo: pásalo pa'lante.",
        ),
        quote: [c("Únete.", "Únete."), c("Haz algo bueno.", "Haz algo bueno."), c("Pásalo pa'lante.", "Pásalo pa'lante.")],
        quoteNote: c("Join. Do something good. Pass it forward. The 2025 call to action.", "El llamado de la campaña de 2025."),
        cap: c("Shared on social media during the five days", "Compartido en redes durante los cinco días"),
      },
      {
        short: c("The world", "El mundo"),
        when: c("Global Kindness Season 2026", "Global Kindness Season 2026"),
        h1: c("Now the whole", "Ahora el mundo"),
        h2: c("world is invited", "entero está invitado"),
        body: c(
          "In 2026 the movement became Kindness Forward, with Global Kindness Season running from 1 November to 31 January and the goal of sparking 1 billion acts of kindness. On 11.11 people paused together at 11:11 in every time zone, and Global Kindness Ambassadors joined a 24-hour live broadcast from their own cities.",
          "En 2026 el movimiento se convirtió en Kindness Forward, con Global Kindness Season del 1 de noviembre al 31 de enero y la meta de inspirar mil millones de actos de bondad. El 11.11 la gente hizo una pausa a las 11:11 en cada zona horaria, y Global Kindness Ambassadors se unieron desde sus ciudades a una transmisión en vivo de 24 horas.",
        ),
        cap: c("Global Kindness Ambassadors on the 11.11 broadcast", "Global Kindness Ambassadors en la transmisión del 11.11"),
      },
    ],
    peopleH1: c("Never about one person,", "Nunca se trató de una persona,"),
    peopleH2: c("always about", "siempre se trató"),
    peopleH2b: c("all of us", "de todos"),
    peopleBody: c(
      "Pásalo Pa'lante is mayors and meteorologists, chefs and students, reporters and neighbours, each one passing a single act forward. Drag through a few of the people who carried it in 2025.",
      "Pásalo Pa'lante son alcaldes y meteorólogas, chefs y estudiantes, periodistas y vecinos, cada uno pasando un acto pa'lante. Desliza para conocer a algunas de las personas que lo llevaron en 2025.",
    ),
    prev: c("Previous person", "Persona anterior"),
    next: c("Next person", "Persona siguiente"),
    drag: c("Drag or use the arrows", "Desliza o usa las flechas"),
    people: [
      { img: "adamonzon", name: c("Ada Monzón", "Ada Monzón"), line: c("Meteorologist, with a kindness card", "Meteoróloga, con una tarjeta de bondad") },
      { img: "alcalde", name: c("Bernardo Márquez", "Bernardo Márquez"), line: c("Mayor of Toa Baja", "Alcalde de Toa Baja") },
      { img: "gary", name: c("Gary Rodríguez", "Gary Rodríguez"), line: c("El Chef Sin Papeles, with his kindness card", "El Chef Sin Papeles, con su tarjeta de bondad") },
      { img: "mascot", name: c("A helping hand", "Una mano amiga"), line: c("A university mascot helps someone cross the street", "La mascota de una universidad ayuda a cruzar la calle") },
      { img: "noticentro", name: c("NotiCentro", "NotiCentro"), line: c("On air with the education partnership", "Al aire con la alianza educativa") },
      { img: "reporter", name: c("In the studio", "En el estudio"), line: c("A reporter shows the Pásalo Pa'lante card", "Una periodista muestra la tarjeta de Pásalo Pa'lante") },
      { img: "muevetuchi", name: c("MuéveTuChi", "MuéveTuChi"), line: c("Supporting the movement in the park", "Apoyando el movimiento en el parque") },
      { img: "balkmania", name: c("Balkmania Cares", "Balkmania Cares"), line: c("Inviting followers to join", "Invitando a sus seguidores a unirse") },
      { img: "mayor", name: c("A mayor's office", "La oficina de un alcalde"), line: c("Holding a kindness card", "Con una tarjeta de bondad") },
      { img: "uprm", name: c("UPR Mayagüez", "UPR Mayagüez"), line: c("A university office joins in", "Una oficina universitaria se une") },
      { img: "group", name: c("Volunteers", "Voluntarios"), line: c("Together for the common good", "Juntos por el bienestar colectivo") },
      { img: "presenter", name: c("On television", "En televisión"), line: c("A presenter invites viewers to join", "Una presentadora invita al público a unirse") },
    ],
    finaleH1: c("The next chapter", "El próximo capítulo"),
    finaleH2: c("is yours", "es tuyo"),
    finaleBody: c(
      "Global Kindness Season runs until 31 January. Pledge your acts of kindness, share them with #PassKindnessForward, and invite three people to pass them on.",
      "Global Kindness Season sigue hasta el 31 de enero. Promete tus actos de bondad, compártelos con #PassKindnessForward e invita a tres personas a pasarlos pa'lante.",
    ),
    stepsTitle: c("Four ways to start today", "Cuatro formas de empezar hoy"),
    steps: [
      { t: c("Join the movement", "Únete al movimiento"), b: c("Read how it works and sign up in a minute.", "Lee cómo funciona y únete en un minuto.") },
      { t: c("Follow and share", "Sigue y comparte"), b: c("Get your daily dose of kindness, and send it to someone who needs a little hope.", "Recibe tu dosis diaria de bondad y envíasela a alguien que necesite un poco de esperanza.") },
      { t: c("Register your pledge", "Registra tu promesa"), b: c("Choose one, two or three kind acts a day. A kind word counts, and so does listening.", "Elige uno, dos o tres actos de bondad al día. Una palabra amable cuenta, y escuchar también.") },
      { t: c("Amplify it", "Amplifícalo"), b: c("Bring your school, company, city or community through the four ways to take part.", "Trae a tu escuela, empresa, ciudad o comunidad con las cuatro formas de participar.") },
    ],
    moreLinks: c("More ways in", "Más formas de participar"),
    whoTitle1: c("The organisation", "La organización"),
    whoTitle2: c("behind the movement", "detrás del movimiento"),
    // 9 Dec 2026, "everything about us" pass: how teamopr.org and this site relate (old site's own copy, prerender.ts)
    whoRelation: c(
      "Te Amo PR is the legal nonprofit behind Pásalo Pa'lante and Kindness Forward. teamopr.org is the organisation's own website, and this site is home to the movement. Donations, partnerships and nonprofit verification all go through Te Amo PR.",
      "Te Amo PR es la organización sin fines de lucro legal detrás de Pásalo Pa'lante y Kindness Forward. teamopr.org es el sitio web de la organización, y este sitio es la casa del movimiento. Los donativos, las alianzas y la verificación como organización sin fines de lucro pasan por Te Amo PR.",
    ),
    anthemLink: c("Watch the anthem on YouTube", "Mira el himno en YouTube"),

    // Why we exist: the mission in Chin Yao's words (voice note, 8 Dec 2026), the founding question from Heartfulness's
    // release of 28 Nov 2026, the values and the names from the old site and the Brand Architecture. No pronouns.
    missionLabel: c("Why we exist", "Por qué existimos"),
    missionH1: c("Our mission is to spread", "Nuestra misión es sembrar"),
    missionH2: c("love, compassion and kindness", "amor, compasión y bondad"),
    missionBody: c(
      "We want to bring the world together through kindness, whatever our politics or religion. We live in the most digitally connected age in history, yet we have never been more humanly disconnected. One sincere act, passed from person to person, is where reconnecting begins.",
      "Queremos unir al mundo a través de la bondad, sin importar nuestra política ni nuestra religión. Vivimos en la era más conectada digitalmente de la historia y, aun así, nunca habíamos estado tan desconectados como seres humanos. Un acto sincero, pasado de persona a persona, es donde empieza la reconexión.",
    ),
    missionSource: c("Our mission, as set out by Chin Yao, who founded Pásalo Pa'lante", "Nuestra misión, tal como la planteó Chin Yao, quien fundó Pásalo Pa'lante"),
    beganTitle: c("How it began", "Cómo empezó"),
    beganBody: c(
      "After Hurricane Fiona, Chin Yao watched neighbours in Puerto Rico rally around one another and asked a simple question: must we wait for a disaster to treat each other with compassion? Pásalo Pa'lante, which means pass it forward, was the answer.",
      "Después del huracán Fiona, Chin Yao vio a los vecinos de Puerto Rico apoyarse unos a otros y se hizo una pregunta sencilla: ¿tenemos que esperar un desastre para tratarnos con compasión? Pásalo Pa'lante fue la respuesta.",
    ),
    valuesTitle: c("What we hold to", "Lo que nos guía"),
    values: [
      c("Kindness", "Bondad"),
      c("Gratitude", "Gratitud"),
      c("Unity", "Unidad"),
      c("Service", "Servicio"),
      c("Dignity", "Dignidad"),
      c("Inclusion", "Inclusión"),
      c("Trust", "Confianza"),
      c("Community", "Comunidad"),
    ],
    namesTitle1: c("One movement,", "Un movimiento,"),
    namesTitle2: c("five names", "cinco nombres"),
    names: [
      { n: c("Kindness Forward", "Kindness Forward"), d: c("Our global brand and the movement as a whole.", "Nuestra marca global y el movimiento en su conjunto.") },
      { n: c("Pass Kindness Forward", "Pass Kindness Forward"), d: c("What we ask of everyone: do something kind, then pass it on.", "Lo que le pedimos a todos: haz algo bueno y pásalo pa'lante.") },
      { n: c("Global Kindness Season", "Global Kindness Season"), d: c("Our yearly season of action, from 1 November to 31 January.", "Nuestra temporada anual de acción, del 1 de noviembre al 31 de enero.") },
      { n: c("Pásalo Pa'lante", "Pásalo Pa'lante"), d: c("Our name in Puerto Rico, where it all began.", "Nuestro nombre en Puerto Rico, donde todo empezó.") },
      { n: c("Te Amo PR", "Te Amo PR"), d: c("The nonprofit behind it all, a U.S. 501(c)(3) based in San Juan.", "La organización sin fines de lucro detrás de todo, una 501(c)(3) de EE. UU. con sede en San Juan.") },
    ],

    // This season: goal, dates, the three global moments (Global Kindness Deck v3) and the strategic partners
    seasonLabel: c("Global Kindness Season 2026 to 2027", "Global Kindness Season 2026 a 2027"),
    seasonH1: c("This season, together,", "Esta temporada, juntos,"),
    seasonH2: c("1 billion acts of kindness", "mil millones de actos de bondad"),
    seasonBody: c(
      "From 1 November 2026 to 31 January 2027, the whole world is invited to join us in sparking 1 billion acts of kindness. Three moments bring everyone together along the way.",
      "Del 1 de noviembre de 2026 al 31 de enero de 2027, el mundo entero está invitado a unirse para inspirar mil millones de actos de bondad. En el camino, tres momentos nos reúnen a todos.",
    ),
    moments: [
      {
        date: c("11 Nov", "11 nov"),
        t: c("The first global wave", "La primera ola global"),
        d: c("The world paused at 11:11 in every time zone, during a 24-hour live broadcast.", "El mundo hizo una pausa a las 11:11 en cada zona horaria, durante una transmisión en vivo de 24 horas."),
        cta: c("See the 11.11 page", "Ver la página del 11.11"),
      },
      {
        date: c("21 Dec", "21 dic"),
        t: c("United Nations World Meditation Day", "Día Mundial de la Meditación de las Naciones Unidas"),
        d: c("A shared pause for love and kindness, with our partner Heartfulness.", "Una pausa compartida por el amor y la bondad, con nuestro aliado Heartfulness."),
        cta: c("Watch the replay", "Mira la repetición"),
      },
      {
        date: c("27 Jan", "27 ene"),
        t: c("Youth and education", "Juventud y educación"),
        d: c("A moment for schools, students and young people everywhere.", "Un momento para escuelas, estudiantes y jóvenes de todas partes."),
        cta: c("Bring it to your school", "Llévalo a tu escuela"),
      },
    ],
    partnersTitle: c("Who's with us", "Quién está con nosotros"),
    partnersBody: c(
      "Our global strategic partners, together with schools, nonprofits, companies, media and towns, and many more.",
      "Nuestros aliados estratégicos globales, junto con escuelas, organizaciones sin fines de lucro, empresas, medios y pueblos, y muchos más.",
    ),
    partnersCta: c("Meet all our partners", "Conoce a todos nuestros aliados"),
  },

  live: {
    endedLede: c(
      "On 11.11 the world was invited to pause together at 11:11 in every time zone, during a 24-hour live broadcast of kindness. The recording is on YouTube, and Global Kindness Season runs until 31 January.",
      "El 11.11 se invitó al mundo a hacer una pausa juntos a las 11:11 en cada zona horaria, durante una transmisión en vivo de bondad de 24 horas. La grabación está en YouTube y Global Kindness Season sigue hasta el 31 de enero.",
    ),
    visualCap: c("Global Kindness Ambassadors on the 11.11 broadcast", "Global Kindness Ambassadors en la transmisión del 11.11"),
    hallCap: c("Live from Yoga Vidya, Germany", "En vivo desde Yoga Vidya, Alemania"),
    bandTitle1: c("The season keeps going.", "La temporada sigue."),
    bandTitle2: c("Every pledge counts.", "Cada promesa cuenta."),
  },
  media: {
    seoDesc: c(
      "Press coverage of Pásalo Pa'lante and Kindness Forward: more than 1.1 million pledges in five days, recognised by Official World Record. Fact sheet, logos and press contacts.",
      "Cobertura de prensa de Pásalo Pa'lante y Kindness Forward: más de 1.1 millones de promesas en cinco días, reconocidas por Official World Record. Hoja de datos, logos y contactos de prensa.",
    ),
    kicker: c("Press room", "Sala de prensa"),
    h1a: c("Puerto Rico made history.", "Puerto Rico hizo historia."),
    h1b: c("The press", "La prensa"),
    h1c: c("took notice.", "lo notó."),
    lede: c(
      "More than 1.1 million pledges of kindness in five days, recognised by Official World Record, and newsrooms across Puerto Rico told the story. Below you will find every story, the facts, our logos and a direct line to the team.",
      "Más de 1.1 millones de promesas de bondad en cinco días, reconocidas por Official World Record, y las redacciones de todo Puerto Rico contaron la historia. Aquí están la cobertura, los datos, nuestros logos y contacto directo con el equipo.",
    ),
    recordLabel: c("pledges of kindness in five days, recognised by Official World Record", "promesas de bondad en cinco días, reconocidas por Official World Record"),
    jump: c("Jump to", "Ir a"),
    jumpCoverage: c("Coverage", "Cobertura"),
    numbersTitle1: c("Five days in Puerto Rico,", "Cinco días en Puerto Rico,"),
    numbersTitle2: c("told across the island", "contados por toda la isla"),
    clippingsLabel: c("A few of the stories", "Algunas de las historias"),
    factUpdated: c("Checked {date}", "Revisado el {date}"),
    liveNote: c("live", "en vivo"),
    seenOn: c("Seen and heard on", "Visto y escuchado en"),
    factTitle: c("Fact sheet", "Hoja de datos"),
    factAsOf: c("As of {date}", "Al {date}"),
    facts: [
      { k: c("Who", "Quién"), v: c("Te Amo PR, a U.S. IRS-recognised 501(c)(3) public charity based in San Juan, Puerto Rico. EIN 66-0975633.", "Te Amo PR, una organización benéfica pública 501(c)(3) reconocida por el IRS de EE. UU., con sede en San Juan, Puerto Rico. EIN 66-0975633.") },
      // 9 Dec 2026, everything-about-us pass: mission, origin, the strategic partner and the three accounts
      { k: c("Mission", "Misión"), v: c("To spread love, compassion and kindness and bring the world together, whatever our politics or religion.", "Sembrar amor, compasión y bondad, y unir al mundo sin importar nuestra política ni nuestra religión.") },
      { k: c("Names", "Nombres"), v: c("Kindness Forward is the brand, Pass Kindness Forward the call to action, Global Kindness Season the annual activation and Pásalo Pa'lante the Puerto Rico identity.", "Kindness Forward es la marca, Pass Kindness Forward el llamado, Global Kindness Season la activación anual y Pásalo Pa'lante la identidad de Puerto Rico.") },
      { k: c("Origin", "Origen"), v: c("Founded by Chin Yao in Puerto Rico after Hurricane Fiona, as Pásalo Pa'lante.", "Fundado por Chin Yao en Puerto Rico después del huracán Fiona, como Pásalo Pa'lante.") },
      { k: c("The record", "El récord"), v: c("1,135,096 pledges for acts of kindness from 7 to 11 November 2025, recognised by Official World Record in the category Most Pledges for Acts of Kindness in a 5-Day Period.", "1,135,096 promesas de actos de bondad del 7 al 11 de noviembre de 2025, reconocidas por Official World Record en la categoría Most Pledges for Acts of Kindness in a 5-Day Period.") },
      { k: c("The anthem", "El himno"), v: c("Pásalo Pa'lante, written by Latin Grammy winner Sie7e, with Choco Orta.", "Pásalo Pa'lante, escrito por el ganador del Latin Grammy Sie7e, con Choco Orta.") },
      { k: c("This season", "Esta temporada"), v: c("Global Kindness Season, 1 November 2026 to 31 January 2027, with the goal of sparking 1 billion acts of kindness.", "Global Kindness Season, del 1 de noviembre de 2026 al 31 de enero de 2027, con la meta de inspirar mil millones de actos de bondad.") },
      { k: c("Global Strategic Partner", "Aliado Estratégico Global"), v: c("Heartfulness, which leads the live meditation on United Nations World Meditation Day, 21 December.", "Heartfulness, que guía la meditación en vivo del Día Mundial de la Meditación de las Naciones Unidas, el 21 de diciembre.") },
      { k: c("Instagram", "Instagram"), v: c("@passkindnessforward, @joinpasa and @te.amo_pr", "@passkindnessforward, @joinpasa y @te.amo_pr") },
      { k: c("Hashtag", "Hashtag"), v: c("#PassKindnessForward", "#PassKindnessForward") },
    ],
    liveFact: c("Acts of kindness pledged this season", "Actos de bondad prometidos esta temporada"),
    kitTitle: c("Logos and kit", "Logos y kit"),
    kitBody: c("Official files only, please use them as they are, without redrawing or recolouring.", "Solo archivos oficiales. Úsalos tal como están, sin redibujar ni cambiar colores."),
    kitItems: [
      { label: c("Kindness Forward logo", "Logo de Kindness Forward"), meta: c("PNG, colour", "PNG, color"), href: "/logo-PKF-horizontal-color@2x.png", img: "/logo-PKF-horizontal-color@2x.png" },
      { label: c("Pásalo Pa'lante logo", "Logo de Pásalo Pa'lante"), meta: c("PNG, colour", "PNG, color"), href: "/logo-PPL.png", img: "/logo-PPL.png" },
      { label: c("Kindness Forward heart", "Corazón de Kindness Forward"), meta: c("PNG, icon", "PNG, ícono"), href: "/logo-PKF-icon@2x.png", img: "/logo-PKF-icon@2x.png" },
    ],
    filmLabel: c("The 36-second film", "El video de 36 segundos"),
    filmMeta: c("MP4, English", "MP4, inglés"),
    download: c("Download", "Descargar"),
    contactTitle: c("Talk to the team", "Habla con el equipo"),
    contactBody: c("For interviews, footage, photos or anything else, write or call and the Te Amo PR team will reply personally.", "Para entrevistas, video, fotos o cualquier otra cosa, escribe o llama y el equipo de Te Amo PR responderá personalmente."),
    emailLabel: c("Email", "Correo"),
    phoneLabel: c("Phone", "Teléfono"),
    coverageTitle1: c("The coverage,", "La cobertura,"),
    coverageTitle2: c("story by story", "historia por historia"),
    closeH1: c("Puerto Rico showed it can be done.", "Puerto Rico demostró que se puede."),
    closeH2: c("Now it's the world's turn.", "Ahora le toca al mundo."),
    closeBody: c(
      "Join Global Kindness Season and help write the next story, or come and cover it yourself.",
      "Únete a Global Kindness Season y ayuda a escribir la próxima historia, o ven a contarla tú.",
    ),
    sampleNote: c(
      "This is a sample of our 2025 coverage, not a complete record. Other clips, reposts and international pickup are not included.",
      "Esta es una muestra de nuestra cobertura de 2025, no un registro completo. No se incluyen otros clips, publicaciones compartidas ni medios internacionales.",
    ),
    // 9 Dec 2026: coverage grouped by event again, with chapter openers and dates (as on the old site)
    // 30 Dec 2026 (Argie): rows that slide, interviews played here, and the season's stories by country
    slideBack: c("Back", "Atrás"),
    slideOn: c("More", "Más"),
    playIt: c("Play", "Reproducir"),
    interviewsTitle: c("Interviews by country", "Entrevistas por país"),
    byCountry: c("By country", "Por país"),
    allCountries: c("All countries", "Todos los países"),
    otherCountries: c("Other outlets", "Otros medios"),
    seeAllFrom: c("See all {n} from {country}", "Ver las {n} de {country}"),
    eventsTitle: c("Coverage by event", "Cobertura por evento"),
    allEvents: c("All the coverage", "Toda la cobertura"),
    seasonTag: c("This season", "Esta temporada"),
    outletsMore: c("and {n} more", "y {n} más"),
    nextEvent: c("Next: {label}", "Siguiente: {label}"),
    backToAll: c("Back to all the coverage", "Volver a toda la cobertura"),
    readIt: c("Read it", "Léelo"),
    watchIt: c("Watch it", "Míralo"),
    listenIt: c("Listen to it", "Escúchalo"),
    seeIt: c("See it", "Velo"),
    // a social post: said once per card, e.g. "Reel on Facebook"
    onPlatform: c("On {platform}", "En {platform}"),
    postOn: c("Post on {platform}", "Publicación en {platform}"),
    reelOn: c("Reel on {platform}", "Reel en {platform}"),
    videoOn: c("Video on {platform}", "Video en {platform}"),
    // a post the sheet gives no name, headline or event for
    aboutPost: c("A post about Pásalo Pa'lante", "Una publicación sobre Pásalo Pa'lante"),
    aboutReel: c("A reel about Pásalo Pa'lante", "Un reel sobre Pásalo Pa'lante"),
    aboutVideo: c("A video about Pásalo Pa'lante", "Un video sobre Pásalo Pa'lante"),
  },

  map: {
    seoTitle: c("Live kindness map | Kindness Forward", "Mapa de bondad en vivo | Kindness Forward"),
    label: c("Live kindness map", "Mapa de bondad en vivo"),
    h1a: c("Kindness near you,", "Bondad cerca de ti,"),
    h1b: c("and around", "y alrededor"),
    h1c: c("the world.", "del mundo."),
    lede: c(
      "Every country in gold is a place where someone has pledged or shared an act of kindness with us. Turn the globe, then find your own corner of the map.",
      "Cada país en dorado es un lugar donde alguien ha hecho una promesa o ha compartido un acto de bondad con nosotros. Gira el globo y luego busca tu rincón en el mapa.",
    ),
    find: c("Find your country", "Busca tu país"),
    globeLabel: c("Countries where people have pledged", "Países donde la gente ha hecho promesas"),
    countriesLabel: c("countries and territories have joined in", "países y territorios se han sumado"),
    listTitle: c("Where the wave has reached", "Hasta dónde ha llegado la ola"),
    origin: c("where it started", "donde empezó"),
    showAll: c("Show {n} more", "Ver {n} más"),
    globeNote: c(
      "Gold marks a country where someone pledged or shared an act on our site or app. Puerto Rico, in magenta, is where it began. Drag the globe to turn it.",
      "El dorado marca un país donde alguien hizo una promesa o compartió un acto en nuestro sitio o app. Puerto Rico, en magenta, es donde empezó. Arrastra el globo para girarlo.",
    ),
    exploreTitle1: c("Find kindness", "Encuentra bondad"),
    exploreTitle2: c("near you", "cerca de ti"),
    exploreBody: c(
      "Search for a country, or use your location to see a 100-mile circle around you.",
      "Busca un país o usa tu ubicación para ver un círculo de 160 km a tu alrededor.",
    ),
    dotsNote: c(
      "Each dot sits at the centre of its country, never at anyone's address.",
      "Cada punto está en el centro de su país, nunca en la dirección de nadie.",
    ),
    pledges: c("pledges", "promesas"),
    sharedActs: c("acts shared", "actos compartidos"),
    noActivity: c("No pledges here yet", "Aún no hay promesas aquí"),
    missingTitle1: c("Is your country", "¿Falta"),
    missingTitle2: c("missing?", "tu país?"),
    missingBody: c(
      "Make a pledge and it lights up on the map, then share it with someone who would join you.",
      "Haz tu promesa y se encenderá en el mapa, y luego compártela con alguien que se sumaría contigo.",
    ),
    close: c("Close", "Cerrar"),
  },

  wall: {
    seoTitle: c("Wall of Kindness: real stories of kindness | Kindness Forward", "Muro de la Bondad: historias reales de bondad | Kindness Forward"),
    label: c("Wall of Kindness", "Muro de la Bondad"),
    h1a: c("Kindness given,", "Bondad dada,"),
    // a no-break space keeps "received and" together, so no word is left alone on a phone
    h1b: c("received\u00a0and", "recibida\u00a0y"),
    h1c: c("seen.", "vista."),
    lede: c(
      "Real acts of kindness, shared by people around the world. Read a few, send a heart, then add your own.",
      "Actos de bondad reales, compartidos por personas de todo el mundo. Lee algunos, envía un corazón y luego comparte el tuyo.",
    ),
    share: c("Share an act of kindness", "Comparte un acto de bondad"),
    read: c("Read the stories", "Lee las historias"),
    photoCap: c("Pásalo Pa'lante, Puerto Rico", "Pásalo Pa'lante, Puerto Rico"),
    nextTitle: c("Your act could be next", "Tu acto puede ser el próximo"),
    nextBody: c("Given, received or seen: it all counts.", "Dado, recibido o visto: todo cuenta."),
    nextCta: c("Add yours", "Comparte el tuyo"),
  },

  ideas: {
    seoTitle: c("Kindness ideas: simple ways to be kind today | Kindness Forward", "Ideas de bondad: formas sencillas de ser amable hoy | Kindness Forward"),
    label: c("Kindness ideas", "Ideas de bondad"),
    h1a: c("Small ideas for", "Pequeñas ideas para"),
    h1b: c("a kinder", "un día más"),
    h1c: c("today.", "amable."),
    lede: c(
      "Give with your words, your time, your hands or your business, alone or as a group. When you have done one, share it on the Wall so it can travel further.",
      "Da con tus palabras, tu tiempo, tus manos o tu negocio, solo o en grupo. Cuando hayas hecho una, compártela en el Muro para que llegue más lejos.",
    ),
    browse: c("See the ideas", "Mira las ideas"),
    ideaTag: c("An idea for today", "Una idea para hoy"),
    photoCap: c("Pásalo Pa'lante, Puerto Rico", "Pásalo Pa'lante, Puerto Rico"),
    pickTitle1: c("I want to give", "Quiero dar"),
    pickTitle2: c("with my", "con mis"),
    shareHint: c(
      "Done one already? Tap share and it goes to the Wall of Kindness.",
      "¿Ya hiciste una? Toca compartir y llegará al Muro de la Bondad.",
    ),
  },

  contact: {
    h1a: c("We would love", "Nos encantaría"),
    h1b: c("to hear", "saber"),
    h1c: c("from you.", "de ti."),
    emailCta: c("Write to us", "Escríbenos"),
    phoneCta: c("Call the team", "Llama al equipo"),
    websiteCta: c("Te Amo PR, the nonprofit behind the movement", "Te Amo PR, la organización sin fines de lucro detrás del movimiento"),
    photoCap: c("Pásalo Pa'lante, Puerto Rico", "Pásalo Pa'lante, Puerto Rico"),
    pressTitle: c("Writing about us?", "¿Escribes sobre nosotros?"),
    pressBody: c("The press room has the fact sheet, logos and press contacts.", "La sala de prensa tiene la hoja de datos, los logos y los contactos de prensa."),
    pressCta: c("Go to the press room", "Ir a la sala de prensa"),
    // 9 Dec 2026: the mailing address and the subject lines from the old site's contact copy (prerender.ts)
    topicsTitle1: c("Tell us", "Cuéntanos"),
    topicsTitle2: c("what it's about", "de qué se trata"),
    topicsBody: c(
      "Choose the topic closest to yours. The email ones open with the right subject line, so your message reaches the right person sooner.",
      "Escoge el tema más parecido al tuyo. Los de correo se abren con el asunto correcto, para que tu mensaje llegue antes a la persona indicada.",
    ),
    topics: [
      { t: c("Partnerships", "Alianzas"), d: c("Organisations that want to join or co-host: the partner form goes straight to our partnerships team.", "Organizaciones que quieren unirse o co-organizar: el formulario de aliados llega directo a nuestro equipo de alianzas.") },
      { t: c("Ambassadors", "Embajadores"), d: c("Already an ambassador? Send the team a request, an idea or a question.", "¿Ya eres embajador? Envía al equipo una solicitud, una idea o una pregunta.") },
      { t: c("Schools", "Escuelas"), d: c("Teachers, schools and universities that want to take part.", "Maestros, escuelas y universidades que quieren participar.") },
      { t: c("Press and interviews", "Prensa y entrevistas"), d: c("Interviews, footage, photos and facts for a story.", "Entrevistas, video, fotos y datos para una historia.") },
      { t: c("Privacy", "Privacidad"), d: c("To see, correct or delete the information we hold about you.", "Para ver, corregir o borrar la información que tenemos sobre ti.") },
    ],
    addressTitle: c("By post", "Por correo postal"),
    addressNote: c("Checks for donations are payable to Te Amo PR.", "Los cheques para donativos van a nombre de Te Amo PR."),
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

export type StoryCopy = Resolved<typeof storyCopy>;

/** The story pages' copy in the visitor's language (Spanish or English; others fall back to English). */
export function useStoryCopy(): StoryCopy {
  const { lang } = useLanguage();
  return useMemo(() => resolve(storyCopy, lang === "es"), [lang]);
}
