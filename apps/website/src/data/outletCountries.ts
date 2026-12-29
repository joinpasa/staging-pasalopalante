import type { LocalizedText } from "./mediaCoverage";

/**
 * Where an outlet publishes, so /media can group the Global Kindness Season stories by country (Argie, 30 Dec 2026).
 * Keyed by the web address, because the PKF_Media sheet has no country column. A new outlet needs one line here; until
 * then its story shows under "Other outlets".
 */
export const COUNTRIES = {
  pr: { en: "Puerto Rico", es: "Puerto Rico" },
  us: { en: "United States", es: "Estados Unidos" },
  in: { en: "India", es: "India" },
  ph: { en: "Philippines", es: "Filipinas" },
  br: { en: "Brazil", es: "Brasil" },
  cn: { en: "China", es: "China" },
  eu: { en: "Europe", es: "Europa" },
} satisfies Record<string, LocalizedText>;
export type CountryKey = keyof typeof COUNTRIES;

const HOSTS: Record<CountryKey, string[]> = {
  pr: [
    "todayinpuertorico.com", "culturezonepuertorico.com", "entertainmentdailypuertorico.com",
    "puertoricobusinesstribune.com", "puertoricosentinel.com", "eyboricua.com",
  ],
  us: [
    "apnews.com", "finance.yahoo.com", "markets.businessinsider.com", "benzinga.com", "freep.com", "azcentral.com",
    "tennessean.com", "indystar.com", "ktla.com", "wgntv.com", "pix11.com", "kron4.com", "fox8.com", "kdvr.com",
    "wfla.com", "kxan.com", "wavy.com", "businesstimesjournal.com", "daily-tribune.com", "fox21news.com",
    // (the Lebanon Daily News is the paper of Lebanon, Pennsylvania)
    "ldnews.com", "nbc4i.com", "wdhn.com", "dcnewsnow.com", "wkbn.com", "phl17.com", "lifestyle.thenyctimes.com",
    "lifestyle.all80sz1063.com", "africanamericans.einnews.com", "hispanics.einnews.com",
  ],
  in: ["youthkiawaaz.com", "dehlidailytimes.com", "indiamorningtimes.com", "world.einnews.com/pr_news/india"],
  ph: ["manilatimes.net", "brabonewsph.com"],
  br: ["correiobraziliense.com.br", "brazilbusiness.einnews.com"],
  cn: ["china.einnews.com"],
  eu: ["eurozone.einnews.com"],
};
const LOOKUP = (Object.entries(HOSTS) as [CountryKey, string[]][]).flatMap(([key, hosts]) => hosts.map((host) => ({ key, host })));

export function outletCountry(url: string): CountryKey | undefined {
  const address = url.replace(/^https?:\/\/(www\.)?/i, "").toLowerCase();
  return LOOKUP.find(({ host }) => address === host || address.startsWith(`${host}/`))?.key;
}
