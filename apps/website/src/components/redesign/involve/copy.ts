import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * New copy for the Get Involved, audience, Partners, Programs and Donate pages (Dec 2026 redesign, local only).
 * English and Spanish per string; every other language falls back to English until these move into the locale files.
 * Existing translation keys (t.getInvolvedPage, t.getInvolvedForms, t.twoPaths, t.partnersPage, t.donate) stay in use
 * for the long texts, so those keep working in every language.
 *
 * Wording rules (team): "more than 1.1 million pledges, recognised by Official World Record"; never "acts" for the
 * 2025 record; countries are "invited"; no exclamation marks, no all caps; Kindness Forward is the brand, Pass Kindness
 * Forward the call to action, Global Kindness Season the activation, Pásalo Pa'lante the Puerto Rico identity.
 */
type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

export const involveCopy = {
  common: {
    back: c("All the ways to take part", "Todas las formas de participar"),
    formCta: c("Fill in the form", "Llena el formulario"),
    formEyebrow: c("Takes a few minutes", "Toma unos minutos"),
    whatYouGet: c("What you get", "Lo que recibes"),
    questions: c("Questions first? Write to us at", "¿Tienes preguntas? Escríbenos a"),
    otherDoors1: c("Not quite you?", "¿No es tu caso?"),
    otherDoors2: c("Try another door", "Prueba otra puerta"),
    alreadyWithUs: c("Already passing it forward", "Ya lo están pasando pa'lante"),
    seeAllPartners: c("See every partner", "Ver todos los aliados"),
    pledgedLabel: c("acts of kindness pledged so far", "actos de bondad prometidos hasta ahora"),
    goal: c("Join us in sparking 1 billion acts of kindness", "Únete para sembrar mil millones de actos de bondad"),
    howItWorks: c("How it works", "Cómo funciona"),
    playing: c("Real people, real acts, filmed in Puerto Rico", "Gente real, actos reales, filmados en Puerto Rico"),
  },

  hub: {
    eyebrow: c("Get involved", "Participa"),
    // headline with real photos set between the words: [line1a] chip [line1b] / [line2a] chip [line2b] chip
    line1a: c("Four ways", "Cuatro formas"),
    line1b: c("to pass", "de pasar"),
    line2a: c("kindness", "la bondad"),
    line2b: c("forward", "pa'lante"),
    chipAlt: [
      c("A volunteer hands water to a driver", "Una voluntaria le da agua a un conductor"),
      c("A tip for a street musician in Puerto Rico", "Una propina para un músico en la calle en Puerto Rico"),
      c("A young carer laughing with an older woman", "Una joven cuidadora riendo con una señora mayor"),
    ],
    jumpLabel: c("Pick yours", "Escoge la tuya"),
    heroBody: c(
      "There is no single way to pass kindness forward. Take part on your own, lead where you live, bring your whole organization, or use your voice to reach more people.",
      "No hay una sola forma de pasar la bondad pa'lante. Participa por tu cuenta, lidera donde vives, trae a toda tu organización o usa tu voz para llegar a más personas.",
    ),
    heroCta: c("Find your way", "Encuentra tu forma"),
    heroAlt: c("A young carer laughing with an older woman", "Una joven cuidadora riendo con una señora mayor"),
    tags: [
      c("Takes a minute", "Toma un minuto"),
      c("Lead where you live", "Lidera donde vives"),
      c("Bring everyone with you", "Trae a todo tu equipo"),
      c("Use your voice", "Usa tu voz"),
    ],
    wayAlt: [
      c("Sharing an umbrella with a stranger by the sea in Puerto Rico", "Compartiendo una sombrilla con un desconocido frente al mar en Puerto Rico"),
      c("Two volunteers smiling with their shovels after planting", "Dos voluntarias sonríen con sus palas después de sembrar"),
      c("A woman receives a kindness card at a community meal", "Una señora recibe una tarjeta de bondad en un almuerzo comunitario"),
      c("The team on a Puerto Rico TV set with the presenters", "El equipo en un set de televisión en Puerto Rico con los presentadores"),
    ],
    doorsEyebrow: c("For organizations", "Para organizaciones"),
    doors1: c("Bring your whole", "Trae a toda"),
    doors2: c("organization along", "tu organización"),
    doorsBody: c(
      "Schools, faith communities, companies and towns pledge together and count as one. Choose the door that fits you, and the form behind it goes straight to our partnerships team.",
      "Escuelas, comunidades de fe, empresas y municipios prometen juntos y cuentan como uno. Escoge la puerta que te toca, y el formulario va directo a nuestro equipo de alianzas.",
    ),
    open: c("Open", "Abrir"),
    startEyebrow: c("Not sure yet?", "¿Todavía no sabes?"),
    start1: c("Start small.", "Poco a poco."),
    start2: c("It still counts.", "Igual cuenta."),
    startSteps: [
      c("Join the movement and follow us", "Únete al movimiento y síguenos"),
      c("Register your pledge", "Registra tu promesa"),
      c("Amplify it in one of the four ways", "Amplifícalo en una de las cuatro formas"),
    ],
    followBody: c("Follow and share what we post:", "Sigue y comparte lo que publicamos:"),
    pledgeBody: c(
      "Choose one, two or three kind acts a day. A kind word counts, and so does listening.",
      "Elige uno, dos o tres actos de bondad al día. Una palabra amable cuenta, y escuchar también.",
    ),
    pledgeCta: c("Make your pledge", "Haz tu promesa"),
    amplifyBody: c("Pick the way that fits you best, at the top of this page.", "Escoge la forma que mejor te va, arriba en esta página."),
    amplifyCta: c("Back to the four ways", "Volver a las cuatro formas"),
    amplifyBodyLink: c(
      "Take part on your own, lead where you live, bring your organization, or use your voice.",
      "Participa por tu cuenta, lidera donde vives, trae a tu organización o usa tu voz.",
    ),
    amplifyCtaLink: c("See the four ways", "Ver las cuatro formas"),
    donateLead: c("Want to help in another way?", "¿Quieres ayudar de otra forma?"),
  },

  audiences: {
    schools: {
      label: c("For schools", "Para escuelas"),
      line1: c("Make kindness", "Haz de la bondad"),
      line2: c("part of the school day", "parte del día escolar"),
      alt: c("A university partner holds up kindness cards at her desk", "Una aliada universitaria muestra tarjetas de bondad en su escritorio"),
      stepsLine1: c("Three steps,", "Tres pasos,"),
      stepsLine2: c("any size of school", "para toda escuela"),
      steps: [
        [c("Tell us about your school", "Cuéntanos de tu escuela"), c("A class, a club or the whole campus. Fill in the form below and we will follow up.", "Un salón, un club o todo el plantel. Llena el formulario y te contactamos.")],
        [c("Get the classroom kit", "Recibe el kit para el salón"), c("Age-appropriate kindness prompts and classroom activities, ready to use.", "Consignas de bondad para cada edad y actividades para el salón, listas para usar.")],
        [c("Students pass it on", "Los estudiantes lo pasan pa'lante"), c("Students log their acts safely, without sharing personal details in public.", "Los estudiantes registran sus actos de forma segura, sin compartir datos personales en público.")],
      ],
      gets: [
        c("Kindness prompts for every age group", "Consignas de bondad para cada edad"),
        c("Classroom activities and student leadership ideas", "Actividades para el salón e ideas de liderazgo estudiantil"),
        c("Your school's pledge counted toward 1 billion", "La promesa de tu escuela cuenta para los mil millones"),
        c("Recognition as a Kindness Forward partner", "Reconocimiento como aliado de Kindness Forward"),
      ],
      formHeading: c("Tell us about your school", "Cuéntanos de tu escuela"),
      proof: c("Education partners already with us", "Aliados de educación que ya están con nosotros"),
    },
    nonprofits: {
      label: c("For nonprofits and faith communities", "Para organizaciones sin fines de lucro y comunidades de fe"),
      line1: c("Your community", "Tu comunidad"),
      line2: c("already shows\u00a0up for others", "ya da la cara por otros"),
      alt: c("A carer shares a laugh with an older woman", "Una cuidadora comparte una risa con una señora mayor"),
      stepsLine1: c("Turn service", "Convierte el servicio"),
      stepsLine2: c("into a shared wave", "en una ola compartida"),
      steps: [
        [c("Join as a partner", "Únete como aliado"), c("Tell us about your congregation or organization in the form below.", "Cuéntanos de tu congregación u organización en el formulario.")],
        [c("Co-host an activation", "Organiza una activación"), c("Bring kindness resources to your members and the people you serve.", "Lleva recursos de bondad a tus miembros y a las personas que sirves.")],
        [c("Count it together", "Cuéntenlo juntos"), c("Every act your community pledges joins the global count toward 1 billion.", "Cada acto que prometa tu comunidad se suma al conteo global hacia los mil millones.")],
      ],
      gets: [
        c("A partner kit in English and Spanish", "Un kit para aliados en inglés y español"),
        c("Ideas for activations with your members", "Ideas de activaciones con tus miembros"),
        c("Your community's pledge counted toward 1 billion", "La promesa de tu comunidad cuenta para los mil millones"),
        c("A place on our partners page", "Un lugar en nuestra página de aliados"),
      ],
      formHeading: c("Tell us about your community", "Cuéntanos de tu comunidad"),
      proof: c("Nonprofits and faith communities already with us", "Organizaciones y comunidades de fe que ya están con nosotros"),
    },
    ambassadors: {
      label: c("For ambassadors", "Para embajadores"),
      line1: c("Lead kindness", "Lidera la bondad"),
      line2: c("where you live", "donde vives"),
      alt: c("A volunteer smiles during a park clean-up", "Una voluntaria sonríe durante una limpieza en el parque"),
      stepsLine1: c("You bring the people.", "Tú traes a la gente."),
      stepsLine2: c("We bring the rest.", "Nosotros traemos lo demás."),
      steps: [
        [c("Apply", "Solicita"), c("Tell us where you'll lead.", "Dinos dónde vas a liderar.")],
        [c("Get your toolkit", "Recibe tu kit"), c("Assets, scripts and tracking.", "Materiales, guiones y seguimiento.")],
        [c("Lead your city", "Lidera tu ciudad"), c("Rally your people, watch acts add up.", "Reúne a tu gente y mira cómo se suman los actos.")],
      ],
      gets: [
        c("A turnkey Activation Toolkit", "Un kit de activación listo para usar"),
        c("Measurement tools to track your impact", "Herramientas para medir tu impacto"),
        c("Access to a global network of aligned leaders", "Acceso a una red global de líderes afines"),
        c("Direct support from the Te Amo PR team", "Apoyo directo del equipo de Te Amo PR"),
      ],
      formHeading: c("Tell us about yourself", "Cuéntanos de ti"),
      proof: c("Kindness Ambassadors", "Embajadores de la Bondad"),
      proof2: c("around the world", "en todo el mundo"),
      countries: c("Countries with Kindness Ambassadors", "Países con Embajadores de la Bondad"),
    },
    municipalities: {
      label: c("For municipalities and civic leaders", "Para municipios y líderes cívicos"),
      line1: c("Declare a Kindness Season", "Una Temporada de Bondad"),
      line2: c("in your town", "en tu pueblo"),
      alt: c("The team with civic leaders in a town hall office", "El equipo con líderes cívicos en una oficina municipal"),
      videoLabel: c("Naranjito, Puerto Rico", "Naranjito, Puerto Rico"),
      stepsLine1: c("Every town on the island", "Toda la isla"),
      stepsLine2: c("took part in 2025", "se sumó en 2025"),
      steps: [
        [c("Declare the season", "Declara la temporada"), c("Proclaim a Kindness Season in your city from 1 November to 31 January.", "Proclama una Temporada de Bondad en tu ciudad, del 1 de noviembre al 31 de enero.")],
        [c("Activate public services", "Activa los servicios públicos"), c("Bring kindness into senior centers, schools, buses and town events.", "Lleva la bondad a centros de envejecientes, escuelas, guaguas y actividades del pueblo.")],
        [c("Unite your residents", "Une a tus residentes"), c("Residents pledge together, and your town counts toward 1 billion.", "Los residentes prometen juntos, y tu pueblo cuenta para los mil millones.")],
      ],
      gets: [
        c("A ready-to-use proclamation and activation ideas", "Ideas de proclama y activación listas para usar"),
        c("Your town's pledge counted toward 1 billion", "La promesa de tu pueblo cuenta para los mil millones"),
        c("Your town's crest on our partners page", "El escudo de tu pueblo en nuestra página de aliados"),
        c("A direct line to our partnerships team", "Contacto directo con nuestro equipo de alianzas"),
      ],
      formHeading: c("Tell us about your town", "Cuéntanos de tu pueblo"),
      proof: c("All 78 municipalities of Puerto Rico took part in 2025", "Los 78 municipios de Puerto Rico participaron en 2025"),
    },
    companies: {
      label: c("For companies and brands", "Para empresas y marcas"),
      line1: c("Your team, part of", "Tu equipo, parte de"),
      line2: c("1 billion acts", "mil millones de actos"),
      alt: c("Two colleagues giving each other a high five at work", "Dos colegas chocan las manos en el trabajo"),
      stepsLine1: c("Three steps.", "Tres pasos."),
      stepsLine2: c("No cost.", "Sin costo."),
      steps: [
        [c("Sign up", "Regístrate"), c("Pledge as an organization and choose how many acts of kindness your team will do.", "Promete como organización y escoge cuántos actos de bondad hará tu equipo.")],
        [c("Show it", "Muéstralo"), c("Add the proud partner badge, banner and email signature, and announce it on LinkedIn.", "Añade el sello de aliado, el banner y la firma de correo, y anúncialo en LinkedIn.")],
        [c("Spread it", "Compártelo"), c("Invite your staff to pledge, share 12 simple workplace acts, and log what your team does.", "Invita a tu personal a prometer, comparte 12 actos sencillos para el trabajo y registra lo que hace tu equipo.")],
      ],
      gets: [
        c("Recognition on our partners page", "Reconocimiento en nuestra página de aliados"),
        c("A company toolkit: badge, banners, post, staff email and poster", "Un kit para empresas: sello, banners, publicación, correo al personal y afiche"),
        c("A spotlight on our channels", "Un espacio en nuestros canales"),
        c("A welcome call and a partner portal to log your team's acts", "Una llamada de bienvenida y un portal para registrar los actos de tu equipo"),
      ],
      formHeading: c("Tell us about your company", "Cuéntanos de tu empresa"),
      proof: c("Companies and brands already with us", "Empresas y marcas que ya están con nosotros"),
    },
    partners: {
      label: c("Become a partner", "Hazte aliado"),
      line1: c("Put your name", "Pon tu nombre"),
      line2: c("behind kindness", "detrás de la bondad"),
      alt: c("The team on a morning TV show in Puerto Rico", "El equipo en un programa matutino en Puerto Rico"),
      stepsLine1: c("From hello", "Del primer hola"),
      stepsLine2: c("to proud partner", "a aliado orgulloso"),
      steps: [
        [c("Tell us who you are", "Dinos quién eres"), c("Corporate, faith-based, government, nonprofit or education: every kind of organization has a place.", "Empresas, comunidades de fe, gobierno, organizaciones sin fines de lucro o educación: todas tienen un lugar.")],
        [c("Meet the team", "Conoce al equipo"), c("We follow up with next steps and the partner kit.", "Te contactamos con los próximos pasos y el kit para aliados.")],
        [c("Pass it forward together", "Pásenlo pa'lante juntos"), c("Your logo joins the coalition, and your people join the wave.", "Tu logo se une a la coalición, y tu gente se une a la ola.")],
      ],
      gets: [
        c("Your logo on our partners page", "Tu logo en nuestra página de aliados"),
        c("A partner kit in English and Spanish", "Un kit para aliados en inglés y español"),
        c("Your pledge counted toward 1 billion", "Tu promesa cuenta para los mil millones"),
        c("A direct line to our partnerships team", "Contacto directo con nuestro equipo de alianzas"),
      ],
      formHeading: c("Tell us about your organization", "Cuéntanos de tu organización"),
      proof: c("Some of the partners already with us", "Algunos de los aliados que ya están con nosotros"),
    },
  },

  partners: {
    eyebrow: c("Our partners", "Nuestros aliados"),
    line1: c("Partners carrying", "Socios que llevan"),
    line2: c("kindness forward", "la bondad pa'lante"),
    statPartners: c("partner organizations and towns", "organizaciones y pueblos aliados"),
    heroPhotoAlt: [
      c("The team with presenters on a Puerto Rico TV set", "El equipo con presentadores en un set de televisión en Puerto Rico"),
      c("A university partner holds up kindness cards at her desk", "Una aliada universitaria muestra tarjetas de bondad en su escritorio"),
    ],
    inActionEyebrow: c("Partners in action", "Aliados en acción"),
    inAction1: c("On air, in town halls,", "En el aire, en las alcaldías,"),
    inAction2: c("on the street", "en la calle"),
    inActionBody: c(
      "Our partners carry kindness into newsrooms, schools, offices and neighborhoods. A few moments from Puerto Rico.",
      "Nuestros aliados llevan la bondad a noticieros, escuelas, oficinas y vecindarios. Algunos momentos de Puerto Rico.",
    ),
    frames: [
      c("On morning TV with the team", "En la televisión matutina con el equipo"),
      c("With civic leaders", "Con líderes cívicos"),
      c("Seniors dancing in Naranjito", "Envejecientes bailando en Naranjito"),
      c("A kindness card on air", "Una tarjeta de bondad al aire"),
      c("A table at a community fair", "Una mesa en una feria comunitaria"),
      c("Behind the news desk", "Detrás del noticiero"),
      c("A mayor with a kindness card", "Un alcalde con una tarjeta de bondad"),
      c("Volunteers together", "Voluntarios juntos"),
    ],
    stripLabel: c("Moments with our partners", "Momentos con nuestros aliados"),
    stripPrev: c("Previous photos", "Fotos anteriores"),
    stripNext: c("Next photos", "Fotos siguientes"),
    directoryEyebrow: c("The directory", "El directorio"),
    directory1: c("Every kind of partner,", "Aliados de todo tipo,"),
    directory2: c("and many more on the way", "y muchos más en camino"),
    visit: c("Website", "Sitio web"),
    featured: c("Featured", "Destacado"),
    // partner groups (Chin, 8 Dec: "Schools" is now "Education"; every group ends with "and many more")
    groups: {
      education: {
        label: c("Education", "Educación"),
        tab: c("Education", "Educación"),
        blurb: c("Ministries of education, schools, universities and youth programs", "Ministerios de educación, escuelas, universidades y programas juveniles"),
      },
      nonprofits: {
        label: c("Nonprofits and faith communities", "Organizaciones sin fines de lucro y comunidades de fe"),
        tab: c("Nonprofits and faith", "Sin fines de lucro y fe"),
        blurb: c("Nonprofits, NGOs, foundations and communities of faith", "Organizaciones sin fines de lucro, ONG, fundaciones y comunidades de fe"),
      },
      companies: {
        label: c("Companies", "Empresas"),
        tab: c("Companies", "Empresas"),
        blurb: c("Companies and brands bringing kindness to work", "Empresas y marcas que llevan la bondad al trabajo"),
      },
      media: {
        label: c("Media", "Medios"),
        tab: c("Media", "Medios"),
        blurb: c("Broadcasters, publishers and press partners", "Televisoras, medios y aliados de prensa"),
      },
      municipalities: {
        label: c("Municipalities", "Municipios"),
        tab: c("Municipalities", "Municipios"),
        blurb: c("Towns and cities, starting with Puerto Rico", "Pueblos y ciudades, empezando por Puerto Rico"),
      },
    },
    tabsLabel: c("Show partners by group", "Ver aliados por grupo"),
    tabAll: c("All groups", "Todos"),
    manyMore: c("and many more", "y muchos más"),
    manyMoreToCome: c("and many more to come", "y muchos más por venir"),
    manyMoreBody: c("The list keeps growing, and there is room for you.", "La lista sigue creciendo, y hay espacio para ti."),
    seeFullList: c("See the full list", "Ver la lista completa"),
    joinThem: c("Join them", "Súmate"),
    joinEyebrow: c("Become a partner", "Hazte aliado"),
    join1: c("Become part of", "Forma parte de"),
    join2: c("the coalition", "la coalición"),
    joinPhotoAlt: c(
      "Partners and ambassadors together at a community event",
      "Aliados y embajadores juntos en un evento comunitario",
    ),
    // Global strategic partners (old homepage hero and /live;
    // SHRM's title from its joint release, safe per research/press-proof.md)
    strategicEyebrow: c("Global strategic partners", "Aliados estratégicos globales"),
    strategic1: c("Carrying the season", "Llevan la temporada"),
    strategic2: c("to every corner of the world", "a cada rincón del mundo"),
    strategicBody: c(
      "These organisations bring Global Kindness Season to their own communities and networks around the world, alongside every partner in the directory below.",
      "Estas organizaciones llevan Global Kindness Season a sus propias comunidades y redes alrededor del mundo, junto a cada aliado del directorio.",
    ),
    strategicList: [
      {
        name: "Heartfulness",
        role: c("Global Strategic Partner", "Aliado Estratégico Global"),
        body: c(
          "Daaji, the Global Guide of Heartfulness, led the live meditation on United Nations World Meditation Day, 21 December.",
          "Daaji, guía global de Heartfulness, dirigió la meditación en vivo del Día Mundial de la Meditación de las Naciones Unidas, el 21 de diciembre.",
        ),
        link: c("Watch the replay", "Mira la repetición"),
      },
      {
        name: "Yoga Vidya",
        role: c("Global Strategic Partner", "Aliado Estratégico Global"),
        body: c(
          "Part of the 11.11 global broadcast came live from Yoga Vidya in Germany, building up to the moment the world paused together.",
          "Parte de la transmisión global del 11.11 salió en vivo desde Yoga Vidya, en Alemania, antes del momento en que el mundo entero hizo una pausa.",
        ),
        link: c("See the 11.11 page", "Ver la página del 11.11"),
      },
      {
        name: "SHRM",
        role: c("Founding Global Civility & Kindness Partner", "Founding Global Civility & Kindness Partner"),
        body: c(
          "The Society for Human Resource Management is carrying kindness and civility into workplaces.",
          "La Society for Human Resource Management lleva la bondad y el civismo a los lugares de trabajo.",
        ),
        link: c("Visit SHRM", "Visita SHRM"),
      },
    ],
    strategicMore: c("See every partner in the directory", "Ver todos los aliados en el directorio"),
  },

  // /ambassadors/request: a form only for ambassadors (Edith, 9 Dec 2026), saved and emailed to the team inbox
  ambassadorRequest: {
    seoTitle: c("Ambassador requests | Kindness Forward", "Solicitudes de embajadores | Kindness Forward"),
    seoDescription: c(
      "Kindness Forward ambassadors can send the team a feature request, a suggestion, a question or anything else.",
      "Los embajadores de Kindness Forward pueden enviar al equipo una solicitud de función, una sugerencia, una pregunta o cualquier otra cosa.",
    ),
    back: c("The ambassador page", "La página de embajadores"),
    label: c("For our ambassadors", "Para nuestros embajadores"),
    line1: c("Tell the team", "Cuéntale al equipo"),
    line2: c("what would help you", "qué te ayudaría"),
    body: c(
      "Ask for a feature, suggest an idea, or tell us anything else on your mind. Every request is saved and goes straight to the Kindness Forward team inbox, where a person reads it.",
      "Pide una función, sugiere una idea o cuéntanos lo que tengas en mente. Cada solicitud se guarda y llega directo al correo del equipo de Kindness Forward, donde una persona la lee.",
    ),
    cta: c("Write your request", "Escribe tu solicitud"),
    alt: c("Kindness ambassadors together at a community event", "Embajadores de la bondad juntos en un evento comunitario"),
    formEyebrow: c("Takes two minutes", "Toma dos minutos"),
    formHeading: c("Send the team a request", "Envía una solicitud al equipo"),
    nextTitle: c("What happens next", "Qué pasa después"),
    next: [
      c("Your request is saved and emailed to the team the moment you send it.", "Tu solicitud se guarda y se envía por correo al equipo en el momento en que la mandas."),
      c("Someone on the team reads it, and writes back to you by email if we need to know more.", "Alguien del equipo la lee y te escribe por correo si necesitamos saber más."),
    ],
    name: c("Your name", "Tu nombre"),
    email: c("Your email", "Tu correo electrónico"),
    country: c("Country (optional)", "País (opcional)"),
    countryPlaceholder: c("Choose a country", "Escoge un país"),
    kindLegend: c("What would you like to send?", "¿Qué quieres enviar?"),
    kinds: {
      feature: [c("Feature request", "Solicitud de función"), c("Something new for the hub, the kit or the site", "Algo nuevo para el hub, el kit o el sitio")],
      suggestion: [c("Suggestion", "Sugerencia"), c("A way to make something better", "Una forma de mejorar algo")],
      question: [c("Question", "Pregunta"), c("Anything you would like to know", "Lo que quieras saber")],
      other: [c("Something else", "Otra cosa"), c("Whatever is on your mind", "Lo que tengas en mente")],
    },
    message: c("Your message", "Tu mensaje"),
    messagePlaceholder: c(
      "Tell us what you need, and how it would help you lead kindness where you live.",
      "Cuéntanos qué necesitas y cómo te ayudaría a liderar la bondad donde vives.",
    ),
    messageHint: c("Between 10 and 2,000 characters.", "Entre 10 y 2,000 caracteres."),
    link: c("A link, if it helps (optional)", "Un enlace, si ayuda (opcional)"),
    linkHint: c("A screenshot, a post or a page we should see.", "Una captura, una publicación o una página que debamos ver."),
    privacy: c("We only use your name and email to reply to this request.", "Solo usamos tu nombre y tu correo para responder a esta solicitud."),
    submit: c("Send to the team", "Enviar al equipo"),
    sending: c("Sending", "Enviando"),
    errNameRequired: c("Please add your name.", "Escribe tu nombre."),
    errEmail: c("Please add an email we can reply to.", "Escribe un correo al que podamos responder."),
    errKind: c("Choose what you are sending.", "Escoge qué vas a enviar."),
    errShort: c("Please write at least 10 characters.", "Escribe al menos 10 caracteres."),
    errLong: c("Please keep it under 2,000 characters.", "Mantenlo en menos de 2,000 caracteres."),
    errLink: c("Links start with https:// or http://.", "Los enlaces empiezan con https:// o http://."),
    errFixBelow: c("A few things need a look before this can go.", "Hay algunas cosas que revisar antes de enviarlo."),
    failed: c(
      "We couldn't send your request just now. Please try again in a few minutes, or write to us at",
      "No pudimos enviar tu solicitud ahora mismo. Intenta de nuevo en unos minutos o escríbenos a",
    ),
    limited: c(
      "You have sent several requests in a short time. Please wait a little, then try again.",
      "Has enviado varias solicitudes en poco tiempo. Espera un poco e intenta de nuevo.",
    ),
    thanks: c("Thank you, {name}.", "Gracias, {name}."),
    thanksBody: c(
      "Your request is with the team. We read every one, and we'll write to {email} if we need to know more.",
      "Tu solicitud ya está con el equipo. Leemos cada una y te escribiremos a {email} si necesitamos saber más.",
    ),
    another: c("Send another request", "Enviar otra solicitud"),
    backToAmbassadors: c("Back to the ambassador page", "Volver a la página de embajadores"),
    notYet1: c("Not an ambassador yet?", "¿Todavía no eres embajador?"),
    notYet2: c("Lead where you live", "Lidera donde vives"),
    notYetBody: c(
      "Apply on the ambassador page to get the toolkit and direct support from the Te Amo PR team.",
      "Solicita en la página de embajadores para recibir el kit y apoyo directo del equipo de Te Amo PR.",
    ),
    notYetCta: c("Become an ambassador", "Hazte embajador"),
    // the band and the hero link on /get-involved/ambassadors that lead here
    bandEyebrow: c("Already an ambassador?", "¿Ya eres embajador?"),
    band1: c("Need something?", "¿Necesitas algo?"),
    band2: c("Tell the team", "Cuéntale al equipo"),
    bandBody: c(
      "Send us a feature request, a suggestion or a question. It is saved and goes straight to the team inbox.",
      "Envíanos una solicitud de función, una sugerencia o una pregunta. Se guarda y llega directo al correo del equipo.",
    ),
    bandCta: c("Send a request", "Enviar una solicitud"),
    heroLink: c("Already an ambassador? Send the team a request", "¿Ya eres embajador? Envía una solicitud al equipo"),
  },

  programs: {
    eyebrow: c("Programs and how it works", "Programas y cómo funciona"),
    line1: c("Six programs,", "Seis programas,"),
    line2: c("one movement", "un movimiento"),
    filmCta: c("Watch the 36-second film", "Mira el video de 36 segundos"),
    filmMeta: c("Sound on", "Con sonido"),
    filmClose: c("Close the film", "Cerrar el video"),
    seasonEyebrow: c("Global Kindness Season", "Global Kindness Season"),
    season1: c("92 days to reach", "92 días para llegar a"),
    season2: c("1 billion acts of kindness", "mil millones de actos de bondad"),
    today: c("Today", "Hoy"),
    dayOf: c("Day {d} of 92", "Día {d} de 92"),
    before: c("The season opens on 1 November", "La temporada abre el 1 de noviembre"),
    after: c("The season closed on 31 January", "La temporada cerró el 31 de enero"),
    marks: [
      [c("1 Nov", "1 nov"), c("The season opens", "Abre la temporada")],
      [c("11 Nov", "11 nov"), c("First global wave", "Primera ola global")],
      [c("21 Dec", "21 dic"), c("Second global moment", "Segundo momento global")],
      [c("27 Jan", "27 ene"), c("Youth and education moment", "Momento de juventud y educación")],
      [c("31 Jan", "31 ene"), c("The season closes", "Cierra la temporada")],
    ],
    photoAlt: [
      c("A kindness card passed from hand to hand", "Una tarjeta de bondad pasando de mano en mano"),
      c("Volunteers hand out water to drivers", "Voluntarios reparten agua a los conductores"),
      c("Ambassadors together at a community event", "Embajadores juntos en un evento comunitario"),
      c("Two children painting together", "Dos niñas pintando juntas"),
      c("A Pásalo Pa'lante table at a community fair", "Una mesa de Pásalo Pa'lante en una feria comunitaria"),
      c("Sharing an umbrella by the sea", "Compartiendo una sombrilla frente al mar"),
    ],
    heroBody: c(
      "Pásalo Pa'lante is a sister initiative of Te Amo PR, a U.S. 501(c)(3) nonprofit (EIN 66-0975633). Each season we bring people together through six connected programs.",
      "Pásalo Pa'lante es una iniciativa hermana de Te Amo PR, una organización sin fines de lucro 501(c)(3) de EE. UU. (EIN 66-0975633). Cada temporada unimos a las personas mediante seis programas conectados.",
    ),
    heroCta: c("Make your pledge", "Haz tu compromiso"),
    heroLink: c("See the six programs", "Ver los seis programas"),
    heroAlt: c("Volunteers and partners together at a community gathering in Puerto Rico", "Voluntarios y aliados juntos en un encuentro comunitario en Puerto Rico"),
    seasonBody: c(
      "Every program builds toward the Global Kindness Season, from 1 November to 31 January, when we set out to spark 1 billion acts of kindness around the world.",
      "Cada programa construye hacia la Global Kindness Season, del 1 de noviembre al 31 de enero, cuando buscamos sembrar mil millones de actos de bondad en todo el mundo.",
    ),
    list: [
      {
        who: c("For everyone", "Para todos"),
        title: c("The Pledge", "El Compromiso"),
        body: c(
          "Anyone, anywhere can pledge to do acts of kindness during the Global Kindness Season, from 1 November to 31 January. When you pledge, we send reminders and ideas through the season, and your pledge counts toward our shared goal of 1 billion acts of kindness.",
          "Cualquier persona, en cualquier lugar, puede comprometerse a hacer actos de bondad durante la Global Kindness Season, del 1 de noviembre al 31 de enero. Cuando te comprometes, te enviamos recordatorios e ideas durante la temporada, y tu compromiso cuenta hacia nuestra meta compartida de mil millones de actos de bondad.",
        ),
        cta: c("Make your pledge", "Haz tu compromiso"),
        alt: c("A kindness card passed from one hand to another", "Una tarjeta de bondad pasando de una mano a otra"),
      },
      {
        who: c("13 and over", "Desde los 13 años"),
        title: c("Volunteers", "Voluntarios"),
        body: c(
          "Volunteers help run local activations, capture acts of kindness, support outreach and bring the campaign into their own neighborhoods. Volunteering is unpaid and open to anyone aged 13 or over, with a parent's permission under 18.",
          "Las personas voluntarias coordinan activaciones locales, documentan actos de bondad, apoyan el alcance y llevan la campaña a sus vecindarios. El voluntariado no es remunerado y está abierto a mayores de 13 años, con permiso de padre o madre si es menor de 18.",
        ),
        cta: c("Volunteer with us", "Hazte voluntario"),
        alt: c("Volunteers hand out bottled water to drivers", "Voluntarios reparten agua a los conductores"),
      },
      {
        who: c("Community leaders and creators", "Líderes y creadores"),
        title: c("Ambassadors", "Embajadores"),
        body: c(
          "Ambassadors are community leaders, creators and organizers who champion Pásalo Pa'lante in their region, school, workplace or network. They receive a toolkit, direct support from the Te Amo PR team, and recognition on the site.",
          "Los embajadores son líderes comunitarios, creadores y organizadores que impulsan Pásalo Pa'lante en su región, escuela, trabajo o red. Reciben un kit de herramientas, apoyo directo del equipo de Te Amo PR y reconocimiento en el sitio.",
        ),
        cta: c("Become an ambassador", "Sé embajador"),
        alt: c("Two volunteers smiling with their shovels after planting", "Dos voluntarias sonríen con sus palas después de sembrar"),
      },
      {
        who: c("K-12 and universities", "K-12 y universidades"),
        title: c("Schools", "Escuelas"),
        body: c(
          "Schools take part as a class, a club or a whole institution. We provide age-appropriate kindness prompts, classroom activities, and a safe way for students to record their acts without sharing personal data publicly.",
          "Las escuelas participan como salón, club o institución completa. Proveemos consignas de bondad apropiadas para cada edad, actividades de salón y una forma segura para que los estudiantes registren sus actos sin compartir datos personales públicamente.",
        ),
        cta: c("Bring it to your school", "Llévalo a tu escuela"),
        alt: c("Two children painting together at a table", "Dos niñas pintando juntas en una mesa"),
      },
      {
        who: c("Organizations and towns", "Organizaciones y municipios"),
        title: c("Partners", "Aliados"),
        body: c(
          "Nonprofits, municipalities, companies and faith communities join as partners. Partners co-host activations, sponsor kindness projects, share stories and help the movement reach further in their community.",
          "Organizaciones sin fines de lucro, municipios, empresas y comunidades de fe se unen como aliados. Los aliados co-organizan activaciones, patrocinan proyectos de bondad, comparten historias y ayudan a que el movimiento llegue más lejos en su comunidad.",
        ),
        cta: c("Partner with us", "Hazte aliado"),
        alt: c("The team with civic leaders in a town hall office", "El equipo con líderes cívicos en una oficina municipal"),
      },
      {
        who: c("Anyone, any day", "Cualquiera, cualquier día"),
        title: c("Acts of kindness", "Actos de bondad"),
        body: c(
          "Anyone can share an act of kindness they did, received or witnessed. Every story is moderated to keep the Wall of Kindness safe and welcoming, and may be featured anonymously or with permission.",
          "Cualquier persona puede compartir un acto de bondad que hizo, recibió o presenció. Cada historia se modera para mantener el Muro de la Bondad seguro y acogedor, y puede destacarse de forma anónima o con permiso.",
        ),
        cta: c("Share an act", "Comparte un acto"),
        alt: c("A small act of kindness by the sea in Puerto Rico", "Un pequeño acto de bondad frente al mar en Puerto Rico"),
      },
    ],
    closingEyebrow: c("Where to begin", "Por dónde empezar"),
    closing1: c("Join the movement.", "Únete al movimiento."),
    closing2: c("Then pass it on.", "Y pásalo pa'lante."),
  },

  donate: {
    eyebrow: c("Donate", "Dona"),
    line1: c("Every dollar puts", "Cada dólar pone"),
    line2: c("kindness in someone's hands", "la bondad en las manos de alguien"),
    cta: c("Donate with PayPal", "Dona con PayPal"),
    secure: c("Secure checkout by PayPal. We never see your card details.", "Pago seguro con PayPal. Nunca vemos los datos de tu tarjeta."),
    photoAlt: c("A woman smiles as she receives a kindness card at a community lunch", "Una señora sonríe al recibir una tarjeta de bondad en un almuerzo comunitario"),
    heroBody: c(
      "Your gift fuels a global kindness movement. Pásalo Pa'lante is a sister initiative of Te Amo PR, a U.S. 501(c)(3) nonprofit, and every donation is tax-deductible to the fullest extent allowed by U.S. law.",
      "Tu donativo impulsa un movimiento global de bondad. Pásalo Pa'lante es una iniciativa hermana de Te Amo PR, una organización sin fines de lucro 501(c)(3) de EE. UU., y cada donativo es deducible de impuestos hasta donde permite la ley de EE. UU.",
    ),
    impact1: c("A gift of", "Un donativo de"),
    impactEyebrow: c("What a gift does", "Lo que hace un donativo"),
    waysEyebrow: c("Three ways to give", "Tres formas de dar"),
    ways1: c("Give the way", "Da de la forma"),
    ways2: c("that suits you", "que te quede mejor"),
    online: c("Online", "En línea"),
    onlineBody: c(
      "The quickest way. PayPal Giving processes your gift securely, by card or PayPal balance.",
      "La forma más rápida. PayPal Giving procesa tu donativo de forma segura, con tarjeta o saldo de PayPal.",
    ),
    check: c("By check", "Por cheque"),
    checkBody: c("Make your check payable to Te Amo PR and mail it to:", "Haz tu cheque a nombre de Te Amo PR y envíalo a:"),
    address: c("550 Av. de la Constitución #905, San Juan, PR", "550 Av. de la Constitución #905, San Juan, PR"),
    bank: c("Bank transfer or sponsorship", "Transferencia o patrocinio"),
    bankBody: c(
      "For ACH, wire transfers, money orders or a sponsorship, email us and our team will send the banking details and a sponsorship deck.",
      "Para ACH, transferencias, giros o un patrocinio, escríbenos y nuestro equipo te enviará los datos bancarios y una presentación de patrocinio.",
    ),
    trustEyebrow: c("Where your gift goes", "A dónde va tu donativo"),
    trust1: c("Open about", "Transparentes con"),
    trust2: c("every dollar", "cada dólar"),
    trustBody: c(
      "Pásalo Pa'lante and Kindness Forward are initiatives of Te Amo PR, a U.S. 501(c)(3) nonprofit (EIN 66-0975633). All donations are tax-deductible to the fullest extent allowed by U.S. law.",
      "Pásalo Pa'lante y Kindness Forward son iniciativas de Te Amo PR, una organización sin fines de lucro 501(c)(3) de EE. UU. (EIN 66-0975633). Todas las donaciones son deducibles de impuestos hasta donde permite la ley de EE. UU.",
    ),
    fundsTitle: c("Your gift supports", "Tu donativo apoya"),
    funds: [
      c("Pásalo Pa'lante programs", "Los programas de Pásalo Pa'lante"),
      c("School activations", "Activaciones en escuelas"),
      c("Ambassador and volunteer support", "Apoyo a embajadores y voluntarios"),
      c("Partner outreach", "Alcance a aliados"),
      c("Technology", "Tecnología"),
      c("Te Amo PR's nonprofit mission", "La misión de Te Amo PR"),
    ],
    receiptsTitle: c("Tax receipts", "Recibos para impuestos"),
    receiptsBody: c(
      "Every donor receives an emailed acknowledgment from Te Amo PR with the EIN and the donation details, suitable for U.S. tax purposes.",
      "Cada donante recibe un acuse por correo de Te Amo PR con el EIN y los detalles del donativo, válido para fines fiscales en EE. UU.",
    ),
    questionsTitle: c("Questions", "Preguntas"),
    ein: c("EIN", "EIN"),
    poweredBy: c("Pásalo Pa'lante and Kindness Forward are initiatives of", "Pásalo Pa'lante y Kindness Forward son iniciativas de"),
    finaleEyebrow: c("Questions", "Preguntas"),
    finale1: c("Talk to a person", "Habla con una persona"),
    finale2: c("before you give", "antes de donar"),
    finaleBody: c("Write or call the Te Amo PR team. We answer personally.", "Escribe o llama al equipo de Te Amo PR. Te respondemos en persona."),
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

export type InvolveCopy = Resolved<typeof involveCopy>;

/** The copy for these pages in the visitor's language (Spanish or English; others fall back to English). */
export function useInvolveCopy(): InvolveCopy {
  const { lang } = useLanguage();
  return useMemo(() => resolve(involveCopy, lang === "es"), [lang]);
}
