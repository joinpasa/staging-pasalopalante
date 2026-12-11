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

  looks: {
    title: c("This season's looks", "Los looks de esta temporada"),
    look: c("Look", "Look"),
    list: [
      {
        where: c("Backstage", "Detrás del telón"),
        title: c("Thank the people nobody sees", "Da las gracias a quienes nadie ve"),
        body: c(
          "Dressers, seamstresses, runners and drivers make every show happen. Learn someone's name today and thank them in front of everyone.",
          "Quienes visten, cosen, corren y conducen hacen posible cada desfile. Apréndete hoy el nombre de alguien y dale las gracias delante de todos.",
        ),
        alt: c("A model in a bright pink ball gown in front of a grand staircase in Los Angeles", "Una modelo con un vestido de gala rosa intenso ante una gran escalera en Los Ángeles"),
        place: c("Los Angeles, 2026", "Los Ángeles, 2026"),
      },
      {
        where: c("In the studio", "En el taller"),
        title: c("Open the door for someone new", "Abre la puerta a alguien nuevo"),
        body: c(
          "Give a student or a young designer an hour of your time, the roll of fabric you won't use, or an introduction they could never get alone.",
          "Regálale a un estudiante o a un diseñador joven una hora de tu tiempo, el rollo de tela que no usarás o un contacto que no conseguiría por su cuenta.",
        ),
        alt: c("A model on the Cannes runway holding out the skirt of a golden satin gown", "Una modelo en la pasarela de Cannes abriendo la falda de un vestido de satén dorado"),
        place: c("Cannes, 2026", "Cannes, 2026"),
      },
      {
        where: c("On the runway", "En la pasarela"),
        title: c("Let everyone see themselves", "Que todos puedan verse"),
        body: c(
          "Cast every age, size, shade and ability, so that someone watching at home feels beautiful for the first time.",
          "Elige todas las edades, tallas, tonos de piel y capacidades, para que alguien que mira desde casa se sienta bien consigo por primera vez.",
        ),
        alt: c("A model on the Cannes runway in a beaded sky blue gown with a flowing cape", "Una modelo en la pasarela de Cannes con un vestido celeste bordado y una capa vaporosa"),
        place: c("Cannes, 2026", "Cannes, 2026"),
      },
      {
        where: c("After the show", "Después del desfile"),
        title: c("Let the clothes keep giving", "Que la ropa siga dando"),
        body: c(
          "The samples you no longer need could be what someone wears to a job interview, a graduation or a wedding.",
          "Las muestras que ya no necesitas pueden ser lo que alguien se ponga para una entrevista de trabajo, una graduación o una boda.",
        ),
        alt: c("A model on the Cannes runway in an orange and red embroidered outfit", "Una modelo en la pasarela de Cannes con un conjunto bordado naranja y rojo"),
        place: c("Cannes, 2026", "Cannes, 2026"),
      },
    ],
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
    care: [
      c("Wash away harsh words", "Lava las palabras duras"),
      c("Never bleach out our differences", "Nunca destiñas nuestras diferencias"),
      c("Smooth things over gently", "Plancha las cosas con cariño"),
      c("Goes around, comes around", "Todo lo que das, da la vuelta"),
    ],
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
  },

  together: {
    title1: c("Why we're doing", "Por qué hacemos"),
    title2: c("this together", "esto juntos"),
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
    photoAlt: c("Two models in bright floral dresses walking the Cannes runway hand in hand and smiling", "Dos modelos con vestidos de flores de colores caminan de la mano y sonríen en la pasarela de Cannes"),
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
