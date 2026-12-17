// Pure functions that turn "whatever a website form or webhook sent" into one clean shape.
// No database here, so it is easy to test.
import { EMAIL_RE } from "./http.ts";

export type Captured = {
  name: string;
  email: string;
  whatsapp: string;
  message: string;
  source: string;
  tags: string[];
  consent: boolean;
  honeypot: string;
  redirect: string;
  details: Record<string, string>;
};

// Field-name aliases, so Elementor / GoHighLevel / plain forms all just work.
const ALIASES: Record<string, string[]> = {
  name: ["name", "full_name", "fullname", "full-name", "your-name", "your_name", "contact_name"],
  first_name: ["first_name", "firstname", "first-name"],
  last_name: ["last_name", "lastname", "last-name", "surname"],
  email: ["email", "your-email", "your_email", "email_address", "contact_email", "e-mail"],
  whatsapp: ["whatsapp", "whatsapp_number", "phone", "phone_number", "mobile", "telephone", "tel"],
  message: ["message", "your-message", "comments", "comment", "enquiry", "inquiry"],
  source: ["source", "lead_source"],
  tags: ["tags", "tag"],
  consent: [
    "consent", "marketing_consent", "consent_to_marketing_emails", "consent_to_marketing",
    "accept_marketing", "opt_in", "optin", "gdpr", "newsletter", "subscribe",
  ],
};
const CONTROL_KEYS = new Set(["bi_hp", "_redirect", "redirect", "secret"]);
const ELEMENTOR_META = new Set(["id", "type", "title", "required", "raw_value"]);

/** "fields[email][value]" -> ["fields","email","value"]; "a.b" stays one key. */
function splitKey(key: string): string[] {
  const parts: string[] = [];
  const m = key.match(/^([^[\]]+)((?:\[[^\]]*\])*)$/);
  if (!m) return [key];
  parts.push(m[1]);
  for (const g of m[2].matchAll(/\[([^\]]*)\]/g)) if (g[1] !== "") parts.push(g[1]);
  return parts;
}

type Leaf = { path: string[]; value: unknown };

function collectLeaves(input: unknown, path: string[], out: Leaf[]) {
  if (Array.isArray(input) && input.every((x) => typeof x !== "object" || x === null)) {
    out.push({ path, value: input }); // list of simple values (e.g. checkbox group, tags[])
  } else if (Array.isArray(input)) {
    input.forEach((v) => collectLeaves(v, path, out));
  } else if (input && typeof input === "object") {
    for (const [k, v] of Object.entries(input)) collectLeaves(v, [...path, ...splitKey(k)], out);
  } else if (path.length) {
    out.push({ path, value: input });
  }
}

/** Plain text of a value, for storing in "details". */
function asText(value: unknown): string {
  if (Array.isArray(value)) return value.map(asText).filter(Boolean).join(", ");
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

const FALSY = new Set(["", "false", "0", "no", "off", "n", "none", "null", "undefined", "unchecked"]);
export function toBool(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(toBool);
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  // A ticked checkbox often sends its label text ("I agree..."), so any non-empty value counts.
  return !FALSY.has(asText(value).toLowerCase());
}

export function parseCapture(raw: Record<string, unknown>): Captured {
  const leaves: Leaf[] = [];
  collectLeaves(raw, [], leaves);

  // Work out one field name per leaf. Shallow keys win over deeper ones.
  const fields = new Map<string, unknown>();
  const ordered = leaves
    .map((l) => {
      let p = l.path;
      // Elementor: fields[email][value] / form_fields[email]
      if ((p[0] === "fields" || p[0] === "form_fields") && p.length >= 2) {
        if (p.length >= 3 && p[2] !== "value") return null; // skip title/type/etc
        p = [p[1]];
      } else if ((p[0] === "form" || p[0] === "meta") && p.length >= 2) {
        // Elementor's own form/meta info (form[name] is the FORM's name, not the person's).
        p = [`${p[0]}_${p.slice(1).join("_")}`];
      }
      return { name: p[p.length - 1].toLowerCase().trim(), depth: l.path.length, value: l.value };
    })
    .filter((x): x is { name: string; depth: number; value: unknown } => !!x && !!x.name)
    .sort((a, b) => a.depth - b.depth);
  for (const item of ordered) {
    if (ELEMENTOR_META.has(item.name) && item.depth > 1) continue;
    if (!fields.has(item.name)) fields.set(item.name, item.value);
  }

  const used = new Set<string>();
  const pick = (canonical: keyof typeof ALIASES): unknown => {
    for (const alias of ALIASES[canonical]) {
      if (fields.has(alias)) {
        used.add(alias);
        return fields.get(alias);
      }
    }
    return undefined;
  };

  const first = asText(pick("first_name"));
  const last = asText(pick("last_name"));
  const name = (asText(pick("name")) || [first, last].filter(Boolean).join(" ")).slice(0, 200);
  const email = asText(pick("email")).toLowerCase().slice(0, 254);
  const whatsapp = asText(pick("whatsapp")).slice(0, 50);
  const message = asText(pick("message")).slice(0, 5000);
  const source = asText(pick("source")).slice(0, 100);
  const consent = toBool(pick("consent"));

  const rawTags = pick("tags");
  const tags = [
    ...new Set(
      (Array.isArray(rawTags) ? rawTags.map(asText) : asText(rawTags).split(/[,;]/))
        .map((t) => t.trim())
        .filter((t) => t && t.length <= 40),
    ),
  ].slice(0, 5);

  // Everything we did not recognise goes into "details".
  const details: Record<string, string> = {};
  for (const [key, value] of fields) {
    if (used.has(key) || CONTROL_KEYS.has(key) || key.startsWith("_")) continue;
    const text = asText(value);
    if (!text || Object.keys(details).length >= 40) continue;
    details[key.slice(0, 60)] = text.slice(0, 2000);
  }

  return {
    name, email, whatsapp, message, source, tags, consent, details,
    honeypot: asText(fields.get("bi_hp")),
    redirect: asText(fields.get("_redirect") ?? fields.get("redirect")),
  };
}

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email) && email.length <= 254;
}

// --- CORS ----------------------------------------------------------------

const BASE_DOMAINS = ["brandinginnovations.co.uk", "brandinginnovations.ae"];

/** Returns the origin if it is one of our websites (or an extra one from env), else null. */
export function allowedOrigin(origin: string | null, extra = process.env.CAPTURE_EXTRA_ORIGINS || ""): string | null {
  if (!origin) return null;
  let host: string;
  try {
    host = new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
  const domains = [
    ...BASE_DOMAINS,
    ...extra.split(",").map((s) => s.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean),
  ];
  return domains.some((d) => host === d || host.endsWith("." + d)) ? origin : null;
}
