/**
 * Logos for the /media "Broadcast & radio" and "Outlets reached" walls (Argie, 3 Dec 2026: "For the broadcast, radio
 * and other outlet better if we can put the logos"). Official files only, kept in public/press/logos/ (see SOURCES.md
 * there for where each came from). A sheet row's Image URL, when filled in, wins over this list.
 *
 * Names in the sheet are either an outlet ("WAPA TV") or "Show – Network" ("Noticentro al Amanecer – WAPA TV"); a
 * show is matched by its network, so it gets the network's logo with the show's name underneath.
 */
export interface OutletName {
  /** the show, or the outlet itself when there is no show */
  show: string;
  /** the network or station after the dash, if any */
  network?: string;
}

export function splitOutlet(name: string): OutletName {
  const parts = name.split(/\s+[–—-]\s+/);
  if (parts.length >= 2) return { show: parts[0].trim(), network: parts.slice(1).join(" – ").trim() };
  return { show: name.trim() };
}

/** [pattern on the network (or outlet) name, logo path]. First match wins. */
const LOGOS: [RegExp, string][] = [];

export function outletLogo(name: string): string | undefined {
  const { show, network } = splitOutlet(name);
  const key = network ?? show;
  for (const [re, src] of LOGOS) if (re.test(key)) return src;
  return undefined;
}
