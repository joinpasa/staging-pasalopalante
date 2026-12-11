import type { Tracked, TrackedPledge } from "./api";

/* The example anyone can open on the tracker page: every name in it is made up, and says so. */

const COMPANIES: [string, string, string, number, string | null][] = [
  ["Example House of Linen", "designer", "United States", 5000, "lafc-instagram"],
  ["Sample & Daughters Tailors", "designer", "United Kingdom", 1000, "lafc-email"],
  ["Pretend Petals", "designer", "India", 2500, "lafc-instagram"],
  ["Made-up Model Agency", "agency", "France", 1000, "lafc-whatsapp"],
  ["The Imaginary Shoe Shop", "retail", "United States", 250, "lafc-qr"],
  ["Placeholder Paris", "retail", "France", 10000, "lafc-website"],
  ["Demo Runway Productions", "show", "Italy", 500, "lafc-email"],
  ["Not-a-Real Beauty Bar", "beauty", "United States", 1000, "instagram.com"],
  ["Example School of Fashion", "student", "Puerto Rico", 2500, "linkedin"],
];
const PEOPLE: [string, string, string, number, string | null][] = [
  ["Alex Example", "model", "United States", 11, "lafc-instagram"],
  ["Sam Sample", "photo-press", "Mexico", 50, "lafc-instagram"],
  ["Robin Placeholder", "student", "India", 25, "whatsapp"],
  ["Jamie Pretend", "designer", "Canada", 100, null],
  ["Noor Example", "beauty", "United Arab Emirates", 11, "lafc-qr"],
  ["Ari Sample", "model", "Italy", 11, "lafc-instagram"],
  ["Kai Demo", "photo-press", "United States", 50, null],
  ["Sasha Example", "model", "Switzerland", 11, "link"],
  ["Remy Pretend", "other", "Mauritius", 5, "whatsapp"],
];
// how many days ago each one came in
const COMPANY_DAYS = [0, 1, 3, 4, 6, 8, 11, 13, 17];
const PERSON_DAYS = [0, 0, 1, 2, 2, 5, 7, 9, 12];

export function exampleData(): Tracked {
  const now = Date.now();
  const at = (days: number, i: number) => new Date(now - days * 86_400_000 - (i + 1) * 47 * 60_000).toISOString();
  const companies = COMPANIES.map(
    ([company, role, country, acts, via], i): TrackedPledge => ({
      id: `example-c${i}`,
      at: at(COMPANY_DAYS[i], i),
      kind: "company",
      company,
      website: "https://example.com",
      name: `Example Person ${i + 1}`,
      email: i % 3 ? null : `hello${i + 1}@example.com`,
      country,
      role,
      acts,
      state: "counted",
      via,
      shown: i > 1 && i < 7,
    }),
  );
  const people = PEOPLE.map(
    ([name, role, country, acts, via], i): TrackedPledge => ({
      id: `example-p${i}`,
      at: at(PERSON_DAYS[i], i + 3),
      kind: "person",
      company: null,
      website: null,
      name,
      email: i % 2 ? null : `${name.split(" ")[0].toLowerCase()}@example.com`,
      country,
      role,
      acts,
      state: "counted",
      via,
      shown: false,
    }),
  );
  return { label: "Example", world: 0, pledges: [...companies, ...people].sort((a, b) => b.at.localeCompare(a.at)) };
}
