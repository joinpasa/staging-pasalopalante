// Add-on routes: image library, short links, email preview, Google Sheet sync.
import { route } from "./router.ts";
import { HttpError, json, must, str } from "./http.ts";
import { storeImage, MAX_BYTES } from "./images.ts";
import { buildEmail, cleanHtml } from "./emails.ts";
import { resolveBody } from "./template.ts";
import { resolveBaseUrl } from "./broadcasts.ts";
import { getSettings } from "./db.ts";
import { sheetConfig, syncToken } from "./sheets.ts";

// ---------------------------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------------------------
route("GET", "/api/images", async ({ d }) =>
  json(must(await d.from("images").select("id,url,filename,size_bytes,content_type,created_at").order("created_at", { ascending: false }).limit(200))),
);

/** Raw file body (not a form) with the original name in the x-filename header. */
route("POST", "/api/images", async ({ req, d }) => {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared && declared > MAX_BYTES + 4096) throw new HttpError(413, "That image is over 2 MB. Please shrink it first.");
  const bytes = new Uint8Array(await req.arrayBuffer());
  let name = req.headers.get("x-filename") || "image";
  try {
    name = decodeURIComponent(name);
  } catch {
    /* keep raw */
  }
  const { image, warning } = await storeImage(d, bytes, name);
  return json({ ...image, warning }, 201);
});

// ---------------------------------------------------------------------------------------------
// Named short links (/go/book)
// ---------------------------------------------------------------------------------------------
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;

function cleanSlug(raw: unknown): string {
  const s = str(raw, 60).toLowerCase().replace(/^\/?(go\/)?/, "").replace(/\s+/g, "-");
  if (!SLUG_RE.test(s)) throw new HttpError(400, "The short name can use letters, numbers and dashes only (e.g. book or spring-offer).");
  return s;
}

function cleanDestination(raw: unknown): string {
  const s = str(raw, 2000);
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new HttpError(400, "The destination must be a full web address starting with https://");
  }
  if (!/^https?:$/.test(u.protocol)) throw new HttpError(400, "The destination must start with http:// or https://");
  return u.toString();
}

route("GET", "/api/links", async ({ d }) => {
  const links = must(await d.from("short_links").select("id,slug,destination,created_at").order("created_at", { ascending: false })) as any[];
  const stats = must(await d.from("short_link_stats").select("*")) as any[];
  return json(
    links.map((l) => {
      const s = stats.find((x) => x.short_link_id === l.id);
      return { ...l, total_clicks: Number(s?.total_clicks ?? 0), unique_clicks: Number(s?.unique_clicks ?? 0), last_click: s?.last_click ?? null };
    }),
  );
});

route("POST", "/api/links", async ({ d, body }) => {
  const b = await body();
  const row = must(await d.from("short_links").insert({ slug: cleanSlug(b.slug), destination: cleanDestination(b.destination) }).select("id,slug,destination,created_at").single());
  return json(row, 201);
});

route("PATCH", "/api/links/:id", async ({ d, p, body }) => {
  const b = await body();
  const patch: Record<string, string> = {};
  if (b.slug !== undefined) patch.slug = cleanSlug(b.slug);
  if (b.destination !== undefined) patch.destination = cleanDestination(b.destination);
  return json(must(await d.from("short_links").update(patch).eq("id", p.id).select("id,slug,destination,created_at").single()));
});

route("DELETE", "/api/links/:id", async ({ d, p }) => {
  must(await d.from("short_links").delete().eq("id", p.id)); // its clicks go with it
  return json({ ok: true });
});

// ---------------------------------------------------------------------------------------------
// Preview: exactly what a recipient gets (same code as the real send)
// ---------------------------------------------------------------------------------------------
route("POST", "/api/broadcasts/preview", async ({ req, d, body }) => {
  const b = await body();
  const settings = await getSettings(d);
  const resolved = resolveBody(b, cleanHtml);
  const base = (await resolveBaseUrl(d, req)) || "https://example.com";
  const subject = str(b.subject, 300) || "(no subject)";
  const mail = buildEmail({
    subject,
    bodyHtml: resolved.body_html,
    mode: resolved.mode,
    lead: { name: "Alex Example", unsubscribe_token: "preview" },
    settings,
    broadcastId: "preview",
    utmCampaign: str(b.utm_campaign, 100) || undefined,
    baseUrl: base,
    // Show the real destination (with UTM) rather than a fake tracking code
    track: (u) => u,
  });
  return json({ html: mail.html, size_kb: mail.size_kb, warnings: mail.warnings, source_html: resolved.body_html });
});

// ---------------------------------------------------------------------------------------------
// Google Sheet sync
// ---------------------------------------------------------------------------------------------
route("GET", "/api/sheet/status", async ({ d }) => {
  const s = await getSettings(d);
  const c = sheetConfig();
  return json({
    configured: c.configured,
    has_service_account: !!c.sa,
    has_sheet_id: !!c.sheetId,
    service_account_email: c.serviceAccountEmail,
    include_contact_details: s.include_contact_details,
    last_at: s.sync_last_at,
    last_result: s.sync_last_result,
    running: s.sync_state.startsWith("running:") && Date.now() - Date.parse(s.sync_state.slice(8)) < 10 * 60 * 1000,
  });
});

/** Starts the sync in a background function (it can take longer than a normal request allows). */
route("POST", "/api/sheet/sync", async ({ req, d }) => {
  const c = sheetConfig();
  if (!c.configured) throw new HttpError(400, "Not set up yet. Add GOOGLE_SERVICE_ACCOUNT_JSON and SHEET_ID in Netlify (see the README).");
  const base = await resolveBaseUrl(d, req);
  const res = await fetch(`${base}/.netlify/functions/sheet-sync-background`, { method: "POST", headers: { "x-sync-token": syncToken() } });
  if (!res.ok && res.status !== 202) throw new HttpError(502, `Couldn't start the sync (${res.status}).`);
  await d.from("settings").upsert({ key: "sync_state", value: "running:" + new Date().toISOString() }, { onConflict: "key" });
  return json({ ok: true });
});
