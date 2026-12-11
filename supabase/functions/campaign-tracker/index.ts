import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { checkRateLimit, envInt, getClientIp, rateLimitedResponse, rateLimitIpKey, rateLimitMultiplier } from "../_shared/rateLimit.ts";

// A partner's private tracking page (11 Dec 2026; the first is /fashion/tracker for LA Fashion Closet). The page posts
// the key from the private link; we check its SHA-256 against public.campaign_keys and return the pledges that came
// through that partner's page. No sign-in (verify_jwt = false in supabase/config.toml): the key is the lock.
//
// What a partner sees: who pledged (name, company, website, country, what they do), how many acts, when, and which
// link brought them. An email address is sent only for people who ticked "may email me". A phone number never is.
//
// Actions: "read" (default), and "show" / "hide" to put a company's name on, or take it off, the public page.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const PAGE = 1000;
const MAX_ROWS = 20_000;

interface Row {
  commitment_id: string;
  role: string | null;
  contact_ok: boolean;
  shown: boolean;
  created_at: string;
  commitments: {
    type: string;
    org_name: string | null;
    org_website: string | null;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    country: string | null;
    pledge_count: number;
    status: string;
    utm_source: string | null;
    referrer_host: string | null;
  } | null;
}

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: { key?: unknown; action?: unknown; id?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Fails closed: without the limiter there would be nothing in the way of someone guessing keys.
  const ipMax = envInt("CAMPAIGN_TRACKER_IP_MAX", 60) * rateLimitMultiplier();
  const ipWindow = envInt("CAMPAIGN_TRACKER_IP_WINDOW_SECONDS", 600);
  const ip = await checkRateLimit(supabase, "campaign-tracker:ip", rateLimitIpKey(getClientIp(req)), ipMax, ipWindow);
  if (ip.error) {
    console.error("campaign-tracker: rate limit check failed", ip.error);
    return json({ error: "Service temporarily unavailable" }, 503);
  }
  if (!ip.allowed) return rateLimitedResponse(ipWindow, corsHeaders);

  const key = typeof body.key === "string" ? body.key.trim() : "";
  if (key.length < 20 || key.length > 200) return json({ error: "bad_key" }, 401);

  const hash = await sha256(key);
  const { data: access, error: accessError } = await supabase
    .from("campaign_keys")
    .select("campaign, label, revoked_at")
    .eq("key_hash", hash)
    .maybeSingle();
  if (accessError) {
    console.error("campaign-tracker: key lookup failed", accessError);
    return json({ error: "Service temporarily unavailable" }, 503);
  }
  if (!access || access.revoked_at) return json({ error: "bad_key" }, 401);

  const campaign = access.campaign as string;
  const action = typeof body.action === "string" ? body.action : "read";

  if (action === "show" || action === "hide") {
    const id = typeof body.id === "string" ? body.id : "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "bad_id" }, 400);
    const { data, error } = await supabase
      .from("campaign_pledges")
      .update({ shown: action === "show" })
      .eq("commitment_id", id)
      .eq("campaign", campaign)
      .select("commitment_id, shown")
      .maybeSingle();
    if (error) {
      console.error("campaign-tracker: update failed", error);
      return json({ error: "Could not save" }, 500);
    }
    if (!data) return json({ error: "not_found" }, 404);
    return json({ id: data.commitment_id, shown: data.shown });
  }

  if (action !== "read") return json({ error: "bad_action" }, 400);

  const rows: Row[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await supabase
      .from("campaign_pledges")
      .select(
        "commitment_id, role, contact_ok, shown, created_at, commitments(type, org_name, org_website, first_name, last_name, email, country, pledge_count, status, utm_source, referrer_host)",
      )
      .eq("campaign", campaign)
      .order("created_at", { ascending: false })
      .order("commitment_id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) {
      console.error("campaign-tracker: read failed", error);
      return json({ error: "Could not read" }, 500);
    }
    rows.push(...((data ?? []) as unknown as Row[]));
    if (!data || data.length < PAGE) break;
  }

  // when the link was last opened, so the team can see it is in use; never worth failing the read for
  await supabase.from("campaign_keys").update({ last_used_at: new Date().toISOString() }).eq("key_hash", hash);

  const { data: world } = await supabase.from("pledge_totals").select("total_pledged_acts").maybeSingle();

  return json({
    campaign,
    label: access.label,
    world: Number(world?.total_pledged_acts ?? 0),
    pledges: rows
      .filter((r) => r.commitments)
      .map((r) => {
        const c = r.commitments!;
        return {
          id: r.commitment_id,
          at: r.created_at,
          kind: c.type === "organization" ? "company" : "person",
          company: c.org_name,
          website: c.org_website,
          name: [c.first_name, c.last_name].filter(Boolean).join(" "),
          email: r.contact_ok ? c.email : null,
          country: c.country,
          role: r.role,
          acts: c.pledge_count,
          // "counted" is in the totals; "checking" is a very large pledge waiting for the team to confirm it
          state: c.status === "published" ? "counted" : c.status === "pending" ? "checking" : "removed",
          via: c.utm_source ?? c.referrer_host,
          shown: r.shown,
        };
      }),
  });
});
