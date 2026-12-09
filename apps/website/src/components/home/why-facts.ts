/**
 * FIGURES AND LINKS FOR THE "WHY" STORY (homepage, right after the hero). Fill these in here and nowhere else.
 *
 * Checked by the team on 9 Dec 2026: use the exact wording, and keep each source note (a short "who, when" plus the
 * link to the page the number comes from). A fact with an empty `figure` is simply not shown, so a number can be
 * taken out by blanking it without touching the layout code.
 *
 * Each sentence is split in three so the number can be set large: `pre` (words before the number, often empty),
 * `figure` (the number itself) and `rest` (the words after it). Read together they must give the checked sentence.
 */

export type Words = { pre?: string; figure: string; rest: string };
export type WhyFact = { en: Words; es: Words; source: string; sourceEs?: string; url: string };

export const WHY_FACTS: Record<"connected" | "loneliness" | "wars" | "displaced" | "poverty", WhyFact> = {
  // "6.3 billion people are online today."
  connected: {
    en: { figure: "6.3 billion", rest: "people are online today." },
    es: { pre: "Hoy,", figure: "6,300 millones", rest: "de personas están conectadas a internet." },
    source: "ITU Facts and Figures 2026",
    sourceEs: "UIT, Facts and Figures 2026",
    url: "https://www.itu.int/en/mediacentre/Pages/PR-2026-11-03-Facts-and-Figures.aspx",
  },
  // "1 in 6 people worldwide is affected by loneliness."
  loneliness: {
    en: { figure: "1 in 6", rest: "people worldwide is affected by loneliness." },
    es: { figure: "1 de cada 6", rest: "personas en el mundo vive la soledad." },
    source: "WHO, 30 June 2025",
    sourceEs: "OMS, 30 de junio de 2025",
    url: "https://who.int/news/item/30-06-2025-social-connection-linked-to-improved-heath-and-reduced-risk-of-early-death",
  },
  // "65 armed conflicts involving states in 2025, the most on record."
  wars: {
    en: { figure: "65", rest: "armed conflicts involving states in 2025, the most on record." },
    es: { figure: "65", rest: "conflictos armados con Estados involucrados en 2025, la cifra más alta registrada." },
    source: "Uppsala Conflict Data Program, June 2026",
    sourceEs: "Uppsala Conflict Data Program, junio de 2026",
    url: "https://www.uu.se/en/press/press-releases/2026/2026-06-09-ucdp-record-number-of-conflicts-between-states",
  },
  // "Nearly 118 million people forced from their homes." (shown on the same beat as the wars)
  displaced: {
    en: { pre: "Nearly", figure: "118 million", rest: "people forced from their homes." },
    es: { pre: "Casi", figure: "118 millones", rest: "de personas desplazadas de sus hogares." },
    source: "UNHCR Global Trends 2026",
    sourceEs: "ACNUR, Global Trends 2026",
    url: "https://www.unhcr.org/global-trends",
  },
  // "3.7 billion people live on less than $8.30 a day."
  poverty: {
    en: { figure: "3.7 billion", rest: "people live on less than $8.30 a day." },
    es: { figure: "3,700 millones", rest: "de personas viven con menos de 8,30 dólares al día." },
    source: "World Bank, October 2026",
    sourceEs: "Banco Mundial, octubre de 2026",
    url: "https://www.worldbank.org/en/news/press-release/2026/10/26/more-and-better-jobs-key-to-putting-poverty-reduction-back-on-track",
  },
};

/**
 * The New York City video on Instagram (Chin, 8 Dec: "put a link to the Instagram video there from New York City").
 * STILL TO COME: leave it empty and the link stays hidden. Paste the full post address, e.g.
 * "https://www.instagram.com/reel/XXXXXXXXXXX/".
 */
export const NYC_VIDEO_URL = "https://www.instagram.com/p/DesCQ81TgL2/";
