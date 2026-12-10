import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { escapeHtml, notifyOps, SITE_NAME } from "../_shared/ops.ts";
import { checkRateLimit, envInt, getClientIp, rateLimitedResponse, rateLimitIpKey, rateLimitMultiplier } from "../_shared/rateLimit.ts";

// Ambassador requests (Edith, 9 Dec 2026). The website's /ambassadors/request form posts here: an ambassador sends
// the team a feature request, a suggestion, a question or anything else. We check it, rate-limit it, save it to
// public.ambassador_requests with the service role (the table has no public policies), and email the team inbox
// through notifyOps. Public: no sign-in (verify_jwt = false in supabase/config.toml).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const KINDS = ["feature", "suggestion", "question", "other"] as const;
type Kind = typeof KINDS[number];
const KIND_LABEL: Record<Kind, string> = {
  feature: "Feature request",
  suggestion: "Suggestion",
  question: "Question",
  other: "Something else",
};

// Same list as packages/shared/src/i18n/translations.ts's Language union (see submit-commitment).
const VALID_LANGS = ["en", "zh", "hi", "es", "fr", "ar", "bn", "pt", "ru", "de", "sl"];

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const bad = (error: string, status = 400) => json({ error }, status);

/** A single line of text: whitespace folded, trimmed, cut to `max` characters. */
const line = (v: unknown, max: number) => (typeof v === "string" ? [...v.replace(/\s+/g, " ").trim()].slice(0, max).join("") : "");
/** Characters as Postgres counts them (an emoji is one), so the checks here match the table's. */
const chars = (s: string) => [...s].length;
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

function webLink(raw: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") ? u.toString() : null;
  } catch {
    return null;
  }
}

/** A salted SHA-256 of the rate-limit key for the sender's address, so repeat senders can be spotted without storing it. */
async function hashIp(ipKey: string): Promise<string | null> {
  if (!ipKey || ipKey === "unknown") return null;
  const salt = Deno.env.get("IP_HASH_SALT") ?? "ambassador-request";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ipKey}`));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return bad("Use POST.", 405);

  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return bad("Invalid body");

    // a field people never see on the form: only a script fills it in. Look done, save nothing.
    if (line(body.website, 200)) return json({ ok: true });

    const name = line(body.name, 120);
    const email = line(body.email, 200).toLowerCase();
    const country = line(body.country, 80) || null;
    const kind = KINDS.includes(body.kind as Kind) ? (body.kind as Kind) : null;
    // the message keeps its line breaks; only the ends are trimmed
    const message = typeof body.message === "string" ? body.message.replace(/\r\n?/g, "\n").trim() : "";
    const linkRaw = line(body.link, 600);
    const link = webLink(linkRaw);
    const requestedLang = line(body.lang, 5).toLowerCase();
    const lang = VALID_LANGS.includes(requestedLang) ? requestedLang : "en";

    if (!name) return bad("Name is required");
    if (!isEmail(email)) return bad("A valid email is required");
    if (!kind) return bad("Choose what you are sending");
    if (chars(message) < MESSAGE_MIN) return bad(`The message needs at least ${MESSAGE_MIN} characters`);
    if (chars(message) > MESSAGE_MAX) return bad(`The message can be up to ${MESSAGE_MAX} characters`);
    if (linkRaw && !link) return bad("The link must start with http:// or https://");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

    // Same shared limiter as submit-commitment and hub-public. Fail open: a hiccup in the counter must never stop a
    // real ambassador from reaching the team.
    const ipKey = rateLimitIpKey(getClientIp(req));
    const ipMax = envInt("AMBASSADOR_REQUEST_IP_MAX", 6) * rateLimitMultiplier();
    const ipWindow = envInt("AMBASSADOR_REQUEST_IP_WINDOW_SECONDS", 3600);
    const ipCheck = await checkRateLimit(supabase, "ambassador-request:ip", ipKey, ipMax, ipWindow);
    if (ipCheck.error) console.error("rate limit check failed (ip)", ipCheck.error);
    else if (!ipCheck.allowed) return rateLimitedResponse(ipWindow, corsHeaders);

    const emailMax = envInt("AMBASSADOR_REQUEST_EMAIL_DAILY_MAX", 10);
    const emailWindow = envInt("AMBASSADOR_REQUEST_EMAIL_DAILY_WINDOW_SECONDS", 86400);
    const emailCheck = await checkRateLimit(supabase, "ambassador-request:email-daily", email, emailMax, emailWindow);
    if (emailCheck.error) console.error("rate limit check failed (email daily)", emailCheck.error);
    else if (!emailCheck.allowed) return rateLimitedResponse(emailWindow, corsHeaders);

    const { data, error } = await supabase
      .from("ambassador_requests")
      .insert({ name, email, country, kind, message, link_url: link, ip_hash: await hashIp(ipKey) })
      .select("id, created_at")
      .single();
    if (error) {
      console.error("DB error", error);
      return bad("Could not save the request", 500);
    }

    // The request is saved; the email is a side effect, so a failure here is logged, not returned.
    try {
      const label = KIND_LABEL[kind];
      const when = new Date(data.created_at ?? Date.now()).toUTCString();
      const details: [string, string][] = [
        ["Type", label],
        ["Name", name],
        ["Email", email],
        ["Country", country ?? "Not given"],
        ["Link", link ?? "None"],
        ["Site language", lang],
        ["Sent", when],
      ];
      await notifyOps(supabase, {
        label: "ambassador_request",
        subject: `Ambassador request: ${label} from ${name}`,
        text:
          `${name} (${email}) sent an ambassador request from ${SITE_NAME}'s website.\n\n` +
          `${message}\n\n` +
          details.map(([k, v]) => `${k}: ${v}`).join("\n") +
          `\n\nReply to them directly at ${email}.\nSaved as ambassador_requests.id = ${data.id} (status: new).`,
        html:
          `<p><strong>${escapeHtml(name)}</strong> sent an ambassador request from the website.</p>` +
          `<blockquote style="margin:16px 0;padding:12px 16px;border-left:4px solid #fdb813;background:#fff8e6;color:#0e234b;white-space:pre-wrap">${escapeHtml(message)}</blockquote>` +
          `<table style="border-collapse:collapse;font-size:14px;color:#0e234b">` +
          details
            .map(([k, v]) => {
              const value =
                k === "Email"
                  ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`
                  : k === "Link" && link
                    ? `<a href="${escapeHtml(link)}">${escapeHtml(link)}</a>`
                    : escapeHtml(v);
              return `<tr><td style="padding:4px 16px 4px 0;font-weight:700;vertical-align:top">${escapeHtml(k)}</td><td style="padding:4px 0">${value}</td></tr>`;
            })
            .join("") +
          `</table>` +
          `<p>Reply to them directly at <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>.</p>` +
          `<p style="font-size:12px;color:#5b6b85">Saved as ambassador_requests.id = ${data.id} (status: new).</p>`,
      });
    } catch (e) {
      console.error("ambassador request email failed", e);
    }

    return json({ ok: true, id: data.id });
  } catch (e) {
    console.error("ambassador-request error", e);
    return bad("Unexpected error", 500);
  }
});
