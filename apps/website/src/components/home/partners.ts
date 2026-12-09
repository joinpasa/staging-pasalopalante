import type { PartnerEntry } from "@/hooks/usePartnerDirectory";

/*
 * Which partner logos the homepage shows, and in what order (Chin, 8 Dec 2026): "list some of the major partners
 * first, like Junior Achievement, Kids for Peace ... and don't make it seem like that's it": the well-known names
 * first, then the rest of the directory, the municipal crests last, and always an "and many more" link to /partners.
 * Names are matched loosely (lower case, part of the name), so a small change on the partners sheet doesn't drop one.
 */
export const MAJOR_PARTNERS = [
  "ja worldwide",
  "junior achievement",
  "kids for peace",
  "jane goodall",
  "society for human resource management",
  "heartfulness",
  "heartmath",
  "good deeds day",
  "salzburg global",
  "united religions initiative",
  "love peace harmony",
  "learning planet",
  "world values day",
  "unify.org",
  "rotary club",
  "departamento de educación",
  "puerto rico ministry of education",
  "caribbean cinemas",
  "wipr",
  "shrm foundation",
];

// logos that don't work on white (a black square) or whose file is missing; hidden from the strips
const SKIP = new Set(["ahorgah keklebesi foundation", "c-suite network"]);

function majorRank(name: string) {
  const n = name.trim().toLowerCase();
  const i = MAJOR_PARTNERS.findIndex((m) => n.includes(m));
  return i < 0 ? Infinity : i;
}

/** Partners with a usable logo, the major ones first (in the order above), then the rest, municipalities last. */
export function orderedPartnerLogos(partners: PartnerEntry[] | undefined) {
  const ok = (partners ?? []).filter(
    (p) => p.logoUrl && !p.dark && /^(https?:)?\//.test(p.logoUrl) && !SKIP.has(p.name.trim().toLowerCase()),
  );
  const group = (p: PartnerEntry) => (majorRank(p.name) < Infinity ? 0 : p.featured ? 1 : /gov/i.test(p.category) ? 3 : 2);
  return ok
    .map((p, i) => ({ p, i }))
    .sort((a, b) => group(a.p) - group(b.p) || majorRank(a.p.name) - majorRank(b.p.name) || a.i - b.i)
    .map(({ p }) => p);
}

/** Only the well-known partners, in the order above (for the story's "partners in many countries" moment). */
export function majorPartnerLogos(partners: PartnerEntry[] | undefined, max = 8) {
  return orderedPartnerLogos(partners)
    .filter((p) => majorRank(p.name) < Infinity)
    .slice(0, max);
}
