import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { checkRateLimit, envInt, getClientIp, rateLimitedResponse, rateLimitIpKey, rateLimitMultiplier } from "../_shared/rateLimit.ts";
import { SENDER_DOMAIN } from "../_shared/ops.ts";
import { meditationThanksEmail } from "../_shared/meditationThanks.ts";

// World Meditation Day pre-registration (Chin, 8 Dec 2026). The website's /meditation-day form posts here: first
// name, email, country, an optional WhatsApp number, whether they want reminders, and whether they'd also like to
// pledge. We check it, rate-limit it, save it to public.meditation_registrations with the service role (the table has
// no public policies), then add the person to HighLevel with the tag world-meditation-day-2026 so the team can send
// the reminders from there. Public: no sign-in (verify_jwt = false in supabase/config.toml).
//
// The livestream link itself comes from Heartfulness's own registration, which the page sends people to next.
//
// Written 9 Dec 2026 for the go-live round. NOT DEPLOYED yet: it ships with the next push of supabase/**, after
// the migration 20261209122000_meditation_registrations.sql. Until then the page shows a friendly "not open yet".

// Supabase's edge runtime global, for background work after the response.
declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void } | undefined;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Same as ppl-signup and submit-commitment. If GHL_API_KEY or GHL_LOCATION_ID isn't set, the sign-up is still saved
// and the HighLevel step is skipped with a log line.
const CONFIG = {
  ghl: {
    apiKey: Deno.env.get("GHL_API_KEY"),
    locationId: Deno.env.get("GHL_LOCATION_ID"),
    baseUrl: "https://services.leadconnectorhq.com",
  },
};

// HighLevel tags. The first is the one the team filters on; the others say what the person asked for.
const TAG_EVENT = "world-meditation-day-2026";
const TAG_REMINDERS = "wmd2026-reminders";
const TAG_WHATSAPP = "wmd2026-whatsapp";
const TAG_PLEDGE = "wmd2026-pledge-interest";
const TAG_SPANISH = "wmd2026-es";
const GHL_SOURCE = "World Meditation Day page";

// Same list as packages/shared/src/i18n/translations.ts's Language union (see submit-commitment).
const VALID_LANGS = ["en", "zh", "hi", "es", "fr", "ar", "bn", "pt", "ru", "de", "sl"];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const bad = (error: string, status = 400) => json({ error }, status);

/** A single line of text: whitespace folded, trimmed, cut to `max` characters. */
const line = (v: unknown, max: number) => (typeof v === "string" ? [...v.replace(/\s+/g, " ").trim()].slice(0, max).join("") : "");
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

/** Campaign tags are short labels we write into our own links; anything else is dropped (as in submit-commitment). */
function tag(v: unknown, max = 100): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase().replace(/[^\w .:/@+-]/g, "").slice(0, max);
  return s || null;
}

/** A WhatsApp number as + and digits (7 to 15 of them), or null. "invalid" when something was typed but isn't one. */
function whatsappNumber(raw: string): string | null | "invalid" {
  if (!raw) return null;
  if (/[^\d\s+().-]/.test(raw)) return "invalid";
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return "invalid";
  return raw.trim().startsWith("+") ? `+${digits}` : digits;
}

/** A salted SHA-256 of the rate-limit key for the sender's address, so repeat senders can be spotted without storing it. */
async function hashIp(ipKey: string): Promise<string | null> {
  if (!ipKey || ipKey === "unknown") return null;
  const salt = Deno.env.get("IP_HASH_SALT") ?? "meditation-register";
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

    const firstName = line(body.first_name, 60);
    const email = line(body.email, 200).toLowerCase();
    const country = line(body.country, 80);
    const whatsapp = whatsappNumber(line(body.whatsapp, 24));
    const reminders = body.reminders === true;
    const pledgeInterest = body.pledge_interest === true;
    const requestedLang = line(body.lang, 5).toLowerCase();
    const lang = VALID_LANGS.includes(requestedLang) ? requestedLang : "en";
    const src = (body.source && typeof body.source === "object" ? body.source : {}) as Record<string, unknown>;

    if (!firstName) return bad("First name is required");
    if (!isEmail(email)) return bad("A valid email is required");
    if (!country) return bad("Country is required");
    if (whatsapp === "invalid") return bad("The WhatsApp number should include the country code, for example +1 787 555 0100");

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

    // Same shared limiter as submit-commitment and ambassador-request. Fail open: a hiccup in the counter must never
    // stop a real person from signing up.
    const ipKey = rateLimitIpKey(getClientIp(req));
    const ipMax = envInt("MEDITATION_REGISTER_IP_MAX", 10) * rateLimitMultiplier();
    const ipWindow = envInt("MEDITATION_REGISTER_IP_WINDOW_SECONDS", 3600);
    const ipCheck = await checkRateLimit(supabase, "meditation-register:ip", ipKey, ipMax, ipWindow);
    if (ipCheck.error) console.error("rate limit check failed (ip)", ipCheck.error);
    else if (!ipCheck.allowed) return rateLimitedResponse(ipWindow, corsHeaders);

    const emailMax = envInt("MEDITATION_REGISTER_EMAIL_DAILY_MAX", 5);
    const emailWindow = envInt("MEDITATION_REGISTER_EMAIL_DAILY_WINDOW_SECONDS", 86400);
    const emailCheck = await checkRateLimit(supabase, "meditation-register:email-daily", email, emailMax, emailWindow);
    if (emailCheck.error) console.error("rate limit check failed (email daily)", emailCheck.error);
    else if (!emailCheck.allowed) return rateLimitedResponse(emailWindow, corsHeaders);

    const row = {
      first_name: firstName,
      email,
      country,
      whatsapp,
      reminders,
      pledge_interest: pledgeInterest,
      language: lang,
      utm_source: tag(src.source),
      utm_medium: tag(src.medium),
      utm_campaign: tag(src.campaign),
      utm_content: tag(src.content),
      referrer_host: tag(src.referrer, 200),
      ip_hash: await hashIp(ipKey),
    };

    let id: string | null = null;
    let isNew = false;
    const { data: inserted, error: insertError } = await supabase.from("meditation_registrations").insert(row).select("id").single();
    if (!insertError) {
      id = inserted.id;
      isNew = true;
    } else if ((insertError as { code?: string }).code === "23505") {
      // Already registered with this email. Anyone can type any email, so a repeat sign-up only ever adds: it can
      // turn reminders or pledge interest on, or fill in a WhatsApp number that was missing, never take one away.
      const { data: existing, error: readError } = await supabase
        .from("meditation_registrations")
        .select("id, reminders, pledge_interest, whatsapp")
        .eq("email", email)
        .single();
      if (readError || !existing) {
        console.error("DB error (read existing)", readError);
        return bad("Could not save the registration", 500);
      }
      id = existing.id;
      const { error: updateError } = await supabase
        .from("meditation_registrations")
        .update({
          reminders: existing.reminders || reminders,
          pledge_interest: existing.pledge_interest || pledgeInterest,
          whatsapp: existing.whatsapp ?? whatsapp,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (updateError) console.error("DB error (update existing)", updateError);
    } else {
      console.error("DB error", insertError);
      return bad("Could not save the registration", 500);
    }

    // HighLevel is a side effect: the sign-up is saved either way, so it runs after the response and only logs.
    const tags = [TAG_EVENT];
    if (reminders) tags.push(TAG_REMINDERS);
    if (reminders && whatsapp) tags.push(TAG_WHATSAPP);
    if (pledgeInterest) tags.push(TAG_PLEDGE);
    if (lang === "es") tags.push(TAG_SPANISH);
    const task = ghlAddOrCreate({ firstName, email, country, phone: whatsapp ?? "", tags }).catch((e) =>
      console.error("meditation-register: HighLevel sync failed (non-fatal)", e),
    );
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(task);
    else await task;

    // The thank-you email (Simone, 10 Dec 2026), once, on the first sign-up for this email only, so typing someone
    // else's address again can't be used to send them more mail. Queued like the Partners Hub welcome; a failure here
    // is logged, never returned, because the sign-up is already saved.
    if (isNew) {
      try {
        const mail = meditationThanksEmail({ firstName, lang, reminders, whatsapp: !!whatsapp });
        const { error: mailError } = await supabase.rpc("enqueue_email", {
          queue_name: "transactional_emails",
          payload: {
            message_id: crypto.randomUUID(),
            to: email,
            from: `Kindness Forward <noreply@${SENDER_DOMAIN}>`,
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
            label: "meditation_day_thanks",
            queued_at: new Date().toISOString(),
          },
        });
        if (mailError) console.error("meditation-register: could not queue the thank-you email (non-fatal)", mailError);
      } catch (e) {
        console.error("meditation-register: thank-you email failed (non-fatal)", e);
      }
    }

    return json({ ok: true, id });
  } catch (e) {
    console.error("meditation-register error", e);
    return bad("Unexpected error", 500);
  }
});

// ---------------------------------------------------------------------------------------------------- HighLevel

/**
 * Adds the tags to an existing contact without touching its other tags or fields (the additive tags endpoint, as
 * ppl-signup's ghlAddTags), or creates the contact with them. The WhatsApp number is only set on a new contact, so a
 * sign-up can never overwrite the phone number someone already has on file.
 */
async function ghlAddOrCreate(c: { firstName: string; email: string; country: string; phone: string; tags: string[] }) {
  if (!CONFIG.ghl.apiKey || !CONFIG.ghl.locationId) {
    // TODO(go-live): GHL_API_KEY and GHL_LOCATION_ID are the same secrets ppl-signup uses; check they are set for
    // this function's project before 21 Dec, or the reminders list in HighLevel stays empty (the table still fills).
    console.error("meditation-register: GHL_API_KEY or GHL_LOCATION_ID missing, skipping HighLevel");
    return;
  }
  const headers = {
    Authorization: `Bearer ${CONFIG.ghl.apiKey}`,
    "Content-Type": "application/json",
    Version: "2021-07-28",
  };

  const searchRes = await fetch(
    `${CONFIG.ghl.baseUrl}/contacts/search?email=${encodeURIComponent(c.email)}&locationId=${CONFIG.ghl.locationId}`,
    { headers },
  );
  const searchData = await searchRes.json().catch(() => ({}));
  let contactId: string | undefined = searchData.contacts?.[0]?.id;

  if (!contactId) {
    const payload: Record<string, unknown> = {
      firstName: c.firstName,
      email: c.email,
      source: GHL_SOURCE,
      tags: c.tags,
      locationId: CONFIG.ghl.locationId,
    };
    // GHL rejects empty or unknown values for these (422 "must be valid")
    if (c.phone) payload.phone = c.phone;
    const iso2 = toIso2(c.country);
    if (iso2) payload.country = iso2;

    const createRes = await fetch(`${CONFIG.ghl.baseUrl}/contacts/`, { method: "POST", headers, body: JSON.stringify(payload) });
    if (createRes.ok) return;

    // GHL's search can lag just behind a contact created moments earlier; its duplicate error names the existing
    // contact, so tag that one instead (as in ppl-signup).
    const errBody = await createRes.text();
    try {
      contactId = JSON.parse(errBody)?.meta?.contactId;
    } catch { /* not JSON */ }
    if (!contactId) throw new Error(`GHL create failed: ${errBody}`);
  }

  const res = await fetch(`${CONFIG.ghl.baseUrl}/contacts/${contactId}/tags`, {
    method: "POST",
    headers,
    body: JSON.stringify({ tags: c.tags }),
  });
  if (!res.ok) throw new Error(`GHL add-tags failed: ${await res.text()}`);
}

// GHL expects an ISO 3166-1 alpha-2 country code. Map English country names to their code; "" when unknown, so the
// field is left out (same as ppl-signup).
let ISO2_BY_NAME: Record<string, string> | null = null;
function toIso2(input: string): string {
  const value = (input || "").trim();
  if (!value) return "";
  if (/^[A-Za-z]{2}$/.test(value)) return value.toUpperCase();
  if (!ISO2_BY_NAME) {
    ISO2_BY_NAME = {};
    try {
      const names = new Intl.DisplayNames(["en"], { type: "region" });
      for (let a = 65; a <= 90; a++) {
        for (let b = 65; b <= 90; b++) {
          const code = String.fromCharCode(a, b);
          const name = names.of(code);
          if (name && name !== code) ISO2_BY_NAME[name.toLowerCase()] = code;
        }
      }
    } catch { /* Intl unavailable: fall through */ }
  }
  return ISO2_BY_NAME[value.toLowerCase()] || "";
}
