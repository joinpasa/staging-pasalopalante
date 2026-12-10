/**
 * Country name matching between pledge rows (free text such as "USA" or "Ivory Coast") and the world-atlas file
 * ("United States of America", "Côte d'Ivoire"). Same aliases as the /map page and the homepage wave map.
 */
const NAME_ALIASES: Record<string, string> = {
  "united states of america": "united states",
  usa: "united states",
  us: "united states",
  "russian federation": "russia",
  "republic of korea": "south korea",
  "korea, republic of": "south korea",
  "dem. rep. korea": "north korea",
  "united kingdom of great britain and northern ireland": "united kingdom",
  uk: "united kingdom",
  "czech republic": "czechia",
  "dominican rep.": "dominican republic",
  "bosnia and herz.": "bosnia and herzegovina",
  "central african rep.": "central african republic",
  "dem. rep. congo": "democratic republic of the congo",
  "eq. guinea": "equatorial guinea",
  "s. sudan": "south sudan",
  "solomon is.": "solomon islands",
  "cote d'ivoire": "côte d'ivoire",
  "ivory coast": "côte d'ivoire",
  swaziland: "eswatini",
  "cape verde": "cabo verde",
  burma: "myanmar",
};

export function normalizeCountry(name: string): string {
  const key = name.trim().toLowerCase();
  return NAME_ALIASES[key] ?? key;
}
