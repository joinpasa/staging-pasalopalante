import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { escapeHtml, SENDER_DOMAIN } from "../_shared/ops.ts";
import { checkRateLimit, envInt, getClientIp, rateLimitedResponse, rateLimitIpKey, rateLimitMultiplier } from "../_shared/rateLimit.ts";

// The team's private request form (Edith, 11 Dec 2026). The website's /requests page posts here: what it's for
// (website, social media or something else), what they'd like, and if they want a link and a date. We check the key
// from the private link against public.team_request_links, save the request to public.team_requests, and email it to
// the address kept with that link. No sign-in (verify_jwt = false in supabase/config.toml): the key is the lock.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AREA_LABEL: Record<string, string> = { website: "Website", social: "Social media", other: "Something else" };
const MESSAGE_MAX = 4000;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

/** A single line of text: whitespace folded, trimmed, cut to `max` characters. */
const line = (v: unknown, max: number) => (typeof v === "string" ? [...v.replace(/\s+/g, " ").trim()].slice(0, max).join("") : "");

function webLink(raw: string): string | null {
  try {
    const u = new URL(raw);
    const s = u.toString();
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") && s.length <= 600 ? s : null;
  } catch {
    return null;
  }
}

/** A real calendar day as YYYY-MM-DD, or null. */
function day(raw: string): string | null {
  if (!/^20\d\d-\d\d-\d\d$/.test(raw)) return null;
  const d = new Date(`${raw}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === raw ? raw : null;
}

const longDay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return json({ error: "Invalid body" }, 400);

    // a field people never see on the form: only a script fills it in. Look done, save nothing.
    if (line(body.website, 200)) return json({ ok: true });

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

    // Fails closed: without the limiter there would be nothing in the way of someone guessing keys.
    const ipMax = envInt("TEAM_REQUEST_IP_MAX", 30) * rateLimitMultiplier();
    const ipWindow = envInt("TEAM_REQUEST_IP_WINDOW_SECONDS", 600);
    const ip = await checkRateLimit(supabase, "team-request:ip", rateLimitIpKey(getClientIp(req)), ipMax, ipWindow);
    if (ip.error) {
      console.error("team-request: rate limit check failed", ip.error);
      return json({ error: "Service temporarily unavailable" }, 503);
    }
    if (!ip.allowed) return rateLimitedResponse(ipWindow, corsHeaders);

    const key = typeof body.key === "string" ? body.key.trim() : "";
    if (key.length < 20 || key.length > 200) return json({ error: "bad_key" }, 401);
    const hash = await sha256(key);
    const { data: access, error: accessError } = await supabase
      .from("team_request_links")
      .select("label, notify_email, revoked_at")
      .eq("key_hash", hash)
      .maybeSingle();
    if (accessError) {
      console.error("team-request: key lookup failed", accessError);
      return json({ error: "Service temporarily unavailable" }, 503);
    }
    if (!access || access.revoked_at) return json({ error: "bad_key" }, 401);

    const name = line(body.name, 80);
    const area = typeof body.area === "string" && Object.hasOwn(AREA_LABEL, body.area) ? body.area : "";
    // the message keeps its line breaks; only the ends are trimmed
    const message = typeof body.message === "string" ? body.message.replace(/\r\n?/g, "\n").trim() : "";
    const linkRaw = typeof body.link === "string" ? body.link.trim() : "";
    const link = linkRaw ? webLink(linkRaw) : null;
    const dayRaw = line(body.needed_by, 10);
    const neededBy = dayRaw ? day(dayRaw) : null;

    if (!name) return json({ error: "Name is required" }, 400);
    if (!area) return json({ error: "Choose what it's for" }, 400);
    if (!message) return json({ error: "The request is empty" }, 400);
    if ([...message].length > MESSAGE_MAX) return json({ error: `The request can be up to ${MESSAGE_MAX} characters` }, 400);
    if (linkRaw && !link) return json({ error: "The link isn't a web address" }, 400);
    if (dayRaw && !neededBy) return json({ error: "The date isn't a date" }, 400);

    const { data: saved, error } = await supabase
      .from("team_requests")
      .insert({ link_label: access.label, name, area, message, link_url: link, needed_by: neededBy })
      .select("id")
      .single();
    if (error) {
      console.error("team-request: could not save", error);
      return json({ error: "Could not save the request" }, 500);
    }

    const mail = requestEmail({ name, area: AREA_LABEL[area], message, link, neededBy });
    const { error: mailError } = await supabase.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        message_id: crypto.randomUUID(),
        to: access.notify_email,
        from: `Kindness Forward requests <noreply@${SENDER_DOMAIN}>`,
        ...mail,
        label: "team_request",
        queued_at: new Date().toISOString(),
      },
    });
    // The email is the point of the form, so if it can't be sent the page says so rather than looking done.
    if (mailError) {
      console.error("team-request: could not queue the email", saved.id, mailError);
      return json({ error: "Could not send the request" }, 500);
    }

    const { error: usedError } = await supabase.from("team_request_links").update({ last_used_at: new Date().toISOString() }).eq("key_hash", hash);
    if (usedError) console.error("team-request: could not update last_used_at (non-fatal)", usedError);

    return json({ ok: true });
  } catch (e) {
    console.error("team-request error", e);
    return json({ error: "Unexpected error" }, 500);
  }
});

function requestEmail(r: { name: string; area: string; message: string; link: string | null; neededBy: string | null }) {
  const opening = line(r.message, 400);
  const short = [...opening].length > 60 ? `${[...opening].slice(0, 60).join("").trimEnd()}...` : opening;
  const rows: [string, string][] = [
    ["For", r.area],
    ["Needed by", r.neededBy ? longDay(r.neededBy) : "No date given"],
  ];
  if (r.link) rows.push(["Link", r.link]);
  const foot = "Sent from the private request form on the Kindness Forward website. Replies to this email aren't read, so please answer in your usual chat.";

  const font = "font-family:Montserrat,'Segoe UI',Arial,Helvetica,sans-serif";
  const bar = ["#00a3e0", "#d81b60", "#f37023", "#fdb813"]
    .map((c) => `<td width="25%" style="height:8px;line-height:8px;font-size:0;background:${c}">&nbsp;</td>`)
    .join("");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(r.area)} request</title></head>
<body style="margin:0;padding:0;background:#eef6fb">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef6fb"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:10px;overflow:hidden">
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${bar}</tr></table></td></tr>
<tr><td style="padding:28px 32px 6px"><h1 style="margin:0;${font};font-size:24px;line-height:1.25;font-weight:800;color:#0e234b">${escapeHtml(r.name)} sent a request</h1></td></tr>
<tr><td style="padding:12px 32px 4px"><div style="${font};font-size:16px;line-height:1.6;color:#0e234b;background:#e3f5fc;border-radius:8px;padding:16px 18px;white-space:pre-wrap">${escapeHtml(r.message)}</div></td></tr>
<tr><td style="padding:14px 32px 4px"><table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows
    .map(
      ([k, v]) =>
        `<tr><td valign="top" style="${font};font-size:15px;line-height:1.5;font-weight:800;color:#0e234b;padding:4px 18px 4px 0;white-space:nowrap">${k}</td><td style="${font};font-size:15px;line-height:1.5;color:#33415e;padding:4px 0;word-break:break-word">${
          k === "Link" ? `<a href="${escapeHtml(v)}" style="color:#0086ba;font-weight:700">${escapeHtml(v)}</a>` : escapeHtml(v)
        }</td></tr>`,
    )
    .join("")}</table></td></tr>
<tr><td style="padding:18px 32px 28px"><p style="margin:0;${font};font-size:12px;line-height:1.5;color:#6b7790">${escapeHtml(foot)}</p></td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [`${r.name} sent a request:`, "", r.message, "", ...rows.map(([k, v]) => `${k}: ${v}`), "", foot].join("\n");
  return { subject: `${r.area} request from ${r.name}: ${short}`, html, text };
}
