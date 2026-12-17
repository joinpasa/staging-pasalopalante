import type { PartnerEntry } from "@/hooks/usePartnerDirectory";

/**
 * How the site groups partners by type, and who shows first in each group (Chin, 8 Dec 2026: "call it education
 * ... list some of the major partners first ... and many more").
 *
 * Everything here reads the live directory (the PKF_Partners sheet, synced into partner_entries), so a partner the
 * team approves later shows up in its group on its own: it lands after the names below, in the sheet's order.
 * Used by the /partners directory, the partners hero and the proof walls on the audience pages.
 */

export type PartnerGroupKey = "education" | "nonprofits" | "companies" | "media" | "municipalities";

/** The groups in the order the site shows them. */
export const GROUP_ORDER: PartnerGroupKey[] = ["education", "nonprofits", "companies", "media", "municipalities"];

/** Each group's colour (the same as its audience page) and where "join them" leads. */
export const GROUP_STYLE: Record<PartnerGroupKey, { color: string; ink: "navy" | "white"; join: string }> = {
  education: { color: "#00a3e0", ink: "navy", join: "/get-involved/schools" },
  nonprofits: { color: "#d81b60", ink: "white", join: "/get-involved/nonprofits" },
  companies: { color: "#f37023", ink: "navy", join: "/get-involved/companies" },
  media: { color: "#fdb813", ink: "navy", join: "/partners/apply" },
  municipalities: { color: "#39b54a", ink: "navy", join: "/get-involved/municipalities" },
};

/**
 * The well-known partners that lead their group, in this order. `match` is tested against the partner's name as it
 * is in the sheet. `group` corrects a partner filed under a category that doesn't fit (the sheet keeps the category
 * the partner chose on the form); `alsoIn` shows the partner at the top of another group as well.
 * A partner the sheet marks Featured, or gives a Sort number, comes next, then founding partners, then everyone else.
 */
export const FEATURED_FIRST: { match: RegExp; group?: PartnerGroupKey; alsoIn?: PartnerGroupKey[] }[] = [
  // The record body behind "recognised by Official World Record" (Jenny, 18 Dec 2026: "this logo is important"):
  // first in Companies, and so first in the partners hero too.
  { match: /official world record/i, group: "companies" },
  { match: /\bJA Worldwide\b|junior achievement/i },
  { match: /learning planet institute/i },
  { match: /departamento de educaci[oó]n/i },
  { match: /roots (and|&) shoots/i, group: "education", alsoIn: ["nonprofits"] },
  { match: /\bYOUNGA\b/i, alsoIn: ["education"] },
  { match: /heartfulness/i },
  { match: /united religions initiative/i, group: "nonprofits" },
  { match: /^unity earth\b/i },
  { match: /heartmath/i },
  { match: /love peace harmony foundation/i, group: "nonprofits" },
  { match: /society for human resource management/i },
  { match: /\bSHRM Foundation\b/i },
  { match: /^ministry of education/i },
  { match: /salzburg global/i },
  { match: /\brotary\b/i },
  { match: /good deeds day/i },
  { match: /world values day/i },
  { match: /\bWIPR\b/ },
  { match: /\bCBC\b/ },
  { match: /caribbean cinemas/i },
];

/** A few more partners filed under a category that doesn't fit, until the sheet is corrected. */
const GROUP_FIXES: { match: RegExp; group: PartnerGroupKey }[] = [
  { match: /\bISFEC\b/i, group: "education" },
  { match: /reformation ministries/i, group: "nonprofits" },
  { match: /ahorgah keklebesi foundation/i, group: "nonprofits" },
  { match: /office depot|officemax/i, group: "companies" },
];

// Ministries and departments of education, colleges and universities belong in Education whatever box was ticked.
const EDUCATION_NAME =
  /\b(ministry|department|departamento|secretar[ií]a) (of|de) (education|educaci[oó]n)\b|\bcolegio\b|\bescuela\b|\buniversi(ty|dad)\b|\bschool district\b/i;

/** The sheet's free-text category, folded into a group. Anything unknown counts as a nonprofit or community group. */
function groupFromCategory(category: string): PartnerGroupKey {
  const c = category.toLowerCase();
  if (/gov|municip/.test(c)) return "municipalities";
  if (/educ|school|universit|college|colegio|escuela/.test(c)) return "education";
  if (/media|press|news|radio|\btv\b/.test(c)) return "media";
  if (/corporat|compan|business|brand/.test(c)) return "companies";
  return "nonprofits";
}

function featuredIndex(p: PartnerEntry) {
  return FEATURED_FIRST.findIndex((f) => f.match.test(p.name));
}

/** The group a partner belongs to. */
export function primaryGroup(p: PartnerEntry): PartnerGroupKey {
  const featured = FEATURED_FIRST[featuredIndex(p)];
  if (featured?.group) return featured.group;
  const fix = GROUP_FIXES.find((f) => f.match.test(p.name));
  if (fix) return fix.group;
  const group = groupFromCategory(p.category ?? "");
  if (group !== "municipalities" && group !== "media" && EDUCATION_NAME.test(p.name)) return "education";
  return group;
}

/** Every group a partner shows in: its own, plus any group it leads as well (YOUNGA in Education). */
export function groupsOf(p: PartnerEntry): PartnerGroupKey[] {
  const featured = FEATURED_FIRST[featuredIndex(p)];
  return [primaryGroup(p), ...(featured?.alsoIn ?? [])];
}

const hasLogo = (p: PartnerEntry) => !!p.logoUrl && /^(https?:\/\/|\/)/.test(p.logoUrl);

/**
 * Major partners first (the list above, then the sheet's Featured and Sort order, then founding partners), then
 * everyone with a logo, then the rest. Ties keep the order the directory arrives in (the sheet's Sort, then name),
 * so new partners simply join the end of their tier.
 */
export function featuredFirst(list: PartnerEntry[]): PartnerEntry[] {
  return list
    .map((p, i) => {
      const fi = featuredIndex(p);
      const tier = fi >= 0 ? 0 : p.featured ? 1 : p.founding ? 2 : hasLogo(p) ? 3 : 4;
      return { p, tier, fi, i };
    })
    .sort((a, b) => a.tier - b.tier || (a.tier === 0 ? a.fi - b.fi : 0) || a.i - b.i)
    .map((x) => x.p);
}

/** The partners in one group, in the order the site shows them. Towns go A to Z (Spanish order). */
export function partnersIn(entries: PartnerEntry[], key: PartnerGroupKey): PartnerEntry[] {
  const list = entries.filter((p) => groupsOf(p).includes(key));
  if (key === "municipalities") return [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));
  return featuredFirst(list);
}

/** Every group with its partners, in the site's order. Groups with nobody in them yet are left out. */
export function groupPartners(entries: PartnerEntry[]): { key: PartnerGroupKey; partners: PartnerEntry[] }[] {
  return GROUP_ORDER.map((key) => ({ key, partners: partnersIn(entries, key) })).filter((g) => g.partners.length > 0);
}
