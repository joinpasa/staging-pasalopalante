// 2025 Pásalo Pa'lante press coverage (campaign period Nov 7–11, 2025),
// sourced from the team's "Publicity & Earned Media Report". Shown on
// /media, which is served on both pasalopalante.com and
// passkindnessforward.com (same build — see apps/website/index.html's
// per-hostname gtag note) since Pass Kindness Forward shares this record
// too, even though the coverage itself is Puerto Rico–specific.
//
// Several links have no real headline in the source report — "title" is
// left undefined for those rather than inventing one; the page shows just
// the outlet/platform in that case. Not exhaustive: the report itself
// notes other clips, reposts, and international pickup aren't included.
//
// Live content now comes from the PKF_Media Google Sheet (see
// apps-script/pkf-media and hooks/useMediaCoverage.ts). These lists are
// only the /media fallback if that read fails — edit the sheet, not this.

export type MediaLinkType =
  | "article"
  | "youtube"
  | "facebook"
  | "instagram"
  | "x"
  | "linkedin"
  | "spotify";

export interface LocalizedText {
  en: string;
  es: string;
}

export interface MediaItem {
  outlet: string;
  title?: string;
  note?: string;
  /** Short editorial summary (our own copy, not a quote from the outlet) —
   * only used by the Digital News & Press cards' Buttah-style layout. */
  description?: LocalizedText;
  url: string;
  type: MediaLinkType;
  /** Social-share preview image, supplied directly by the team — this
   * environment has no outbound internet access to fetch og:image tags
   * itself, so these are hand-sourced rather than scraped. */
  imageUrl?: string;
  /** The event or story this item belongs to (sheet columns O/P). /media
   * groups Articles and Digital Press by it; items without one show under
   * "More coverage". */
  event?: LocalizedText;
}

// Event labels used by the fallback lists below. The live page reads the
// same wording from the PKF_Media sheet's Event / Event ES columns.
export const MEDIA_EVENTS = {
  worldMeditationDay: { en: "United Nations World Meditation Day", es: "Día Mundial de la Meditación de las Naciones Unidas" },
  heartfulness: { en: "Heartfulness joins", es: "Heartfulness se une" },
  mohanji: { en: "Mohanji Foundation joins", es: "Mohanji Foundation se une" },
  lovePeaceHarmony: { en: "Love Peace Harmony Foundation joins", es: "Love Peace Harmony Foundation se une" },
  pauseForLove: { en: "11/11: Pause for Love", es: "11/11: una pausa por amor" },
  yogaVidya: { en: "Yoga Vidya pledges 11 million acts", es: "Yoga Vidya promete 11 millones de actos" },
  laFashionCloset: { en: "LA Fashion Closet: kindness is fashionable", es: "LA Fashion Closet: la bondad está de moda" },
  shrm: { en: "SHRM workplace kindness challenge", es: "Reto de bondad en el trabajo con SHRM" },
  seasonLaunch: { en: "Global Kindness Season launch", es: "Lanzamiento de la Temporada Global de la Bondad" },
  jaNetwork: { en: "JA network joins", es: "La red de JA se une" },
  laTribune: { en: "Los Angeles Tribune, media partner", es: "Los Angeles Tribune, aliado de medios" },
  record2025: { en: "Pásalo Pa'lante 2025 world record", es: "Récord mundial de Pásalo Pa'lante 2025" },
} satisfies Record<string, LocalizedText>;

/** What /media shows on an event's chapter opener: when it happened, a short form for the event list, and a colour. */
export interface MediaEventInfo {
  /** the date or dates in full, for the chapter opener */
  when: LocalizedText;
  /** a short form for the event list */
  short: LocalizedText;
  /** a line under the date, e.g. when the season was announced */
  note?: LocalizedText;
  /** the season itself: shown first, as the big top banner */
  season?: boolean;
  /** the opener's colour field (navy type sits on it, so keep it bright) */
  colour?: string;
}

/**
 * Dates for the events in the PKF_Media sheet's Event column, keyed by the English label exactly as the sheet (and
 * MEDIA_EVENTS) writes it. The sheet has no date column, so they live here: press releases from their publication date
 * on EIN Presswire or GlobeNewswire (D:/PKF/press-pickups/press_registry), events from the day they happened. Keep the
 * sheet's Sort Order in step (season first, then newest first); an event added to the sheet without a line here
 * simply shows no date.
 */
export const MEDIA_EVENT_INFO: Record<string, MediaEventInfo> = {
  [MEDIA_EVENTS.seasonLaunch.en]: {
    when: { en: "1 November 2026 to 31 January 2027", es: "Del 1 de noviembre de 2026 al 31 de enero de 2027" },
    short: { en: "Nov 2026 to Jan 2027", es: "Nov. 2026 a ene. 2027" },
    note: { en: "Announced in October 2026", es: "Anunciada en octubre de 2026" },
    season: true,
    colour: "#00a3e0",
  },
  [MEDIA_EVENTS.worldMeditationDay.en]: {
    when: { en: "21 December 2026", es: "21 de diciembre de 2026" },
    short: { en: "21 Dec 2026", es: "21 dic. 2026" },
    colour: "#f37023",
  },
  [MEDIA_EVENTS.heartfulness.en]: {
    when: { en: "21 December 2026", es: "21 de diciembre de 2026" },
    short: { en: "21 Dec 2026", es: "21 dic. 2026" },
    colour: "#fdb813",
  },
  [MEDIA_EVENTS.mohanji.en]: {
    when: { en: "21 December 2026", es: "21 de diciembre de 2026" },
    short: { en: "21 Dec 2026", es: "21 dic. 2026" },
    colour: "#39b54a",
  },
  [MEDIA_EVENTS.lovePeaceHarmony.en]: {
    when: { en: "5 December 2026", es: "5 de diciembre de 2026" },
    short: { en: "5 Dec 2026", es: "5 dic. 2026" },
    colour: "#00a3e0",
  },
  [MEDIA_EVENTS.pauseForLove.en]: {
    when: { en: "11 November 2026", es: "11 de noviembre de 2026" },
    short: { en: "11 Nov 2026", es: "11 nov. 2026" },
    colour: "#f37023",
  },
  [MEDIA_EVENTS.yogaVidya.en]: {
    when: { en: "1 November 2026", es: "1 de noviembre de 2026" },
    short: { en: "1 Nov 2026", es: "1 nov. 2026" },
    colour: "#fdb813",
  },
  [MEDIA_EVENTS.laFashionCloset.en]: {
    when: { en: "1 November 2026", es: "1 de noviembre de 2026" },
    short: { en: "1 Nov 2026", es: "1 nov. 2026" },
    colour: "#39b54a",
  },
  [MEDIA_EVENTS.shrm.en]: {
    when: { en: "31 October 2026", es: "31 de octubre de 2026" },
    short: { en: "31 Oct 2026", es: "31 oct. 2026" },
    colour: "#00a3e0",
  },
  // OneJA's page carries no date of its own, only the season it joins
  [MEDIA_EVENTS.jaNetwork.en]: {
    when: { en: "Global Kindness Season 2026", es: "Global Kindness Season 2026" },
    short: { en: "2026", es: "2026" },
    colour: "#fdb813",
  },
  [MEDIA_EVENTS.laTribune.en]: {
    when: { en: "19 August 2026", es: "19 de agosto de 2026" },
    short: { en: "19 Aug 2026", es: "19 ago. 2026" },
    colour: "#39b54a",
  },
  [MEDIA_EVENTS.record2025.en]: {
    when: { en: "7 to 11 November 2025", es: "Del 7 al 11 de noviembre de 2025" },
    short: { en: "Nov 2025", es: "Nov. 2025" },
    colour: "#ff6f61",
  },
};

// News articles. The 2026 Global Kindness Season launch release (GlobeNewswire,
// October 2026) was picked up with the same headline everywhere, so those
// cards show the outlet logo, headline and domain without a per-card summary.
// /media groups every article by its `event`.
export const articles: MediaItem[] = [
  // 2026 coverage added 2 Dec 2026 (Argie's list), in the team's order (7 Dec): Global Kindness Season first, then
  // the other events newest first. On the live page the order follows the sheet's Sort Order the same way.
  {
    outlet: "Correio Braziliense",
    title: "Crônica da Revista: Começa hoje a Temporada Global de Gentileza",
    url: "https://www.correiobraziliense.com.br/revista-do-correio/2026/11/7528368-cronica-da-revista-comeca-hoje-a-temporada-global-de-gentileza.html",
    type: "article",
    imageUrl: "https://midias.correiobraziliense.com.br/_midias/jpg/2026/10/29/675x450/1_rev-0111-maria-paula-68097268.jpg",
    event: MEDIA_EVENTS.seasonLaunch,
  },
  {
    outlet: "Business Times Journal",
    title: "Pass Kindness Forward Calls the World to Pass Over 1 Billion Acts of Kindness Forward From November 2026 to January 2027",
    url: "https://www.businesstimesjournal.com/article/953174575-pass-kindness-forward-calls-the-world-to-pass-over-1-billion-acts-of-kindness-forward-from-november-2026-to-january-2027",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1237580/what-if-kindness-went-viral.jpeg",
    event: MEDIA_EVENTS.seasonLaunch,
  },
  {
    outlet: "AP News",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://apnews.com/press-release/globenewswire-mobile/press-release-64188d83a9632e258dcca86c4dd37fd5",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/ap-news.webp",
  },
  {
    outlet: "Yahoo Finance",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://finance.yahoo.com/media-advertising/articles/kindness-forward-launches-global-kindness-120000728.html",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/yahoo-finance.webp",
  },
  {
    outlet: "Business Insider",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://markets.businessinsider.com/news/stocks/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness-1036616317",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/business-insider.webp",
  },
  {
    outlet: "Benzinga",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://www.benzinga.com/pressreleases/26/10/g62295537/kindness-forward-launches-global-kindness-season-calling-195-countries-inspire-one-billion-acts-kind",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/benzinga.webp",
  },
  {
    outlet: "KTLA 5",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://ktla.com/business/press-releases/globenewswire/9843808/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness/",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/ktla.webp",
  },
  {
    outlet: "FOX 8",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://fox8.com/business/press-releases/globenewswire/9843808/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness/",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/fox8.webp",
  },
  {
    outlet: "PIX11",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://pix11.com/business/press-releases/globenewswire/9843808/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness/",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/pix11.webp",
  },
  {
    outlet: "WFLA News Channel 8",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://www.wfla.com/business/press-releases/globenewswire/9843808/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness/",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/wfla.webp",
  },
  {
    outlet: "KXAN",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://www.kxan.com/business/press-releases/globenewswire/9843808/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness/",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/kxan.webp",
  },
  {
    outlet: "WAVY 10",
    title: "Kindness Forward Launches Global Kindness Season, Calling on 195 Countries to Inspire One Billion Acts of Kindness",
    url: "https://www.wavy.com/business/press-releases/globenewswire/9843808/kindness-forward-launches-global-kindness-season-calling-on-195-countries-to-inspire-one-billion-acts-of-kindness/",
    type: "article",
    event: MEDIA_EVENTS.seasonLaunch,
    imageUrl: "/press/wavy.webp",
  },
  {
    outlet: "US Culture & Style Today",
    title: "Pass Kindness Forward Invites the World to Pause for Love on 11/11 in a Global Celebration of Kindness and Unity",
    url: "https://www.uscultureandstyle.com/article/954889040-pass-kindness-forward-invites-the-world-to-pause-for-love-on-11-11-in-a-global-celebration-of-kindness-and-unity",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1243342/11-11-your-local-time-pass-kin.jpeg",
    event: MEDIA_EVENTS.pauseForLove,
  },
  {
    outlet: "National Law Review",
    title: "Pass Kindness Forward Invites the World to Pause for Love on 11/11 in a Global Celebration of Kindness and Unity",
    url: "https://natlawreview.com/press-releases/pass-kindness-forward-invites-world-pause-love-1111-global-celebration",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1243342/11-11-your-local-time-pass-kin.jpeg",
    event: MEDIA_EVENTS.pauseForLove,
  },
  {
    outlet: "OECD EIN News",
    title: "Pass Kindness Forward Invites the World to Pause for Love on 11/11 in a Global Celebration of Kindness and Unity",
    url: "https://oecd.einnews.com/pr_news/954889040/pass-kindness-forward-invites-the-world-to-pause-for-love-on-11-11-in-a-global-celebration-of-kindness-and-unity",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1243342/11-11-your-local-time-pass-kin.jpeg",
    event: MEDIA_EVENTS.pauseForLove,
  },
  {
    outlet: "EIN Presswire",
    title: "What If Kindness Went Viral on November 11? German Conscious Community Pledges 11 Million Acts Toward 1B Act Moonshot",
    url: "https://www.einpresswire.com/article/953735410/what-if-kindness-went-viral-on-november-11-german-conscious-community-pledges-11-million-acts-toward-1b-act-moonshot",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1239209/yoga-vidya-1b-acts-with-sukadev.jpeg",
    event: MEDIA_EVENTS.yogaVidya,
  },
  {
    outlet: "Advertising Industry Review",
    title: "What If Kindness Went Viral on November 11? German Conscious Community Pledges 11 Million Acts Toward 1B Act Moonshot",
    url: "https://advertisingindustryreview.com/article/953735410-what-if-kindness-went-viral-on-november-11-german-conscious-community-pledges-11-million-acts-toward-1b-act-moonshot",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1239209/yoga-vidya-1b-acts-with-sukadev.jpeg",
    event: MEDIA_EVENTS.yogaVidya,
  },
  {
    outlet: "EIN Presswire",
    title: "LA Fashion Closet and Pass Kindness Forward Unite Global Fashion Industry to Make Kindness Fashionable",
    url: "https://www.einpresswire.com/article/953698811/la-fashion-closet-and-pass-kindness-forward-unite-global-fashion-industry-to-make-kindness-fashionable",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1239200/lafc-kindness-is-fashionable.jpeg",
    event: MEDIA_EVENTS.laFashionCloset,
  },
  {
    outlet: "EIN Presswire",
    title: "SHRM and Pass Kindness Forward Launch the Global Workplace Kindness & Civility Challenge",
    url: "https://www.einpresswire.com/article/953495643/shrm-and-pass-kindness-forward-launch-the-global-workplace-kindness-civility-challenge",
    type: "article",
    imageUrl: "https://img.einpresswire.com/medium/1238938/pass-kindness-forward-2.jpeg",
    event: MEDIA_EVENTS.shrm,
  },
  {
    outlet: "OneJA",
    title: "Pass Kindness Forward 2026",
    url: "https://www.oneja.org/pass-kindness-forward",
    type: "article",
    imageUrl: "https://images.squarespace-cdn.com/content/v1/591a776237c581efdb725344/f76fa003-caf1-44dd-b46d-0866841a2fef/Pass+Kindness+Foward+Social+Media+Graphics-03.png",
    event: MEDIA_EVENTS.jaNetwork,
  },
  {
    outlet: "Entertainment Daily Puerto Rico",
    title: "Los Angeles Tribune Is Official Media Partner for Pásalo Pa'lante Global Kindness Movement 2026",
    url: "https://www.entertainmentdailypuertorico.com/article/935178461-los-angeles-tribune-is-official-media-partner-for-p-salo-pa-lante-global-kindness-movement-2026",
    type: "article",
    event: MEDIA_EVENTS.laTribune,
  },
];

export const digitalNews: MediaItem[] = [
  {
    outlet: "WIPR (Notiséis 360)",
    title: "Puerto Rico logra un récord mundial con más de 1 millón de actos de bondad",
    description: {
      en: "Puerto Rico set a world record with more than one million acts of kindness during the five-day Pásalo Pa'lante campaign, reaching every one of the island's 78 municipalities.",
      es: "Puerto Rico logró un récord mundial con más de un millón de actos de bondad durante los cinco días de la campaña Pásalo Pa'lante, llegando a los 78 municipios de la isla.",
    },
    url: "https://wipr.pr/puerto-rico-logra-un-record-mundial-con-mas-de-1-millon-de-actos-de-bondad/",
    type: "article",
    event: MEDIA_EVENTS.record2025,
    imageUrl: "/press/wipr-notiseis.webp",
  },
  {
    outlet: "Metro Puerto Rico",
    title: "Ola de amor y bondad recorrerá toda la isla",
    note: "Campaign launch, 11/11, Kindness Cards",
    description: {
      en: "Metro PR covered the campaign's November 11th launch and the Kindness Cards initiative encouraging small acts across the island.",
      es: "Metro PR cubrió el lanzamiento de la campaña el 11 de noviembre y la iniciativa de Tarjetas de Bondad que impulsó pequeños actos en toda la isla.",
    },
    url: "https://www.metro.pr/entretenimiento/2025/10/21/ola-de-amor-y-bondad-recorrera-toda-la-isla/",
    type: "article",
    event: MEDIA_EVENTS.record2025,
    imageUrl: "/press/metro.webp",
  },
  {
    outlet: "WAPA TV",
    title: "Tommy Ramos presenta la campaña Pásalo Pa'lante",
    description: {
      en: "WAPA TV's Tommy Ramos introduced the Pásalo Pa'lante campaign to viewers ahead of the November activation.",
      es: "Tommy Ramos, de WAPA TV, presentó la campaña Pásalo Pa'lante a la audiencia antes de la activación de noviembre.",
    },
    url: "https://wapa.tv/programas/pegate/tommy-ramos-presenta-la-campa-a-p-salo-pa-lante/article_af1de326-c453-46b6-8385-bc55d27e6c5b.html",
    type: "article",
    event: MEDIA_EVENTS.record2025,
    imageUrl: "/press/wapa-tv.webp",
  },
  {
    outlet: "Notiuno",
    // No headline in the source report — derived directly from the URL's
    // own slug ("buscan-r-cord-mundial-con-actos-de-bondad"), not invented.
    title: "Buscan récord mundial con actos de bondad",
    description: {
      en: "Notiuno reported on the push for a world record in acts of kindness across Puerto Rico.",
      es: "Notiuno reportó sobre la búsqueda de un récord mundial en actos de bondad en Puerto Rico.",
    },
    url: "https://www.notiuno.com/noticias/ultimo-minuto/buscan-r-cord-mundial-con-actos-de-bondad/article_3a4de192-87ff-11e9-8974-7bff0c71c5ff.html",
    type: "article",
    event: MEDIA_EVENTS.record2025,
    imageUrl: "/press/notiuno.webp",
  },
  {
    outlet: "Teleonce",
    // Same as Notiuno above — title derived from the URL slug itself.
    title: "Te Amo PR convoca a Puerto Rico a unirse en un día histórico de bondad",
    description: {
      en: "Teleonce covered Te Amo PR's call for Puerto Ricans to take part in a historic day of kindness.",
      es: "Teleonce cubrió el llamado de Te Amo PR a los puertorriqueños a participar en un día histórico de bondad.",
    },
    url: "https://teleonce.com/programas/uncategorized/te-amo-pr-convoca-a-puerto-rico-a-unirse-en-un-dia-historico-de-bondad/",
    type: "article",
    event: MEDIA_EVENTS.record2025,
    imageUrl: "/press/teleonce.webp",
  },
];

export const videoAndPodcast: MediaItem[] = [
  {
    outlet: "Para Servirle Podcast",
    title: "Buscan lograr 1,000,000 actos de bondad",
    note: "Interview with Javier De Nardo",
    description: {
      en: "Javier De Nardo joins Para Servirle to talk about the push toward a million acts of kindness in Puerto Rico.",
      es: "Javier De Nardo visita Para Servirle para hablar sobre la meta de alcanzar un millón de actos de bondad en Puerto Rico.",
    },
    url: "https://www.youtube.com/watch?v=PAhOrMKwQ4M",
    type: "youtube",
  },
  {
    outlet: "WIPR",
    title: "“Te Amo PR” promotes acts of kindness in Puerto Rico",
    description: {
      en: "WIPR sits down with the team behind Te Amo PR to talk about why kindness became a movement in Puerto Rico.",
      es: "WIPR conversa con el equipo de Te Amo PR sobre cómo la bondad se convirtió en un movimiento en Puerto Rico.",
    },
    url: "https://www.youtube.com/watch?v=-tnjbAAljVA",
    type: "youtube",
  },
  {
    outlet: "Javier DeNardo Interview",
    note: "Live interview — relevant part starts 18 minutes in",
    description: {
      en: "A live, longer-format interview with Javier De Nardo — the kindness-campaign segment starts about 18 minutes in.",
      es: "Entrevista en vivo con Javier De Nardo — el segmento sobre la campaña de bondad comienza alrededor del minuto 18.",
    },
    url: "https://www.youtube.com/live/jl8laVX52fY",
    type: "youtube",
  },
  {
    outlet: "Para Servirle PR (Spotify)",
    title: "Episodio #196-T5 Javier DeNardo | Te Amo PR",
    description: {
      en: "The podcast version of the Para Servirle interview with Javier De Nardo, on Spotify.",
      es: "La versión en podcast de la entrevista de Para Servirle con Javier De Nardo, en Spotify.",
    },
    url: "https://open.spotify.com/episode/4bmepMDVlTHMf4w87U7wJY",
    type: "spotify",
  },
  {
    outlet: "YouTube",
    title: "The \"Pass It On\" movement seeks a world record with its acts of kindness campaign.",
    description: {
      en: "The nonprofit Te Amo PR launched its historic Pásalo Pa'lante campaign — featuring an official anthem by Sie7e and Choco Orta — to mobilize over 300,000 people across Puerto Rico to perform more than one million acts of kindness and set a new world record.",
      es: "La organización sin fines de lucro Te Amo PR lanzó su histórica campaña Pásalo Pa'lante —con un himno oficial de Sie7e y Choco Orta— para movilizar a más de 300,000 personas en Puerto Rico a realizar más de un millón de actos de bondad y establecer un nuevo récord mundial.",
    },
    url: "https://youtu.be/5O53JnLee8A",
    type: "youtube",
  },
  {
    outlet: "YouTube",
    title: "Jugando Pelota Dura, En Buenas Manos & Cuentas Claras - 2 de octubre de 2025",
    description: {
      en: "Puerto Rican public affairs and news commentary program Jugando Pelota Dura, En Buenas Manos & Cuentas Claras (hosted by Ferdinand Pérez), featuring political discussion, interviews, and current-events analysis.",
      es: "Programa puertorriqueño de asuntos públicos y análisis de noticias Jugando Pelota Dura, En Buenas Manos & Cuentas Claras (presentado por Ferdinand Pérez), con discusiones políticas, entrevistas y análisis de la actualidad.",
    },
    url: "https://www.youtube.com/watch?v=4xuM7zWZPdE",
    type: "youtube",
  },
];

export const socialCoverage: MediaItem[] = [
  {
    outlet: "Facebook reel",
    url: "https://www.facebook.com/reel/1841083463449459",
    type: "facebook",
  },
  {
    outlet: "Noticias RTZ (Facebook)",
    url: "https://www.facebook.com/noticiasrtz/posts/movimiento-p%C3%A1salo-palante-busca-r%C3%A9cord-mundial-con-su-campa%C3%B1a-de-actos-de-bondad/1209608357885849/",
    type: "facebook",
  },
  {
    outlet: "Notiséis WIPR (X)",
    url: "https://x.com/notiseiswipr/status/1980760378997928292",
    type: "x",
  },
  {
    outlet: "Notiséis WIPR (X)",
    note: "Second post",
    url: "https://x.com/notiseiswipr/status/1985500727775539539",
    type: "x",
  },
  {
    outlet: "Instagram reel",
    url: "https://www.instagram.com/reel/DQFoXSeCq02/",
    type: "instagram",
  },
  {
    outlet: "WIPR TV (Instagram reel)",
    url: "https://www.instagram.com/reel/DQnSwM9Ci3F/",
    type: "instagram",
  },
  {
    outlet: "Facebook post",
    url: "https://www.facebook.com/share/p/1CFNyJnTgn/",
    type: "facebook",
  },
  {
    outlet: "Facebook video",
    url: "https://www.facebook.com/share/v/1CZPeS9Jn6/",
    type: "facebook",
  },
  {
    outlet: "WIPR TV (Facebook video)",
    url: "https://www.facebook.com/share/v/16Ufuob5Up/",
    type: "facebook",
  },
  {
    outlet: "WIPR TV (LinkedIn)",
    url: "https://www.linkedin.com/feed/update/urn:li:activity:7391264750606684160",
    type: "linkedin",
  },
  {
    outlet: "WAPA TV — Pégate al Mediodía (Facebook)",
    url: "https://www.facebook.com/100044290938090/posts/1370537407765944/",
    type: "facebook",
  },
  {
    outlet: "Pelota Dura (Instagram reel)",
    note: "Interview with Chin",
    url: "https://www.instagram.com/reels/DPVFvJTjBsg/",
    type: "instagram",
  },
  {
    outlet: "La X (Facebook reel)",
    url: "https://www.facebook.com/reel/1162127786108335",
    type: "facebook",
  },
  {
    outlet: "La X (Facebook reel)",
    url: "https://www.facebook.com/reel/1355250082778830",
    type: "facebook",
  },
  {
    outlet: "Monika Candelaria (Facebook)",
    title: "Una mirada a lo positivo llegó a Puerto Rico",
    url: "https://www.facebook.com/monikacandelariaperiodista/posts/una-mirada-a-lo-positivo-lleg%C3%B3-a-puerto-rico-y-se-enamor%C3%B3-de-nuestra-isla-as%C3%AD-na/1401780394646563/",
    type: "facebook",
  },
];

/** Named outlets with no specific article/clip link — shown as plain chips. */
export const broadcastOutlets: string[] = [
  "WIPR Radio & TV",
  "Telemundo",
  "WAPA TV",
  "Teleonce",
  "Regional radio stations across the island",
];

export const otherOutletsReached: string[] = [
  "Viva la Mañana – Inspira",
  "Waba Radio – Aguadilla",
  "Radio Gritos – Lares",
  "Radio Universidad",
  "Hoy Día Puerto Rico – Telemundo",
  "El Circo de la Mega",
  "Conoce sobre Salud – WIPR Radio",
  "El Poder del Pueblo – Teleonce",
  "Noticentro al Amanecer – WAPA TV",
  "La Calle Digital",
];

export const mediaSummary = {
  impressions: 12500000,
  earnedMediaValue: 225000,
  placementCount:
    digitalNews.length + videoAndPodcast.length + socialCoverage.length,
};

/**
 * URLs (must match an item's `url` in videoAndPodcast or socialCoverage
 * exactly) to spotlight in the "Featured" section at the top of the page.
 * Empty until the team picks which ones — the section hides itself while
 * this is empty, nothing to do on the page side when this fills in.
 *
 * Prefer youtube/spotify items here: this section still renders real
 * embeds (unlike socialCoverage below, reverted to plain link cards after
 * several of its year-old Facebook/Instagram/X posts turned out to be
 * genuinely deleted or privacy-restricted — "Video Unavailable" / "Not
 * found" looked worse than a plain link). A facebook/instagram/x URL
 * picked here risks the same thing.
 */
export const featuredUrls: string[] = [];
