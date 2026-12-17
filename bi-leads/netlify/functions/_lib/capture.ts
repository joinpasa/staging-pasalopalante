// POST /api/capture: the public endpoint for website forms and GoHighLevel / Elementor webhooks.
import { db } from "./db.ts";
import { safeEqual } from "./auth.ts";
import { HttpError, clientIp, hash, json, must, readBody } from "./http.ts";
import { allowedOrigin, isValidEmail, parseCapture } from "./capture-parse.ts";
import { upsertLead } from "./leads.ts";

const RATE_LIMIT_PLAIN = 20; // submissions per 10 minutes per visitor
const RATE_LIMIT_WITH_SECRET = 300; // trusted webhooks can burst more

export async function handleCapture(req: Request): Promise<Response> {
  const origin = req.headers.get("origin");
  const okOrigin = allowedOrigin(origin);
  const cors: Record<string, string> = okOrigin
    ? {
        "access-control-allow-origin": okOrigin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type, x-capture-secret",
        "access-control-max-age": "86400",
        vary: "Origin",
      }
    : { vary: "Origin" };

  if (req.method === "OPTIONS") return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405, cors);

  // Browsers always send Origin. If it's there and it isn't one of our sites, refuse.
  // (Webhooks from servers send no Origin; they are protected by the secret instead.)
  if (origin && !okOrigin) return json({ error: "This website is not allowed to send leads." }, 403, cors);

  try {
    // Optional shared secret (header or ?secret=).
    const secret = process.env.CAPTURE_SECRET || "";
    const given = req.headers.get("x-capture-secret") || new URL(req.url).searchParams.get("secret") || "";
    if (secret && !safeEqual(given, secret)) return json({ error: "Wrong or missing secret." }, 401, cors);

    const d = db();
    const allowed = must(
      await d.rpc("hit_rate_limit", {
        p_key: "capture:" + hash(clientIp(req)),
        p_max: secret ? RATE_LIMIT_WITH_SECRET : RATE_LIMIT_PLAIN,
        p_window: 600,
      }),
    );
    if (allowed === false) return json({ error: "Too many submissions. Please try again in a few minutes." }, 429, { ...cors, "retry-after": "600" });

    const c = parseCapture(await readBody(req));

    // Honeypot: real people never see this field. Pretend it worked so bots move on.
    if (c.honeypot) return done(req, c.redirect, cors);

    if (!isValidEmail(c.email)) return json({ error: "Please send a valid email address." }, 400, cors);

    const sourceLabel = c.source || "website form";
    const result = await upsertLead(d, {
      name: c.name,
      email: c.email,
      whatsapp: c.whatsapp,
      sourceName: c.source,
      fallbackSource: "Other",
      tagNames: c.tags,
      consent: c.consent,
      details: c.details,
      note: c.message ? `Form message (${sourceLabel}): ${c.message}` : undefined,
    });

    // The form named a source we don't have: keep what it said so nothing is lost.
    if (!result.sourceMatched && c.source) {
      const row = must(await d.from("leads").select("details").eq("id", result.id).single()) as { details: Record<string, unknown> };
      must(await d.from("leads").update({ details: { ...row.details, source_raw: c.source } }).eq("id", result.id));
    }
    return done(req, c.redirect, cors);
  } catch (e) {
    if (e instanceof HttpError && e.status < 500) return json({ error: e.message }, e.status, cors);
    console.error("capture failed", e);
    return json({ error: "Something went wrong. Please try again." }, 500, cors);
  }
}

/** Plain HTML forms can pass a hidden "_redirect" URL (on our own sites) to land on a thank-you page. */
function done(_req: Request, redirect: string, cors: Record<string, string>): Response {
  if (redirect && allowedOrigin(safeOrigin(redirect))) {
    return new Response(null, { status: 303, headers: { ...cors, location: redirect } });
  }
  return json({ ok: true }, 200, cors);
}

function safeOrigin(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}
