/**
 * Our two public addresses serve the same website. Each one opens in its own language with its own logo:
 * pasalopalante.com in Spanish with Pásalo Pa'lante, passkindnessforward.com in English with Kindness Forward.
 * A language named in the link (?lang=) or chosen in the menu still wins. Previews and localhost have no home of
 * their own (null): they follow the browser's language and show both logos.
 */
export interface SiteHome {
  id: "pasalo" | "kf";
  lang: "es" | "en";
  origin: string;
}

export const PASALO_HOME: SiteHome = { id: "pasalo", lang: "es", origin: "https://pasalopalante.com" };
export const KF_HOME: SiteHome = { id: "kf", lang: "en", origin: "https://passkindnessforward.com" };

export function siteHome(hostname: string = typeof window === "undefined" ? "" : window.location.hostname): SiteHome | null {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  if (host === "pasalopalante.com") return PASALO_HOME;
  if (host === "passkindnessforward.com") return KF_HOME;
  return null;
}

/** Page titles end with our name: on pasalopalante.com that name is Pásalo Pa'lante. */
export function homeTitle(title: string, home: SiteHome | null = siteHome()): string {
  return home?.id === PASALO_HOME.id ? title.replace(/\| Kindness Forward$/, "| Pásalo Pa'lante") : title;
}

/** A link to one of our pages that opens in the reader's language, whoever receives it. */
export function homeLink(path: string, lang: string): string {
  if (lang === PASALO_HOME.lang) return `${PASALO_HOME.origin}${path}`;
  const url = `${KF_HOME.origin}${path}`;
  return lang === KF_HOME.lang ? url : `${url}${path.includes("?") ? "&" : "?"}lang=${lang}`;
}
