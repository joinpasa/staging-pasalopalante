import { useMemo } from "react";
import { useLanguage } from "@shared/contexts/LanguageContext";

/**
 * Copy for the "act" pages of the Dec 2026 redesign (local only): the pledge flow (/commit), sharing an act (/share,
 * /share/thanks/:id), the invite page (/wave), /join, the legal pages and the 404. English and Spanish per string,
 * read with `useActCopy`; every other language falls back to English until these move into the locale files (the
 * same approach as components/home/copy.ts). Form labels still come from the shared translation keys, so every
 * language keeps its labels.
 *
 * Wording rules: no exclamation marks, no all caps, "more than 1.1 million pledges, recognised by Official World
 * Record" (never "acts" for the 2025 record), countries are "invited", the hashtag is #PassKindnessForward.
 */
type Copy = { en: string; es: string };
const c = (en: string, es: string): Copy => ({ en, es });

export const actCopy = {
  season: c("Global Kindness Season, 1 November to 31 January", "Global Kindness Season, del 1 de noviembre al 31 de enero"),
  counter: {
    label: c("acts of kindness pledged so far", "actos de bondad prometidos hasta ahora"),
    goal: c("Our goal is 1 billion", "Nuestra meta es mil millones"),
    live: c("Live count from the pledge register", "Conteo en vivo del registro de promesas"),
  },
  commit: {
    line1: c("Make your", "Haz tu"),
    giant: c("pledge", "promesa"),
    lede: c(
      "Someone near you could have a better day because of you. It takes three quick steps, about a minute, and no money at all.",
      "Alguien cerca de ti podría tener un mejor día gracias a ti. Son tres pasos rápidos, como un minuto, y no necesitas dinero.",
    ),
    photoAlt: c("A woman laughing as she carries a bowl of food to share", "Una mujer riendo mientras lleva un plato de comida para compartir"),
    shareInstead: c("Rather tell us about something kind you did?", "¿Prefieres contarnos algo bueno que hiciste?"),
    shareInsteadCta: c("Share an act", "Comparte un acto"),
  },
  steps: {
    labels: [c("Choose", "Elige"), c("About you", "Tus datos"), c("Confirm", "Confirma")],
    of: c("Step {n} of 3", "Paso {n} de 3"),
    next: c("Next", "Siguiente"),
    back: c("Back", "Atrás"),
    chooseTitle: c("How will you take part?", "¿Cómo vas a participar?"),
    chooseBody: c(
      "Pledge on your own, or make one pledge for a whole school, company or community.",
      "Promete por tu cuenta, o haz una sola promesa por toda una escuela, empresa o comunidad.",
    ),
    me: c("Just me", "Solo yo"),
    meNote: c("Your own acts of kindness", "Tus propios actos de bondad"),
    group: c("My group", "Mi grupo"),
    groupNote: c("A school, company or community", "Una escuela, empresa o comunidad"),
    roleTitle: c("How do you want to help?", "¿Cómo quieres ayudar?"),
    roleNote: c("Optional. Pick the one that fits you best.", "Opcional. Elige la que mejor te describa."),
    orgTypeTitle: c("What kind of group do you lead?", "¿Qué tipo de grupo lideras?"),
    countTitle: c("How many acts will your group pledge?", "¿Cuántos actos promete tu grupo?"),
    aboutTitle: c("Tell us who you are", "Cuéntanos quién eres"),
    aboutGroupTitle: c("Tell us about your group", "Cuéntanos de tu grupo"),
    aboutBody: c(
      "We'll email you a link to your dashboard, where you can track your acts and your streaks.",
      "Te enviaremos un enlace a tu panel, donde podrás seguir tus actos y tus rachas.",
    ),
    emailHint: c("Track your kindness and your streaks", "Lleva el registro de tu bondad y tus rachas"),
    confirmTitle: c("Ready to pledge?", "¿Listo para prometer?"),
    confirmBody: c("Here's your pledge. If it looks right, send it into the wave.", "Esta es tu promesa. Si todo está bien, súmala a la ola."),
    cardEyebrow: c("Pledge for Global Kindness Season", "Promesa para Global Kindness Season"),
    cardMe: c("pledges to pass kindness forward this season", "promete pasar la bondad pa'lante esta temporada"),
    cardGroup: c("pledges {n} acts of kindness this season", "promete {n} actos de bondad esta temporada"),
    cardRole: c("Taking part as", "Participa como"),
    cardFrom: c("from {country}", "desde {country}"),
    edit: c("Edit", "Editar"),
  },
  sent: {
    eyebrow: c("Pledge received", "Promesa recibida"),
    stageLine1: c("From all of us,", "De parte de todos,"),
    stageGiant: c("thank you", "gracias"),
    line1: c("Your pledge just", "Tu promesa ya es"),
    line2: c("joined the wave", "parte de la ola"),
    body: c(
      "Thank you. Somewhere, someone is about to have a better day because of you.",
      "Gracias. En algún lugar, alguien está por tener un mejor día gracias a ti.",
    ),
    inboxTitle: c("Check your inbox", "Revisa tu correo"),
    nextTitle: c("Now pass it on", "Ahora pásalo pa'lante"),
    followTitle: c("Follow and share", "Sigue y comparte"),
    followBody: c("Follow the movement and share our posts with the people you love.", "Sigue el movimiento y comparte nuestras publicaciones con la gente que quieres."),
    tagTitle: c("Tag 3 friends", "Etiqueta a 3 amigos"),
    tagBody: c("Send your pledge to three people and ask them to pledge too.", "Envía tu promesa a tres personas e invítalas a prometer también."),
    tagText: c(
      "I just pledged to pass kindness forward this Global Kindness Season. Join me, and tag 3 friends. #PassKindnessForward",
      "Acabo de prometer pasar la bondad pa'lante esta Global Kindness Season. Súmate y etiqueta a 3 amigos. #PassKindnessForward",
    ),
    copy: c("Copy link", "Copiar enlace"),
    copied: c("Link copied", "Enlace copiado"),
    actTitle: c("Share your first act", "Comparte tu primer acto"),
    actBody: c("Done something kind already? Add it to the wave in thirty seconds.", "¿Ya hiciste algo bueno? Súmalo a la ola en treinta segundos."),
    actCta: c("Share an act", "Comparte un acto"),
    waysCta: c("See the four ways to take part", "Mira las cuatro formas de participar"),
    photoAlt: c("Two women holding each other in a long, happy hug", "Dos mujeres abrazadas en un abrazo largo y feliz"),
  },
  roles: {
    line1: c("Ready to do more", "¿Listo para hacer más"),
    line2: c("than pledge?", "que prometer?"),
  },
  get: {
    line1: c("We've built the infrastructure.", "Construimos la infraestructura."),
    line2: c("You bring the people.", "Tú traes a las personas."),
  },
  share: {
    line1: c("Tell us about", "Cuéntanos de"),
    line2: c("one kind moment", "un momento bondadoso"),
    body: c(
      "Something you gave, received or saw. It takes about thirty seconds, and it joins the global wave.",
      "Algo que diste, recibiste o viste. Toma como treinta segundos, y se suma a la ola global.",
    ),
    modes: [c("You gave", "Diste"), c("You received", "Recibiste"), c("You saw it", "Lo viste")],
    /** the stage reads "Kindness given / received / seen", following the mode picked in the form */
    stageLine1: c("Kindness", "Bondad"),
    stageWords: [c("given", "dada"), c("received", "recibida"), c("seen", "vista")],
    home: c("Kindness Forward home", "Inicio de Kindness Forward"),
    close: c("Close and go back", "Cerrar y volver"),
    altGave: c("One hand passing a Pásalo Pa'lante kindness card to another", "Una mano pasando una tarjeta de bondad de Pásalo Pa'lante a otra"),
    altReceived: c("A woman smiling as she holds the kindness card she was given", "Una mujer sonriendo con la tarjeta de bondad que recibió"),
    altSaw: c("Two friends sharing a hug", "Dos amigas compartiendo un abrazo"),
  },
  thanks: {
    line1: c("Thanks for adding", "Gracias por sumar"),
    line2: c("to the wave", "a la ola"),
    passOn: c("Now pass it on to 3 people", "Ahora pásalo a 3 personas"),
    missing: c(
      "We couldn't load this act just now, but your link still invites people into the wave.",
      "No pudimos cargar este acto ahora, pero tu enlace sigue invitando a la gente a la ola.",
    ),
    another: c("Share another act", "Comparte otro acto"),
    claim: c("Want to track your impact? Claim your profile", "¿Quieres seguir tu impacto? Reclama tu perfil"),
    profile: c("View your profile", "Ver tu perfil"),
    furtherLine1: c("Go further and", "Ve más allá y"),
    furtherLine2: c("get involved", "involúcrate"),
    furtherBody: c(
      "Be a core part of the journey to 1 billion acts of kindness, with 195 countries invited.",
      "Sé parte central del camino a mil millones de actos de bondad, con 195 países invitados.",
    ),
    schoolTitle: c("Bring it to your school or workplace", "Llévalo a tu escuela o trabajo"),
    schoolBody: c("Organize kindness within your own community.", "Organiza la bondad dentro de tu comunidad."),
    schoolCta: c("Learn more", "Más información"),
    ambTitle: c("Become an ambassador", "Hazte embajador"),
    ambBody: c("Lead the movement in your city.", "Lidera el movimiento en tu ciudad."),
    ambCta: c("Apply now", "Aplica ahora"),
  },
  wave: {
    invited: c("You're invited to join", "Te invitamos a sumarte"),
    invitedBy: c("{name} invites you to join", "{name} te invita a sumarte"),
    line2: c("the wave of", "a la ola de"),
    line2Tag: c("kindness", "bondad"),
    intro: c(
      "Someone, somewhere, did, received or saw an act of kindness and shared it with the world. Now it's your turn to add to the ripple.",
      "Alguien, en algún lugar, hizo, recibió o vio un acto de bondad y lo compartió con el mundo. Ahora te toca sumar a la onda.",
    ),
    invitedIntro: c(
      "{name} is part of Pásalo Pa'lante, a global movement of people passing kindness forward, one act at a time. They thought of you. Add your name, pledge an act of kindness, and keep the wave moving.",
      "{name} es parte de Pásalo Pa'lante, un movimiento global de personas que pasan la bondad pa'lante, un acto a la vez. Pensó en ti. Suma tu nombre, promete un acto de bondad y mantén la ola en movimiento.",
    ),
    next: c("Your next step", "Tu próximo paso"),
    nextTitle: c("Pledge an act of kindness", "Promete un acto de bondad"),
    nextBody: c(
      "One kind act can make someone's day, and it can lift yours too. Choose one, or many, for this Global Kindness Season.",
      "Un acto de bondad puede alegrarle el día a alguien, y a ti también. Elige uno, o muchos, para esta Global Kindness Season.",
    ),
    orShare: c("Or share your own act of kindness", "O comparte tu propio acto de bondad"),
    shareCta: c("Share an act now", "Comparte un acto ahora"),
  },
  join: {
    line1: c("How to join", "Cómo sumarte a"),
    line2: c("1 billion acts", "mil millones"),
    line3: c("of kindness", "de actos de bondad"),
    intro: c(
      "Kindness Forward is the global movement behind the drive to 1 billion acts of kindness, born from Pásalo Pa'lante in Puerto Rico. Both are initiatives of Te Amo PR.",
      "Kindness Forward es el movimiento global detrás de la meta de mil millones de actos de bondad, nacido de Pásalo Pa'lante en Puerto Rico. Ambos son iniciativas de Te Amo PR.",
    ),
    pledgeCta: c("Make your pledge now", "Haz tu promesa ahora"),
    leadCta: c("Want to lead? Become an ambassador", "¿Quieres liderar? Hazte embajador"),
    stepsLine1: c("Three steps,", "Tres pasos,"),
    stepsLine2: c("no cost", "sin costo"),
    faqLine1: c("Questions", "Preguntas"),
    faqLine2: c("people ask us", "que nos hacen"),
  },
  legal: {
    contents: c("On this page", "En esta página"),
    top: c("Back to the top", "Volver arriba"),
    questions: c("Questions about this page?", "¿Preguntas sobre esta página?"),
    write: c("Write to us at", "Escríbenos a"),
  },
  notFound: {
    line1: c("Looks like this page", "Parece que esta página"),
    line2: c("passed itself forward", "se pasó pa'lante"),
    body: c(
      "We couldn't find what you were looking for. The link may be old, or the page may have moved. The good news is that your pledge is still exactly where it should be.",
      "No encontramos lo que buscabas. El enlace puede ser viejo, o la página se mudó. La buena noticia es que tu promesa sigue justo donde debe estar.",
    ),
    pledge: c("Make your pledge", "Haz tu promesa"),
    home: c("Back to the homepage", "Volver al inicio"),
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

export type ActCopy = Resolved<typeof actCopy>;

/** The act pages' copy in the visitor's language (Spanish or English; others fall back to English). */
export function useActCopy(): ActCopy {
  const { lang } = useLanguage();
  return useMemo(() => resolve(actCopy, lang === "es"), [lang]);
}

/** True when the visitor reads English or Spanish, the two languages this copy is written in. */
export function useCurated(): boolean {
  const { lang } = useLanguage();
  return lang === "en" || lang === "es";
}

/** House rule: no exclamation marks. For older shared strings shown on these pages ("Thank you for committing!"). */
export function noBang(s: string): string {
  return s.replace(/¡/g, "").replace(/!+/g, ".").replace(/\.{2,}/g, ".").replace(/\.\s*$/, ".").trim();
}

/** "Title Case Words" from older strings into sentence case, keeping proper nouns we know about. */
export function sentence(s: string): string {
  // names keep their capitals; everything else after the first word goes lower case
  const names = /(Pass Kindness Forward|Kindness Forward|Global Kindness Season|Temporada Global de la Bondad|Pásalo Pa'lante|Te Amo PR|Puerto Rico|NGOs?|ONGs?)/;
  let first = true;
  return s
    .split(names)
    .map((part, i) => {
      if (i % 2 === 1) {
        first = false;
        return part;
      }
      return part.replace(/\p{L}[\p{L}'’-]*/gu, (w) => {
        if (first) {
          first = false;
          return w;
        }
        return w.toLowerCase();
      });
    })
    .join("");
}

export function localeFor(lang: string): string {
  return lang === "es" ? "es-PR" : "en-US";
}
