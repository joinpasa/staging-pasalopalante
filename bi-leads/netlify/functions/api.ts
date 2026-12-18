// The one backend function. Netlify sends every /api/* request here and we route it below.
// Public routes: /api/session, /api/capture, /api/unsubscribe. Everything else needs the access code.
import type { Config } from "@netlify/functions";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSettings } from "./_lib/db.ts";
import { accessRequired, codeIsValid } from "./_lib/auth.ts";
import { HttpError, EMAIL_RE, chunk, json, must, readBody, str } from "./_lib/http.ts";
import { handleCapture } from "./_lib/capture.ts";
import { addNote, addTags, resolveSourceId, upsertLead } from "./_lib/leads.ts";
import { audienceCount, cleanFilter, makeTracker, processBroadcast, progressOf, rememberBaseUrl, resolveBaseUrl, startBroadcast } from "./_lib/broadcasts.ts";
import { buildEmail, cleanHtml, slugify } from "./_lib/emails.ts";
import { resolveBody } from "./_lib/template.ts";
import { cleanDelivery, zonedToUtc } from "./_lib/schedule.ts";
import { gmailStatus, sendEmail } from "./_lib/gmail.ts";
import { route, dispatch, type Body } from "./_lib/router.ts";
import "./_lib/routes-extra.ts";

export const config: Config = { path: "/api/*" };

const STAGES = ["New", "Won", "Dropped"];
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isColour = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-fA-F]{6}$/.test(s);

// ===========================================================================================
// Access / session
// ===========================================================================================
route("GET", "/api/session", async ({ req, d }) => {
  const required = await accessRequired(d);
  return json({ required, valid: !required || codeIsValid(req) });
}, true);

// ===========================================================================================
// Public: capture + unsubscribe
// ===========================================================================================
route("POST", "/api/capture", ({ req }) => handleCapture(req), true);
route("OPTIONS", "/api/capture", ({ req }) => handleCapture(req), true);

function tokenFrom(url: URL, body: Body): string {
  return str(url.searchParams.get("token") || body.token, 200);
}

route("GET", "/api/unsubscribe", async ({ url, d }) => {
  const token = tokenFrom(url, {});
  const lead = token && must(await d.from("leads").select("name,email,subscribed").eq("unsubscribe_token", token).maybeSingle());
  if (!lead) throw new HttpError(404, "This unsubscribe link isn't valid.");
  // Show only a masked address so the link can't be used to harvest emails.
  const [user, domain] = (lead as any).email.split("@");
  return json({ ok: true, email: `${user.slice(0, 2)}***@${domain}`, already: !(lead as any).subscribed });
}, true);

route("POST", "/api/unsubscribe", async ({ url, d, req }) => {
  // Also serves mail apps' "one-click unsubscribe" (they POST to the link in the email header).
  const body = (req.headers.get("content-type") || "").includes("json") ? await readBody(req) : {};
  const token = tokenFrom(url, body);
  const lead = token && must(await d.from("leads").select("id,subscribed").eq("unsubscribe_token", token).maybeSingle());
  if (!lead) throw new HttpError(404, "This unsubscribe link isn't valid.");
  const leadId = (lead as any).id as string;
  if ((lead as any).subscribed) {
    must(await d.from("leads").update({ subscribed: false }).eq("id", leadId));
    await addNote(d, leadId, "Unsubscribed using the link in an email.");
  }
  // Credit the broadcast it came from (the link carries it); otherwise the latest one sent to them.
  const bParam = str(url.searchParams.get("b") || (body as any).b, 60);
  let bid = /^[0-9a-f-]{36}$/i.test(bParam) ? bParam : "";
  if (!bid) {
    const last = must(await d.from("broadcast_recipients").select("broadcast_id").eq("lead_id", leadId).eq("status", "sent").order("sent_at", { ascending: false }).limit(1)) as any[];
    bid = last[0]?.broadcast_id ?? "";
  }
  if (bid) await d.from("broadcast_recipients").update({ unsubscribed_at: new Date().toISOString() }).eq("broadcast_id", bid).eq("lead_id", leadId).is("unsubscribed_at", null);
  return json({ ok: true });
}, true);

// ===========================================================================================
// Sources
// ===========================================================================================
route("GET", "/api/sources", async ({ d }) => json(must(await d.from("sources").select("id,name").order("name"))));

route("POST", "/api/sources", async ({ d, body }) => {
  const name = str((await body()).name, 80);
  if (!name) throw new HttpError(400, "Give the source a name.");
  return json(must(await d.from("sources").insert({ name }).select("id,name").single()), 201);
});

route("PATCH", "/api/sources/:id", async ({ d, p, body }) => {
  const name = str((await body()).name, 80);
  if (!name) throw new HttpError(400, "Give the source a name.");
  return json(must(await d.from("sources").update({ name }).eq("id", p.id).select("id,name").single()));
});

route("DELETE", "/api/sources/:id", async ({ d, p }) => {
  const { count } = await d.from("leads").select("id", { count: "exact", head: true }).eq("source_id", p.id);
  if (count) throw new HttpError(409, `${count} lead${count === 1 ? " uses" : "s use"} this source. Move them to another source first.`);
  must(await d.from("sources").delete().eq("id", p.id));
  return json({ ok: true });
});

// ===========================================================================================
// Tags
// ===========================================================================================
route("GET", "/api/tags", async ({ d }) => {
  const tags = must(await d.from("tags").select("id,name,colour,lead_tags(count)").order("name")) as any[];
  return json(tags.map((t) => ({ id: t.id, name: t.name, colour: t.colour, lead_count: t.lead_tags?.[0]?.count ?? 0 })));
});

route("POST", "/api/tags", async ({ d, body }) => {
  const b = await body();
  const name = str(b.name, 40);
  if (!name) throw new HttpError(400, "Give the tag a name.");
  const colour = isColour(b.colour) ? b.colour : "#2563eb";
  return json(must(await d.from("tags").insert({ name, colour }).select("id,name,colour").single()), 201);
});

route("PATCH", "/api/tags/:id", async ({ d, p, body }) => {
  const b = await body();
  const patch: Body = {};
  if (b.name !== undefined) {
    patch.name = str(b.name, 40);
    if (!patch.name) throw new HttpError(400, "Give the tag a name.");
  }
  if (b.colour !== undefined) {
    if (!isColour(b.colour)) throw new HttpError(400, "Colour must look like #2563eb.");
    patch.colour = b.colour;
  }
  return json(must(await d.from("tags").update(patch).eq("id", p.id).select("id,name,colour").single()));
});

route("DELETE", "/api/tags/:id", async ({ d, p }) => {
  must(await d.from("tags").delete().eq("id", p.id)); // lead_tags rows go with it
  return json({ ok: true });
});

// ===========================================================================================
// Leads
// ===========================================================================================
type LeadFilters = { search: string; stage: string; source_id: string; tag_id: string };

function filtersFrom(url: URL): LeadFilters {
  const g = (k: string) => (url.searchParams.get(k) || "").trim();
  return { search: g("search"), stage: g("stage"), source_id: g("source_id"), tag_id: g("tag_id") };
}

/** Builds the lead list query. The tag filter uses a second, aliased join so each row still shows ALL its tags. */
function leadsQuery(d: SupabaseClient, f: LeadFilters) {
  const select =
    "id,name,email,whatsapp,stage,subscribed,marketing_consent,next_follow_up,created_at,source:sources(id,name),tags:lead_tags(tag_id)" +
    (f.tag_id ? ",tag_filter:lead_tags!inner(tag_id)" : "");
  let q = d.from("leads").select(select, { count: "exact" });
  if (f.stage && STAGES.includes(f.stage)) q = q.eq("stage", f.stage);
  if (f.source_id) q = q.eq("source_id", f.source_id);
  if (f.tag_id) q = q.eq("tag_filter.tag_id", f.tag_id);
  if (f.search) {
    // Strip characters that have a special meaning inside a PostgREST filter string.
    const s = f.search.replace(/[,()%*\\]/g, " ").trim();
    if (s) q = q.or(`name.ilike.%${s}%,email.ilike.%${s}%,whatsapp.ilike.%${s}%`);
  }
  return q.order("created_at", { ascending: false }).order("id");
}

const shapeLead = (r: any) => ({
  id: r.id, name: r.name, email: r.email, whatsapp: r.whatsapp, stage: r.stage,
  subscribed: r.subscribed, marketing_consent: r.marketing_consent,
  next_follow_up: r.next_follow_up, created_at: r.created_at,
  source: r.source, tag_ids: (r.tags ?? []).map((t: any) => t.tag_id),
});

route("GET", "/api/leads", async ({ d, url }) => {
  const page = Math.max(0, parseInt(url.searchParams.get("page") || "0", 10) || 0);
  const size = 50;
  const { data, error, count } = await leadsQuery(d, filtersFrom(url)).range(page * size, page * size + size - 1);
  if (error) throw new HttpError(500, error.message);
  return json({ leads: (data as any[]).map(shapeLead), total: count ?? 0, page, size });
});

/** Spreadsheet programs run text starting with = + - @ as a formula. Defuse that. */
const csvCell = (v: unknown): string => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

route("GET", "/api/leads/export", async ({ d, url }) => {
  const [tags, sources] = await Promise.all([
    must(await d.from("tags").select("id,name")) as { id: string; name: string }[],
    must(await d.from("sources").select("id,name")) as { id: string; name: string }[],
  ]);
  const tagName = new Map(tags.map((t) => [t.id, t.name]));
  void sources;
  const header = ["name", "email", "whatsapp", "source", "tags", "stage", "subscribed", "marketing_consent", "next_follow_up", "created_at"];
  const lines = [header.join(",")];
  const f = filtersFrom(url);
  for (let from = 0; ; from += 1000) {
    const { data, error } = await leadsQuery(d, f).range(from, from + 999);
    if (error) throw new HttpError(500, error.message);
    for (const r of (data as any[]).map(shapeLead)) {
      lines.push(
        [r.name, r.email, r.whatsapp, r.source?.name, r.tag_ids.map((id: string) => tagName.get(id)).filter(Boolean).join("; "),
          r.stage, r.subscribed, r.marketing_consent, r.next_follow_up, r.created_at].map(csvCell).join(","),
      );
    }
    if ((data as any[]).length < 1000) break;
  }
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="bi-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
});

route("POST", "/api/leads/import", async ({ d, body }) => {
  const b = await body();
  const rows: Body[] = Array.isArray(b.rows) ? b.rows.slice(0, 5000) : [];
  const consent = b.consent === true;
  let created = 0, updated = 0;
  const errors: string[] = [];
  const importRow = async (row: Body, i: number) => {
    const email = str(row.email, 254).toLowerCase();
    if (!EMAIL_RE.test(email)) {
      errors.push(`Row ${i + 2}: "${email || "(blank)"}" is not a valid email`);
      return;
    }
    try {
      const r = await upsertLead(d, {
        name: str(row.name, 200),
        email,
        whatsapp: str(row.whatsapp, 50),
        sourceName: str(row.source, 100),
        fallbackSource: "CSV import",
        tagNames: str(row.tags, 400).split(/[,;]/).map((t) => t.trim()).filter(Boolean).slice(0, 10),
        consent,
      });
      r.created ? created++ : updated++;
    } catch (e) {
      errors.push(`Row ${i + 2} (${email}): ${(e as Error).message}`);
    }
  };
  // A few rows at a time: quicker, but gentle on the database.
  for (const group of chunk(rows.map((row, i) => ({ row, i })), 5)) {
    await Promise.all(group.map((g) => importRow(g.row, g.i)));
  }
  return json({ created, updated, errors: errors.slice(0, 50), error_count: errors.length });
});

/** Reads and validates the lead fields a person can edit. */
async function leadPatch(d: SupabaseClient, b: Body): Promise<Body> {
  const patch: Body = {};
  if (b.name !== undefined) patch.name = str(b.name, 200);
  if (b.email !== undefined) {
    const email = str(b.email, 254).toLowerCase();
    if (!EMAIL_RE.test(email)) throw new HttpError(400, "That email address doesn't look right.");
    patch.email = email;
  }
  if (b.whatsapp !== undefined) patch.whatsapp = str(b.whatsapp, 50);
  if (b.stage !== undefined) {
    if (!STAGES.includes(b.stage)) throw new HttpError(400, "Stage must be New, Won or Dropped.");
    patch.stage = b.stage;
  }
  if (b.source_id !== undefined) {
    const ok = must(await d.from("sources").select("id").eq("id", b.source_id).maybeSingle());
    if (!ok) throw new HttpError(400, "Pick a source.");
    patch.source_id = b.source_id;
  }
  if (b.next_follow_up !== undefined) {
    if (b.next_follow_up !== null && b.next_follow_up !== "" && !isDate(b.next_follow_up)) throw new HttpError(400, "Follow-up must be a date.");
    patch.next_follow_up = b.next_follow_up || null;
  }
  if (b.marketing_consent !== undefined) patch.marketing_consent = !!b.marketing_consent;
  if (b.subscribed !== undefined) patch.subscribed = !!b.subscribed;
  return patch;
}

async function setLeadTags(d: SupabaseClient, leadId: string, tagIds: string[]) {
  const current = (must(await d.from("lead_tags").select("tag_id").eq("lead_id", leadId)) as { tag_id: string }[]).map((r) => r.tag_id);
  const remove = current.filter((id) => !tagIds.includes(id));
  if (remove.length) must(await d.from("lead_tags").delete().eq("lead_id", leadId).in("tag_id", remove));
  await addTags(d, leadId, tagIds.filter((id) => !current.includes(id)));
}

route("POST", "/api/leads", async ({ d, body }) => {
  const b = await body();
  const email = str(b.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (must(await d.from("leads").select("id").eq("email", email).maybeSingle())) {
    throw new HttpError(409, "A lead with that email already exists.");
  }
  const patch = await leadPatch(d, { ...b, email });
  const sourceId = patch.source_id ?? (await resolveSourceId(d, "Manual entry", "Manual entry")).id;
  const r = await upsertLead(d, {
    email,
    name: patch.name,
    whatsapp: patch.whatsapp,
    sourceId,
    tagIds: Array.isArray(b.tag_ids) ? b.tag_ids : [],
    consent: !!patch.marketing_consent,
  });
  const extra: Body = { ...patch };
  delete extra.email;
  if (Object.keys(extra).length) must(await d.from("leads").update(extra).eq("id", r.id));
  return json({ id: r.id }, 201);
});

route("GET", "/api/leads/:id", async ({ d, p }) => {
  const lead = must(
    await d.from("leads").select("*, source:sources(id,name), tags:lead_tags(tag_id)").eq("id", p.id).maybeSingle(),
  ) as any;
  if (!lead) throw new HttpError(404, "Lead not found.");
  const notes = must(await d.from("notes").select("id,text,created_at").eq("lead_id", p.id).order("created_at", { ascending: false }));
  const { tags, source, unsubscribe_token: _t, ...rest } = lead;
  return json({ ...rest, source, tag_ids: tags.map((t: any) => t.tag_id), notes });
});

route("PATCH", "/api/leads/:id", async ({ d, p, body }) => {
  const b = await body();
  const before = must(await d.from("leads").select("subscribed").eq("id", p.id).maybeSingle()) as { subscribed: boolean } | null;
  if (!before) throw new HttpError(404, "Lead not found.");
  const patch = await leadPatch(d, b);
  if (Object.keys(patch).length) must(await d.from("leads").update(patch).eq("id", p.id));
  if (Array.isArray(b.tag_ids)) await setLeadTags(d, p.id, b.tag_ids.filter((x: unknown) => typeof x === "string"));
  if (patch.subscribed !== undefined && patch.subscribed !== before.subscribed) {
    await addNote(d, p.id, patch.subscribed ? "Marked as subscribed by the team." : "Marked as unsubscribed by the team.");
  }
  return json({ ok: true });
});

route("DELETE", "/api/leads/:id", async ({ d, p }) => {
  must(await d.from("leads").delete().eq("id", p.id));
  return json({ ok: true });
});

route("POST", "/api/leads/:id/notes", async ({ d, p, body }) => {
  const text = str((await body()).text, 5000);
  if (!text) throw new HttpError(400, "Write a note first.");
  return json(must(await d.from("notes").insert({ lead_id: p.id, text }).select("id,text,created_at").single()), 201);
});

route("DELETE", "/api/notes/:id", async ({ d, p }) => {
  must(await d.from("notes").delete().eq("id", p.id));
  return json({ ok: true });
});

// ===========================================================================================
// Dashboard
// ===========================================================================================
route("GET", "/api/dashboard", async ({ d, url }) => {
  const q = url.searchParams.get("today");
  const today = isDate(q) ? q : new Date().toISOString().slice(0, 10);
  // Week starts on Monday.
  const t = new Date(today + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  const weekStart = t.toISOString();

  const count = async (build: (q: any) => any) => {
    const { count: c, error } = await build(d.from("leads").select("id", { count: "exact", head: true }));
    if (error) throw new HttpError(500, error.message);
    return c ?? 0;
  };
  const sources = must(await d.from("sources").select("id,name").order("name")) as { id: string; name: string }[];

  const [newThisWeek, total, won, dropped, bySource, followUps, recent] = await Promise.all([
    count((x) => x.gte("created_at", weekStart)),
    count((x) => x),
    count((x) => x.eq("stage", "Won")),
    count((x) => x.eq("stage", "Dropped")),
    Promise.all(sources.map(async (s) => ({ id: s.id, name: s.name, count: await count((x) => x.eq("source_id", s.id)) }))),
    d.from("leads").select("id,name,email,next_follow_up").eq("stage", "New").not("next_follow_up", "is", null)
      .lte("next_follow_up", today).order("next_follow_up").limit(25),
    d.from("broadcasts").select("id,subject,status,created_at,sent_at").order("created_at", { ascending: false }).limit(5),
  ]);
  const weekClicks = await d.from("link_clicks").select("id", { count: "exact", head: true }).eq("is_bot", false).gte("clicked_at", weekStart);
  if (weekClicks.error) throw new HttpError(500, weekClicks.error.message);
  const clickRows = must(
    await d.from("link_clicks").select("lead_id,url,clicked_at,lead:leads(name,email),broadcast:broadcasts(subject)")
      .eq("is_bot", false).not("lead_id", "is", null).order("clicked_at", { ascending: false }).limit(200),
  ) as any[];
  const seenLeads = new Set<string>();
  const recent_clickers: any[] = [];
  for (const c of clickRows) {
    if (seenLeads.has(c.lead_id)) continue;
    seenLeads.add(c.lead_id);
    recent_clickers.push({ lead_id: c.lead_id, name: c.lead?.name ?? "", email: c.lead?.email ?? "", url: c.url, clicked_at: c.clicked_at, broadcast: c.broadcast?.subject ?? "" });
    if (recent_clickers.length === 10) break;
  }
  const broadcasts = must(recent) as any[];
  const stats = broadcasts.length
    ? (must(await d.from("broadcast_stats").select("*").in("broadcast_id", broadcasts.map((b) => b.id))) as any[])
    : [];
  return json({
    cards: { new_this_week: newThisWeek, total, won, dropped, clicks_this_week: weekClicks.count ?? 0 },
    recent_clickers,
    by_source: bySource.filter((s) => s.count > 0).sort((a, b) => b.count - a.count),
    follow_ups: must(followUps),
    broadcasts: broadcasts.map((b) => ({ ...b, ...(stats.find((s) => s.broadcast_id === b.id) ?? { sent: 0, failed: 0, total: 0 }) })),
  });
});

// ===========================================================================================
// Broadcasts
// ===========================================================================================
async function audienceLabel(d: SupabaseClient, filterRaw: unknown): Promise<string> {
  const f = cleanFilter(filterRaw);
  const bits: string[] = [];
  if (f.tag_id) bits.push("Tag: " + ((must(await d.from("tags").select("name").eq("id", f.tag_id).maybeSingle()) as any)?.name ?? "(deleted)"));
  if (f.source_id) bits.push("Source: " + ((must(await d.from("sources").select("name").eq("id", f.source_id).maybeSingle()) as any)?.name ?? "(deleted)"));
  if (f.stage) bits.push("Stage: " + f.stage);
  return bits.length ? bits.join(" · ") : "All subscribed leads";
}

route("GET", "/api/broadcasts", async ({ d }) => {
  const list = must(await d.from("broadcasts").select("id,subject,status,mode,audience_filter,created_at,sent_at").order("created_at", { ascending: false }).limit(100)) as any[];
  const ids = list.map((b) => b.id);
  const stats = list.length ? (must(await d.from("broadcast_stats").select("*").in("broadcast_id", ids)) as any[]) : [];
  const clickStats = list.length ? (must(await d.from("broadcast_click_stats").select("*").in("broadcast_id", ids)) as any[]) : [];
  const out = [];
  for (const b of list) {
    const s = stats.find((x) => x.broadcast_id === b.id);
    out.push({ ...b, audience: await audienceLabel(d, b.audience_filter), total: s?.total ?? 0, sent: s?.sent ?? 0, pending: s?.pending ?? 0, failed: s?.failed ?? 0,
      unsubscribed: Number(s?.unsubscribed ?? 0), unique_clickers: Number(clickStats.find((x) => x.broadcast_id === b.id)?.unique_clickers ?? 0) });
  }
  return json(out);
});

route("POST", "/api/broadcasts/audience", async ({ d, body }) => {
  return json({ count: await audienceCount(d, cleanFilter((await body()).audience_filter)) });
});

route("POST", "/api/broadcasts/test", async ({ req, d, body }) => {
  const b = await body();
  const to = str(b.to, 254).toLowerCase();
  if (!EMAIL_RE.test(to)) throw new HttpError(400, "Enter the address to send the test to.");
  const settings = await getSettings(d);
  const resolved = resolveBody(b, cleanHtml);
  const base = await resolveBaseUrl(d, req);
  if (!base) throw new HttpError(500, "Can't work out this app's web address for the links. Set APP_URL in Netlify.");
  const subject = "[TEST] " + str(b.subject, 300);
  // Exactly the same pipeline as the real send. The links work, but clicks on test emails are never counted.
  const tracker = makeTracker(base, null, null, true);
  const mail = buildEmail({
    subject, bodyHtml: resolved.body_html, mode: resolved.mode,
    lead: { name: "Test Person", unsubscribe_token: "test-token" },
    settings, utmCampaign: str(b.utm_campaign, 100) || slugify(str(b.subject, 300)), baseUrl: base, track: tracker.track,
  });
  try {
    if (tracker.rows.length) must(await d.from("tracked_links").insert(tracker.rows));
    await sendEmail({ fromName: settings.sender_name, fromEmail: settings.sender_email, to, subject: mail.subject, html: mail.html, text: mail.text });
  } catch (e) {
    throw new HttpError(502, `Couldn't send the test: ${(e as Error).message}`);
  }
  return json({ ok: true });
});

route("POST", "/api/broadcasts", async ({ d, body }) => {
  const b = await body();
  const r = resolveBody(b, cleanHtml);
  const row = must(
    await d.from("broadcasts").insert({
      subject: str(b.subject, 300),
      mode: r.mode, body_html: r.body_html, template: r.template,
      utm_campaign: str(b.utm_campaign, 100),
      ...cleanDelivery(b),
      audience_filter: cleanFilter(b.audience_filter),
    }).select("id").single(),
  );
  return json(row, 201);
});

route("GET", "/api/broadcasts/:id", async ({ d, p, url }) => {
  const b = must(await d.from("broadcasts").select("*").eq("id", p.id).maybeSingle()) as any;
  if (!b) throw new HttpError(404, "Broadcast not found.");
  const status = url.searchParams.get("status");
  let rq = d.from("broadcast_recipients").select("lead_id,status,error,sent_at,lead:leads(name,email)").eq("broadcast_id", p.id);
  if (status && ["pending", "sending", "sent", "failed", "skipped"].includes(status)) rq = rq.eq("status", status);
  const recipients = must(await rq.order("sent_at", { ascending: false, nullsFirst: true }).limit(500));
  const cs = (must(await d.from("broadcast_click_stats").select("*").eq("broadcast_id", p.id).maybeSingle()) ?? {}) as any;
  const bs = (must(await d.from("broadcast_stats").select("unsubscribed").eq("broadcast_id", p.id).maybeSingle()) ?? {}) as any;
  const links = must(await d.from("broadcast_link_stats").select("url,clicks,unique_clickers").eq("broadcast_id", p.id).order("clicks", { ascending: false })) as any[];
  const stats = {
    unsubscribed: Number(bs.unsubscribed ?? 0),
    unique_clickers: Number(cs.unique_clickers ?? 0),
    total_clicks: Number(cs.total_clicks ?? 0),
    links: links.map((l) => ({ url: l.url, clicks: Number(l.clicks), unique_clickers: Number(l.unique_clickers) })),
  };
  return json({ ...b, audience: await audienceLabel(d, b.audience_filter), progress: await progressOf(d, p.id), recipients, stats });
});

route("PATCH", "/api/broadcasts/:id", async ({ d, p, body }) => {
  const b = await body();
  const patch: Body = {};
  if (b.subject !== undefined) patch.subject = str(b.subject, 300);
  if (b.utm_campaign !== undefined) patch.utm_campaign = str(b.utm_campaign, 100);
  Object.assign(patch, cleanDelivery(b));
  if (b.mode !== undefined || b.body_html !== undefined || b.template !== undefined) {
    const r = resolveBody(b, cleanHtml);
    patch.mode = r.mode;
    patch.body_html = r.body_html;
    patch.template = r.template;
  }
  if (b.audience_filter !== undefined) patch.audience_filter = cleanFilter(b.audience_filter);
  const rows = must(await d.from("broadcasts").update(patch).eq("id", p.id).eq("status", "draft").select("id")) as any[];
  if (!rows.length) throw new HttpError(409, "Only drafts can be edited.");
  return json({ ok: true });
});

route("DELETE", "/api/broadcasts/:id", async ({ d, p }) => {
  const rows = must(await d.from("broadcasts").delete().eq("id", p.id).eq("status", "draft").select("id")) as any[];
  if (!rows.length) throw new HttpError(409, "Only drafts can be deleted. Sent broadcasts stay in the history.");
  return json({ ok: true });
});

/** "Send now": freezes the audience, then sends the first batch. The page keeps calling /step until done. */
route("POST", "/api/broadcasts/:id/send", async ({ req, d, p }) => {
  await startBroadcast(d, p.id, req);
  return json(await processBroadcast(d, p.id, 6000));
});

/** Schedule for later: needs date + time + timezone. The scheduler (every 5 min) starts it when the time comes. */
route("POST", "/api/broadcasts/:id/schedule", async ({ req, d, p }) => {
  const b = must(await d.from("broadcasts").select("subject,body_html,mode,template,status,schedule_local,timezone").eq("id", p.id).maybeSingle()) as any;
  if (!b) throw new HttpError(404, "Broadcast not found.");
  if (b.status !== "draft") throw new HttpError(409, "Only drafts can be scheduled.");
  if (!b.subject.trim()) throw new HttpError(400, "Add a subject first.");
  if (!b.schedule_local || !b.timezone) throw new HttpError(400, "Pick a date, time and timezone first.");
  const at = zonedToUtc(b.schedule_local, b.timezone);
  if (at.getTime() < Date.now() + 2 * 60_000) throw new HttpError(400, "That time has already passed. Pick a time in the future.");
  const base = await resolveBaseUrl(d, req);
  if (!base) throw new HttpError(500, "Can't work out this app's web address for the links. Set APP_URL in Netlify.");
  await rememberBaseUrl(d, base);
  must(await d.from("broadcasts").update({ status: "scheduled", scheduled_at: at.toISOString(), schedule_error: "" }).eq("id", p.id).eq("status", "draft"));
  return json({ ok: true, scheduled_at: at.toISOString() });
});

route("POST", "/api/broadcasts/:id/unschedule", async ({ d, p }) => {
  const rows = must(await d.from("broadcasts").update({ status: "draft", scheduled_at: null }).eq("id", p.id).eq("status", "scheduled").select("id")) as any[];
  if (!rows.length) throw new HttpError(409, "This broadcast isn't scheduled.");
  return json({ ok: true });
});

route("POST", "/api/broadcasts/:id/step", async ({ d, p }) => json(await processBroadcast(d, p.id, 6000)));

route("POST", "/api/broadcasts/:id/retry-failed", async ({ d, p }) => {
  must(await d.from("broadcast_recipients").update({ status: "pending", error: null }).eq("broadcast_id", p.id).eq("status", "failed"));
  must(await d.from("broadcasts").update({ status: "sending" }).eq("id", p.id).in("status", ["sent", "sending"]));
  return json(await progressOf(d, p.id));
});

route("POST", "/api/broadcasts/:id/cancel", async ({ d, p }) => {
  must(await d.from("broadcast_recipients").update({ status: "skipped", error: "Cancelled before sending" }).eq("broadcast_id", p.id).in("status", ["pending"]));
  must(await d.from("broadcasts").update({ status: "cancelled" }).eq("id", p.id).eq("status", "sending"));
  return json(await progressOf(d, p.id));
});

// ===========================================================================================
// Settings + Gmail status
// ===========================================================================================
route("GET", "/api/settings", async ({ d }) => {
  const s = await getSettings(d);
  return json({ ...s, access_code_configured: !!process.env.APP_ACCESS_CODE, app_url: process.env.APP_URL || process.env.URL || s.app_url || "" });
});

route("PUT", "/api/settings", async ({ d, body }) => {
  const b = await body();
  const rows: { key: string; value: string }[] = [];
  if (b.sender_name !== undefined) rows.push({ key: "sender_name", value: str(b.sender_name, 100) });
  if (b.sender_email !== undefined) {
    const e = str(b.sender_email, 254);
    if (!EMAIL_RE.test(e)) throw new HttpError(400, "Sender email doesn't look right.");
    rows.push({ key: "sender_email", value: e });
  }
  if (b.footer_text !== undefined) rows.push({ key: "footer_text", value: str(b.footer_text, 500) });
  if (b.daily_cap !== undefined) {
    const n = Math.floor(Number(b.daily_cap));
    if (!(n >= 1 && n <= 2000)) throw new HttpError(400, "Daily cap must be between 1 and 2000.");
    rows.push({ key: "daily_cap", value: String(n) });
  }
  if (b.include_contact_details !== undefined) rows.push({ key: "include_contact_details", value: b.include_contact_details ? "true" : "false" });
  if (b.access_code_enabled !== undefined) rows.push({ key: "access_code_enabled", value: b.access_code_enabled ? "true" : "false" });
  if (b.default_tags !== undefined) {
    const ids = (Array.isArray(b.default_tags) ? b.default_tags : []).filter((x: unknown) => typeof x === "string");
    rows.push({ key: "default_tags", value: JSON.stringify(ids) });
  }
  if (rows.length) must(await d.from("settings").upsert(rows, { onConflict: "key" }));
  return json(await getSettings(d));
});

route("GET", "/api/gmail/status", async () => json(await gmailStatus()));

// ===========================================================================================
// Entry point
// ===========================================================================================
export default (req: Request): Promise<Response> => dispatch(req);
