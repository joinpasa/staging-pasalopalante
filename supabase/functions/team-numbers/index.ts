import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { checkRateLimit, envInt, getClientIp, rateLimitedResponse, rateLimitIpKey, rateLimitMultiplier } from "../_shared/rateLimit.ts";

// The team's private numbers page (Simone, 28 Dec 2026). The website's /numbers page posts the key from its private
// link; we check the key's SHA-256 against public.team_numbers_keys and return the figures. No sign-in (verify_jwt =
// false in supabase/config.toml): the key is the lock. The page's own files hold no figures.
//
// Actions: "read" (default) for any key. "save" (new figures) and "upload" (addresses for new pictures and videos)
// only for the key the daily refresh uses.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const BUCKET = "team-numbers";
const FILE = /^posts\/[A-Za-z0-9_-]{1,60}\.(webp|jpg|png|mp4)$/;
const FILES_MAX = 100;
const DAY_SECONDS = 24 * 60 * 60;
const BODY_MAX = 2_000_000;

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** The pictures and videos the figures name. */
function filesIn(data: Record<string, unknown>): string[] {
  const found = JSON.stringify(data.posts ?? null).matchAll(/"(posts\/[^"\\]{1,80})"/g);
  return [...new Set([...found].map((m) => m[1]).filter((f) => FILE.test(f)))].slice(0, FILES_MAX);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > BODY_MAX) return json({ error: "Too large" }, 413);
    const parsed = JSON.parse(text);
    if (!isObject(parsed)) throw new Error("not an object");
    body = parsed;
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const key = typeof body.key === "string" ? body.key.trim() : "";
  if (key.length < 8 || key.length > 200) return json({ error: "bad_key" }, 401);
  const action = typeof body.action === "string" ? body.action : "read";
  const hash = await sha256(key);

  // Tries are counted two ways, per address and all together, and both fail closed. The key and the figures are looked
  // up at the same time so the page opens quickly, but nothing is answered from them until the limits have passed.
  const ipMax = envInt("TEAM_NUMBERS_IP_MAX", 30) * rateLimitMultiplier();
  const ipWindow = envInt("TEAM_NUMBERS_IP_WINDOW_SECONDS", 600);
  const allMax = envInt("TEAM_NUMBERS_ALL_MAX", 2000);
  const allWindow = 3600;
  const [ip, all, found, figures] = await Promise.all([
    checkRateLimit(supabase, "team-numbers:ip", rateLimitIpKey(getClientIp(req)), ipMax, ipWindow),
    checkRateLimit(supabase, "team-numbers:all", "all", allMax, allWindow),
    supabase.from("team_numbers_keys").select("can_save, revoked_at").eq("key_hash", hash).maybeSingle(),
    action === "read" ? supabase.from("team_numbers").select("data, saved_at").eq("id", 1).maybeSingle() : null,
  ]);
  if (ip.error || all.error) {
    console.error("team-numbers: rate limit check failed", ip.error ?? all.error);
    return json({ error: "Service temporarily unavailable" }, 503);
  }
  if (!ip.allowed) return rateLimitedResponse(ipWindow, corsHeaders);
  if (!all.allowed) return rateLimitedResponse(allWindow, corsHeaders);

  const { data: access, error: accessError } = found;
  if (accessError) {
    console.error("team-numbers: key lookup failed", accessError);
    return json({ error: "Service temporarily unavailable" }, 503);
  }
  if (!access || access.revoked_at) return json({ error: "bad_key" }, 401);

  if (figures) {
    const { data: row, error } = figures;
    if (error || !row) {
      if (error) console.error("team-numbers: read failed", error);
      return json({ error: "Could not read" }, error ? 500 : 404);
    }
    const names = filesIn(row.data);
    const [links] = await Promise.all([
      names.length ? supabase.storage.from(BUCKET).createSignedUrls(names, DAY_SECONDS) : null,
      // when the link was last opened, so the team can see it is in use; never worth failing the read for
      supabase.from("team_numbers_keys").update({ last_used_at: new Date().toISOString() }).eq("key_hash", hash),
    ]);
    // the figures still show without their pictures
    if (links?.error) console.error("team-numbers: could not make picture links", links.error);
    const files: Record<string, string> = {};
    for (const s of links?.data ?? []) if (s.path && s.signedUrl && !s.error) files[s.path] = s.signedUrl;
    return json({ data: row.data, saved_at: row.saved_at, files });
  }

  if (!access.can_save) return json({ error: "read_only_key" }, 403);

  if (action === "save") {
    const data = body.data;
    const meta = isObject(data) ? data.meta : null;
    if (!isObject(data) || !isObject(meta) || !/^20\d\d-\d\d-\d\d$/.test(String(meta.through)) || !isObject(data.pledges)) {
      return json({ error: "Not the figures this page shows" }, 400);
    }
    const saved_at = new Date().toISOString();
    const { error } = await supabase.from("team_numbers").upsert({ id: 1, data, saved_at });
    if (error) {
      console.error("team-numbers: save failed", error);
      return json({ error: "Could not save" }, 500);
    }
    return json({ ok: true, saved_at, through: meta.through });
  }

  if (action === "upload") {
    // addresses for the files we don't have yet; one we have is kept as it is (a new picture gets a new name)
    const names = [...new Set((Array.isArray(body.files) ? body.files : []).map(String))];
    if (!names.length || names.length > FILES_MAX || !names.every((n) => FILE.test(n))) return json({ error: "bad_files" }, 400);
    const { data: have, error: listError } = await supabase.storage.from(BUCKET).list("posts", { limit: 1000 });
    if (listError) {
      console.error("team-numbers: could not list the pictures", listError);
      return json({ error: "Could not read" }, 500);
    }
    const kept = new Set((have ?? []).map((f) => `posts/${f.name}`));
    const uploads = [];
    for (const path of names.filter((n) => !kept.has(n))) {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error || !data) {
        console.error("team-numbers: could not make an upload address", error);
        return json({ error: "Could not start the upload" }, 500);
      }
      uploads.push({ path, url: data.signedUrl });
    }
    return json({ ok: true, uploads });
  }

  return json({ error: "bad_action" }, 400);
});
