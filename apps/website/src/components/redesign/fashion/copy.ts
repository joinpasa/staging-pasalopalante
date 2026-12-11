import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import type { Role } from "./config";

/* The words on /fashion, in English and Spanish (any other language shows English). */

type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

const copy = {
  seoTitle: c("Kindness is fashionable | Kindness Forward and LA Fashion Closet", "La bondad está de moda | Kindness Forward y LA Fashion Closet"),
  seoDesc: c(
    "An invitation to everyone in fashion to pledge acts of kindness for Global Kindness Season, in collaboration with LA Fashion Closet.",
    "Una invitación a todo el mundo de la moda a prometer actos de bondad en la Temporada Global de la Bondad, en colaboración con LA Fashion Closet.",
  ),

  hero: {
    with: c("in collaboration with LA Fashion Closet", "en colaboración con LA Fashion Closet"),
    line1: c("Kindness", "La bondad"),
    line2: c("is fashionable", "está de moda"),
    lede: c(
      "We're inviting designers, models, makers and brands everywhere to pledge acts of kindness this season, and to let the whole industry see it.",
      "Invitamos a diseñadores, modelos, talleres y marcas de todo el mundo a prometer actos de bondad esta temporada, y a que toda la industria lo vea.",
    ),
    cta: c("Make your pledge", "Haz tu promesa"),
    scroll: c("Scroll to open the curtain", "Desliza para abrir el telón"),
    photoAlt: c("A model on the runway in Cannes wearing a gold gown with great golden wings of ginkgo leaves", "Una modelo en la pasarela de Cannes con un vestido dorado y grandes alas doradas de hojas de ginkgo"),
    caption: c("LA Fashion Closet in Cannes, May 2026", "LA Fashion Closet en Cannes, mayo de 2026"),
  },

  numbers: {
    // the last word is set apart
    statement: c("Fashion decides what the world wears next. This season, let it be", "La moda decide qué se pondrá el mundo mañana. Que esta temporada sea"),
    statementEnd: c("kindness.", "la bondad."),
    fashion: c("Pledged by fashion", "Prometidos por la moda"),
    fashionNone: c("Be the first", "Empieza tú"),
    fashionNoneNote: c("No one in fashion has pledged on this page yet, so the first name on it could be yours.", "Nadie de la moda ha prometido aún en esta página, así que el primer nombre puede ser el tuyo."),
    world: c("Pledged by the whole world", "Prometidos por todo el mundo"),
    worldNote: c("acts of kindness so far this season, in every field and on every continent", "actos de bondad en lo que va de temporada, en todos los campos y continentes"),
    both: c("A pledge you make on this page is added to both.", "La promesa que haces en esta página se suma a las dos."),
    goal: c("1 billion by 31 January 2027", "Mil millones para el 31 de enero de 2027"),
    tapeLabel: c("How far the world has come towards one billion acts of kindness", "Cuánto ha avanzado el mundo hacia los mil millones de actos de bondad"),
  },

  // the campaign's message, which opens the four pillars
  fabric: {
    fashion1: c("Fashion", "Moda"),
    fashion2: c("beyond borders", "más allá de las fronteras"),
    kindness1: c("Kindness", "Bondad"),
    kindness2: c("without borders", "sin fronteras"),
    pull: c("Pull the zip", "Baja el zíper"),
    close: c("Zip it back up", "Sube el zíper"),
    photoAlt: c("Two models in bright floral dresses walking the Cannes runway hand in hand and smiling", "Dos modelos con vestidos de flores de colores caminan de la mano y sonríen en la pasarela de Cannes"),
    power: c(
      "Beyond the garments, the glamour and the global stages, fashion has the extraordinary power to influence humanity. Let's use that influence to change more than what people wear. Let's change what is possible for one another.",
      "Más allá de las prendas, el glamour y los grandes escenarios, la moda tiene el extraordinario poder de influir en la humanidad. Usemos esa influencia para cambiar algo más que la ropa que llevamos. Cambiemos lo que es posible para los demás.",
    ),
    standards: c(
      "Fashion already has the power to set global trends. This kindness season, let's set global standards for how people treat one another.",
      "La moda ya tiene el poder de marcar tendencias en todo el mundo. En esta temporada de la bondad, marquemos también la pauta de cómo nos tratamos.",
    ),
    not: c(
      "Not kindness for the cameras. Not kindness for the runway. Kindness as the very fabric of the fashion industry.",
      "No una bondad para las cámaras. No una bondad para la pasarela. La bondad como el tejido mismo de la industria de la moda.",
    ),
    title1: c("The fabric", "El tejido"),
    title2: c("of kindness", "de la bondad"),
    sub: c("Four ways we can change fashion from within.", "Cuatro maneras de cambiar la moda desde adentro."),
  },

  // the four pillars of kindness, in this order on purpose: each one's `feel` is what the person on the other side can say
  pillars: {
    title: c("The four pillars of kindness", "Los cuatro pilares de la bondad"),
    inAction: c("Kindness in action", "La bondad en acción"),
    add: c("Add to my closet", "Guardar en mi clóset"),
    added: c("In my closet", "En mi clóset"),
    seeLabel: c("See my label", "Ver mi etiqueta"),
    // {n} is how many of the four
    count: c("{n} of the 4 pillars in your closet", "{n} de los 4 pilares en tu clóset"),
    rack: c("Looks from LA Fashion Closet's runways", "Looks de las pasarelas de LA Fashion Closet"),
    prev: c("Previous look", "Look anterior"),
    next: c("Next look", "Look siguiente"),
    list: [
      {
        title1: c("See the", "Mira a quien"),
        title2: c("unseen", "nadie ve"),
        need: c("Recognition", "Reconocimiento"),
        body: c(
          "Recognise the talent, humanity and contributions of those who rarely receive the applause. From the seamstress to the emerging designer, everyone deserves to be seen.",
          "Reconoce el talento, la humanidad y el aporte de quienes casi nunca reciben los aplausos. Desde quien cose hasta quien empieza a diseñar, toda persona merece que la vean.",
        ),
        action: c("Acknowledge someone whose contribution often goes unnoticed.", "Reconoce a alguien cuyo aporte suele pasar desapercibido."),
        feel: c("I matter", "Yo importo"),
        photos: [
          { alt: c("A model in a bright pink ball gown in front of a grand staircase in Los Angeles", "Una modelo con un vestido de gala rosa intenso ante una gran escalera en Los Ángeles"), place: c("Los Angeles, 2026", "Los Ángeles, 2026") },
          { alt: c("A model in a loose pink satin suit walking the Los Angeles runway", "Modelo con un conjunto suelto de satén rosa en la pasarela de Los Ángeles"), place: c("Los Angeles, 2026", "Los Ángeles, 2026") },
          { alt: c("A model on the Cannes runway spreading the great pink wings of a beaded gown", "Modelo en la pasarela de Cannes abriendo las grandes alas rosas de un vestido bordado"), place: c("Cannes, 2026", "Cannes, 2026") },
        ],
      },
      {
        title1: c("Make", "Haz"),
        title2: c("room", "espacio"),
        need: c("Belonging", "Pertenencia"),
        body: c(
          "Expand the industry's definition of beauty, talent and belonging beyond age, size, culture, ability, economic status and geographical borders.",
          "Amplía lo que la industria entiende por belleza, talento y pertenencia, más allá de la edad, la talla, la cultura, la capacidad, la situación económica y las fronteras.",
        ),
        action: c("Include someone who might otherwise be excluded.", "Incluye a alguien que podría quedarse fuera."),
        feel: c("I belong", "Yo pertenezco"),
        photos: [
          { alt: c("A model on the Cannes runway in a beaded sky blue gown with a flowing cape", "Una modelo en la pasarela de Cannes con un vestido celeste bordado y una capa vaporosa"), place: c("Cannes, 2026", "Cannes, 2026") },
          { alt: c("A smiling model in a royal blue sequinned gown with a veil and a jewelled headpiece in Los Angeles", "Modelo sonriente con un vestido azul rey de lentejuelas, velo y tocado de joyas en Los Ángeles"), place: c("Los Angeles, 2026", "Los Ángeles, 2026") },
          { alt: c("A model on the Cannes runway in a long blue satin coat", "Modelo en la pasarela de Cannes con un abrigo largo de satén azul"), place: c("Cannes, 2026", "Cannes, 2026") },
        ],
      },
      {
        title1: c("Open", "Abre"),
        title2: c("a door", "una puerta"),
        need: c("Opportunity", "Oportunidad"),
        body: c(
          "Give someone access to an opportunity, connection, resource or platform that could change the trajectory of their life.",
          "Dale a alguien acceso a una oportunidad, un contacto, un recurso o una plataforma que pueda cambiar el rumbo de su vida.",
        ),
        action: c("Create an opportunity you once wished someone had given you.", "Crea la oportunidad que un día quisiste que alguien te diera."),
        feel: c("I have possibilities", "Tengo posibilidades"),
        photos: [
          { alt: c("A model on the Cannes runway holding out the skirt of a golden satin gown", "Una modelo en la pasarela de Cannes abriendo la falda de un vestido de satén dorado"), place: c("Cannes, 2026", "Cannes, 2026") },
          { alt: c("A model in a pale yellow dinner jacket and black bow tie in Los Angeles", "Modelo con chaqueta de gala amarillo pálido y pajarita negra en Los Ángeles"), place: c("Los Angeles, 2026", "Los Ángeles, 2026") },
          { alt: c("A model on the Cannes runway in an embroidered ivory gown with a wide flowing cape", "Modelo en la pasarela de Cannes con un vestido marfil bordado y una capa amplia"), place: c("Cannes, 2026", "Cannes, 2026") },
        ],
      },
      {
        title1: c("Lift", "Sube"),
        title2: c("as you rise", "y ayuda a subir"),
        need: c("Elevation", "Elevación"),
        body: c(
          "Make the advancement of others part of your own definition of success. Let every door opened become the beginning of another person's opportunity.",
          "Haz que el avance de los demás sea parte de tu propia idea del éxito. Que cada puerta que se abre sea el comienzo de la oportunidad de otra persona.",
        ),
        action: c("Pass forward a kindness that helped you become who you are today.", "Pasa pa'lante una bondad que te ayudó a ser quien eres hoy."),
        feel: c("I can become someone else's possibility", "Puedo ser la posibilidad de alguien más"),
        photos: [
          { alt: c("A model on the Cannes runway in an orange and red embroidered outfit", "Una modelo en la pasarela de Cannes con un conjunto bordado naranja y rojo"), place: c("Cannes, 2026", "Cannes, 2026") },
          { alt: c("A model on the Cannes runway in a red gown of ruffles and roses", "Modelo en la pasarela de Cannes con un vestido rojo de volantes y rosas"), place: c("Cannes, 2026", "Cannes, 2026") },
          { alt: c("A model on the Cannes runway in a red jacket with jewelled lapels and shoulders", "Modelo en la pasarela de Cannes con una chaqueta roja de solapas y hombros de pedrería"), place: c("Cannes, 2026", "Cannes, 2026") },
        ],
      },
    ],
  },

  ripple: {
    title1: c("The recipient of kindness", "Quien recibe bondad"),
    title2: c("becomes a source of kindness", "se convierte en fuente de bondad"),
    body: c("The impact continues beyond the original act.", "El impacto va más allá del primer gesto."),
  },

  pledge: {
    title1: c("Made to", "Hecho a"),
    title2: c("measure", "medida"),
    lede: c(
      "Pull the tape to choose how many acts of kindness you'll do this season, and we'll sew your name on the label.",
      "Estira la cinta para elegir cuántos actos de bondad harás esta temporada, y coseremos tu nombre en la etiqueta.",
    ),
    modeLabel: c("Who is pledging?", "¿Quién promete?"),
    company: c("My company or group", "Mi empresa o grupo"),
    person: c("Just me", "Solo yo"),
    howMany: c("How many acts of kindness?", "¿Cuántos actos de bondad?"),
    exact: c("Or type your own number", "O escribe tu propio número"),
    teamHint: c("Count everyone on your team. Ten people doing ten kind things each makes one hundred.", "Cuenta a todo tu equipo. Diez personas con diez gestos cada una suman cien."),
    personHint: c("Eleven is our number, after the 11.11 kindness moment.", "El once es nuestro número, por el momento de bondad del 11.11."),
    companyName: c("Company or brand name", "Nombre de la empresa o marca"),
    website: c("Website", "Sitio web"),
    role: c("What you do in fashion", "Qué haces en la moda"),
    rolePick: c("Choose one", "Elige una opción"),
    first: c("First name", "Nombre"),
    last: c("Last name", "Apellido"),
    email: c("Email", "Correo electrónico"),
    country: c("Country", "País"),
    countryPick: c("Choose your country", "Elige tu país"),
    shared: c(
      "LA Fashion Closet can see the names, companies, countries and numbers pledged here. They'll only see your email if you tick this:",
      "LA Fashion Closet puede ver los nombres, empresas, países y números prometidos aquí. Solo verá tu correo si marcas esto:",
    ),
    contactOk: c("LA Fashion Closet may email me about fashion and kindness", "LA Fashion Closet puede escribirme sobre moda y bondad"),
    terms: c("I agree to the", "Acepto los"),
    termsLink: c("terms", "términos"),
    and: c("and", "y"),
    privacyLink: c("privacy policy", "la política de privacidad"),
    sending: c("Sewing your label…", "Cosiendo tu etiqueta…"),
    // {n} is the number
    submit: c("Pledge {n} acts of kindness", "Prometer {n} actos de bondad"),
    submitOne: c("Pledge one act of kindness", "Prometer un acto de bondad"),
    needRole: c("Please tell us what you do in fashion.", "Cuéntanos qué haces en la moda."),
    needTerms: c("Please agree to the terms to continue.", "Acepta los términos para continuar."),
    error: c("That didn't go through. Please try again in a moment.", "No se pudo enviar. Inténtalo de nuevo en un momento."),
    max: c("The most one person can pledge here is {n}.", "Lo máximo que puede prometer una persona aquí es {n}."),
    doneTitle: c("Your name is on the label", "Tu nombre está en la etiqueta"),
    doneBody: c("Thank you for making kindness fashionable. Save your label, post it, and pass it to three people in fashion.", "Gracias por poner de moda la bondad. Guarda tu etiqueta, publícala y pásala a tres personas de la moda."),
    doneReview: c("Because it's such a big pledge, our team will be in touch before it appears in the totals.", "Como es una promesa tan grande, nuestro equipo te contactará antes de que aparezca en los totales."),
    doneEmail: c("We've also emailed you a link, so you can come back and see your pledge any time.", "También te enviamos un enlace por correo para que veas tu promesa cuando quieras."),
    save: c("Save my label", "Guardar mi etiqueta"),
    again: c("Make another pledge", "Hacer otra promesa"),
  },

  roles: {
    designer: c("Designer or fashion house", "Diseño o casa de moda"),
    retail: c("Shop, brand or retailer", "Tienda, marca o comercio"),
    model: c("Model", "Modelaje"),
    agency: c("Agency", "Agencia"),
    beauty: c("Hair, make-up or styling", "Peinado, maquillaje o estilismo"),
    "photo-press": c("Photography, film or press", "Fotografía, cine o prensa"),
    show: c("Show production", "Producción de desfiles"),
    student: c("Student or school", "Estudiante o escuela"),
    other: c("Something else", "Otra cosa"),
  } satisfies Record<Role, Copy>,

  label: {
    by: c("Made with kindness by", "Hecho con bondad por"),
    yours: c("Your name here", "Tu nombre aquí"),
    acts: c("acts of kindness", "actos de bondad"),
    act: c("act of kindness", "acto de bondad"),
    foot: c("Kindness is fashionable", "La bondad está de moda"),
    with: c("in collaboration with", "en colaboración con"),
    alt: c("Your care label", "Tu etiqueta"),
  },

  row: {
    title1: c("The front row", "La primera fila"),
    title2: c("is open", "está abierta"),
    body: c("The companies that pledge sit here, where everyone can see them.", "Las empresas que prometen se sientan aquí, donde todos las ven."),
    reserved: c("Reserved", "Reservado"),
    forYou: c("for you", "para ti"),
    cta: c("Take your seat", "Toma tu asiento"),
    mine: c("Yours", "Tuya"),
    keep: c("Pledge to keep it", "Promete y es tuya"),
  },

  together: {
    title: c("Who we are", "Quiénes somos"),
    lafc: c(
      "LA Fashion Closet was founded in 2018 by Shagun Gupta and brings designers from around the world to runways in Los Angeles, Cannes, Paris, Milan, Zurich and New Delhi.",
      "LA Fashion Closet nació en 2018 de la mano de Shagun Gupta y lleva a diseñadores de todo el mundo a pasarelas en Los Ángeles, Cannes, París, Milán, Zúrich y Nueva Delhi.",
    ),
    kf: c(
      "Kindness Forward is the nonprofit movement behind Global Kindness Season, which invites people in 200 countries to pass kindness forward until 31 January 2027.",
      "Kindness Forward es el movimiento sin fines de lucro detrás de la Temporada Global de la Bondad, que invita a personas de 200 países a pasar la bondad hasta el 31 de enero de 2027.",
    ),
    quote: c("When women support women, amazing things happen.", "Cuando las mujeres apoyan a las mujeres, pasan cosas increíbles."),
    quoteBy: c("LA Fashion Closet's motto", "El lema de LA Fashion Closet"),
    press: c("Read the press release", "Lee el comunicado"),
    visit: c("Visit LA Fashion Closet", "Visita LA Fashion Closet"),
    photoCredit: c("Photos courtesy of LA Fashion Closet", "Fotos cortesía de LA Fashion Closet"),
  },

  share: {
    title1: c("Now pass it to", "Ahora pásalo a"),
    title2: c("three people in fashion", "tres personas de la moda"),
    text: c(
      "Kindness is fashionable. I'm passing this to three people in fashion: make your pledge with Kindness Forward and LA Fashion Closet.",
      "La bondad está de moda. Se lo paso a tres personas de la moda: haz tu promesa con Kindness Forward y LA Fashion Closet.",
    ),
    copy: c("Copy the link", "Copiar el enlace"),
    copied: c("Link copied", "Enlace copiado"),
    follow: c("Follow us and tag us in your post", "Síguenos y etiquétanos en tu publicación"),
  },
};

type Resolved<T> = T extends Copy ? string : T extends readonly (infer U)[] ? Resolved<U>[] : T extends object ? { [K in keyof T]: Resolved<T[K]> } : T;

const isCopy = (v: unknown): v is Copy => !!v && typeof v === "object" && typeof (v as Copy).en === "string" && typeof (v as Copy).es === "string";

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

export type FashionCopy = Resolved<typeof copy>;

export function useFashionCopy(): FashionCopy & { locale: string; es: boolean } {
  const { lang } = useLanguage();
  const es = lang === "es";
  return useMemo(() => ({ ...resolve(copy, es), locale: es ? "es-PR" : "en-US", es }), [es]);
}
