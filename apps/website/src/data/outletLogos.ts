/**
 * Logos for the /media "Broadcast & radio" and "Outlets reached" walls (Argie, 3 Dec 2026: "For the broadcast, radio
 * and other outlet better if we can put the logos"). Official files only, kept in public/press/logos/ (see SOURCES.md
 * there for where each came from). A sheet row's Image URL, when filled in, wins over this list.
 *
 * Names in the sheet are an outlet ("WAPA TV"), "Show – Network" ("Noticentro al Amanecer – WAPA TV") or "Station –
 * Town" ("Waba Radio – Aguadilla"). A show without its own logo gets its network's logo.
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

/**
 * [pattern, logo path], tested against the full name as written in the sheet. First match wins, so a show with its own
 * logo (NotiCentro, Vive la Mañana) comes before its network.
 */
const LOGOS: [RegExp, string][] = [
  [/noticentro/i, "/press/logos/noticentro.png"],
  [/viv[ae] la ma[ñn]ana|inspira/i, "/press/logos/vive-la-manana.png"],
  [/wipr/i, "/press/logos/wipr.png"],
  [/telemundo/i, "/press/logos/telemundo-pr.png"],
  [/wapa/i, "/press/logos/wapa-tv.png"],
  [/teleonce|tele\s?11/i, "/press/logos/teleonce.png"],
  [/radio grito/i, "/press/logos/radio-grito.png"],
  [/mega/i, "/press/logos/la-mega.png"],
];

export function outletLogo(name: string): string | undefined {
  for (const [re, src] of LOGOS) if (re.test(name)) return src;
  return undefined;
}
