// Broadcast (newsletter) logic: who gets it, and sending it in safe batches.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSettings } from "./db.ts";
import { HttpError, chunk, must } from "./http.ts";
import { appBaseUrl, buildEmail, slugify } from "./emails.ts";
import { randomBytes } from "node:crypto";
import { GmailAuthError, GmailError, sendEmail } from "./gmail.ts";

export type AudienceFilter = { tag_id?: string; source_id?: string; stage?: string };

export function cleanFilter(raw: unknown): AudienceFilter {
  const f = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: AudienceFilter = {};
  if (typeof f.tag_id === "string" && f.tag_id) out.tag_id = f.tag_id;
  if (typeof f.source_id === "string" && f.source_id) out.source_id = f.source_id;
  if (typeof f.stage === "string" && ["New", "Won", "Dropped"].includes(f.stage)) out.stage = f.stage;
  return out;
}

/** Public address of this app, used for unsubscribe + tracked links. Request address wins; then env; then what we saved last time. */
export async function resolveBaseUrl(d: SupabaseClient, req?: Request): Promise<string> {
  const env = (process.env.APP_URL || "").replace(/\/+$/, "");
  if (env) return env;
  if (req) {
    const o = new URL(req.url);
    const host = req.headers.get("x-forwarded-host") || o.host;
    const proto = req.headers.get("x-forwarded-proto") || o.protocol.replace(":", "");
    if (host && !/^(localhost|127\.)/.test(host)) return `${proto}://${host}`;
  }
  const url = appBaseUrl();
  if (url) return url;
  return (await getSettings(d)).app_url.replace(/\/+$/, "");
}

/** Remember the app address so scheduled sending (which has no browser request) still builds correct links. */
export async function rememberBaseUrl(d: SupabaseClient, base: string) {
  if (!base) return;
  await d.from("settings").upsert({ key: "app_url", value: base }, { onConflict: "key" });
}

/** A fresh unguessable code for one recipient + one link. The leading "_" marks it as a tracked link. */
export const newTrackCode = () => "_" + randomBytes(9).toString("base64url");

/**
 * Makes a `track()` function for one email: every distinct destination gets its own code, and the
 * rows are saved (before sending) so a click can always be matched to the person and the broadcast.
 */
export function makeTracker(base: string, broadcastId: string | null, leadId: string | null, isTest: boolean) {
  const rows: { code: string; broadcast_id: string | null; lead_id: string | null; url: string; is_test: boolean }[] = [];
  const seen = new Map<string, string>();
  const track = (url: string) => {
    let code = seen.get(url);
    if (!code) {
      code = newTrackCode();
      seen.set(url, code);
      rows.push({ code, broadcast_id: broadcastId, lead_id: leadId, url, is_test: isTest });
    }
    return `${base}/go/${code}`;
  };
  return { track, rows };
}

/** Base query: ONLY people who are subscribed AND gave marketing consent, plus the chosen filters. */
function audienceQuery(d: SupabaseClient, f: AudienceFilter, countOnly: boolean) {
  let q = d
    .from("leads")
    .select(f.tag_id ? "id, lead_tags!inner(tag_id)" : "id", countOnly ? { count: "exact", head: true } : undefined)
    .eq("subscribed", true)
    .eq("marketing_consent", true);
  if (f.source_id) q = q.eq("source_id", f.source_id);
  if (f.stage) q = q.eq("stage", f.stage);
  if (f.tag_id) q = q.eq("lead_tags.tag_id", f.tag_id);
  return q;
}

export async function audienceCount(d: SupabaseClient, f: AudienceFilter): Promise<number> {
  const { count, error } = await audienceQuery(d, f, true);
  if (error) throw new HttpError(500, error.message);
  return count ?? 0;
}

export async function audienceIds(d: SupabaseClient, f: AudienceFilter): Promise<string[]> {
  const ids: string[] = [];
  for (let from = 0; ; from += 1000) {
    const rows = must(await audienceQuery(d, f, false).order("id").range(from, from + 999)) as unknown as { id: string }[];
    ids.push(...rows.map((r) => r.id));
    if (rows.length < 1000) break;
  }
  return ids;
}

/** Emails sent in the last 24 hours (Gmail's limit is a rolling day, so we count the same way). */
export async function sentLast24h(d: SupabaseClient): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error } = await d
    .from("broadcast_recipients")
    .select("lead_id", { count: "exact", head: true })
    .eq("status", "sent")
    .gte("sent_at", since);
  if (error) throw new HttpError(500, error.message);
  return count ?? 0;
}

export type Progress = {
  status: string;
  total: number;
  sent: number;
  pending: number;
  failed: number;
  skipped: number;
  /** True when the daily cap stopped us; sending resumes automatically later. */
  waiting_for_cap: boolean;
  sent_last_24h: number;
  daily_cap: number;
  /** Drip sending: waiting for the next batch time. */
  waiting_for_batch: boolean;
  next_batch_at: string | null;
  drip: { enabled: boolean; batch_size: number; interval_minutes: number; limit: number };
  scheduled_at: string | null;
  timezone: string;
  error?: string;
};

export async function progressOf(d: SupabaseClient, id: string): Promise<Progress> {
  const b = must(await d.from("broadcasts").select("status,drip_enabled,drip_batch_size,drip_interval_minutes,drip_limit,next_batch_at,batch_started_at,scheduled_at,timezone").eq("id", id).maybeSingle()) as any;
  if (!b) throw new HttpError(404, "Broadcast not found.");
  const stats = (must(await d.from("broadcast_stats").select("*").eq("broadcast_id", id).maybeSingle()) ?? {}) as Record<string, number>;
  const [used, settings] = await Promise.all([sentLast24h(d), getSettings(d)]);
  return {
    status: b.status,
    total: Number(stats.total ?? 0),
    sent: Number(stats.sent ?? 0),
    pending: Number(stats.pending ?? 0),
    failed: Number(stats.failed ?? 0),
    skipped: Number(stats.skipped ?? 0),
    waiting_for_cap: false,
    sent_last_24h: used,
    daily_cap: settings.daily_cap,
    waiting_for_batch: b.status === "sending" && b.drip_enabled && !b.batch_started_at && !!b.next_batch_at && Date.parse(b.next_batch_at) > Date.now(),
    next_batch_at: b.next_batch_at ?? null,
    drip: { enabled: !!b.drip_enabled, batch_size: b.drip_batch_size, interval_minutes: b.drip_interval_minutes, limit: b.drip_limit },
    scheduled_at: b.scheduled_at ?? null,
    timezone: b.timezone ?? "",
  };
}

/** Freezes the audience into broadcast_recipients and flips the broadcast to "sending". */
export async function startBroadcast(d: SupabaseClient, id: string, req?: Request): Promise<void> {
  const b = must(await d.from("broadcasts").select("*").eq("id", id).maybeSingle()) as
    | { id: string; subject: string; body_html: string; audience_filter: unknown; status: string; utm_campaign: string; drip_enabled: boolean; drip_limit: number }
    | null;
  if (!b) throw new HttpError(404, "Broadcast not found.");
  if (b.status !== "draft" && b.status !== "scheduled") throw new HttpError(409, "This broadcast has already been sent (or is sending).");
  if (!b.subject.trim()) throw new HttpError(400, "Add a subject first.");
  if (!b.body_html.replace(/<[^>]*>/g, "").trim()) throw new HttpError(400, "The email is empty. Write something first.");

  const base = await resolveBaseUrl(d, req);
  if (!base) throw new HttpError(500, "Can't work out this app's web address for the links. Set APP_URL in Netlify.");

  let ids = await audienceIds(d, cleanFilter(b.audience_filter));
  // Drip with a total limit: only that many people are in this send.
  if (b.drip_enabled && b.drip_limit > 0) ids = ids.slice(0, b.drip_limit);
  if (!ids.length) throw new HttpError(400, "Nobody matches this audience (people need to be subscribed and have given marketing consent).");

  // Claim the draft first so a double-click can't start it twice.
  await rememberBaseUrl(d, base);
  const claimed = must(await d.from("broadcasts").update({ status: "sending", utm_campaign: b.utm_campaign?.trim() || slugify(b.subject), batch_started_at: null, next_batch_at: null, schedule_error: "" }).eq("id", id).in("status", ["draft", "scheduled"]).select("id"));
  if (!claimed.length) throw new HttpError(409, "This broadcast is already sending.");

  try {
    for (const part of chunk(ids, 500)) {
      must(await d.from("broadcast_recipients").insert(part.map((lead_id) => ({ broadcast_id: id, lead_id }))));
    }
  } catch (e) {
    await d.from("broadcast_recipients").delete().eq("broadcast_id", id);
    await d.from("broadcasts").update({ status: b.status }).eq("id", id);
    throw e;
  }
}

type LeadRow = { id: string; name: string; email: string; subscribed: boolean; marketing_consent: boolean; unsubscribe_token: string };

/**
 * Sends as many pending emails as fit in `budgetMs` and the daily cap, then returns progress.
 * Safe to call repeatedly and from several places at once (the browser and the scheduled function):
 * each recipient is "claimed" in the database first, so nobody is emailed twice.
 */
export async function processBroadcast(d: SupabaseClient, id: string, budgetMs: number): Promise<Progress> {
  const started = Date.now();
  const b = must(await d.from("broadcasts").select("*").eq("id", id).maybeSingle()) as
    | { id: string; subject: string; body_html: string; status: string; mode: string; utm_campaign: string; drip_enabled: boolean; drip_batch_size: number; drip_interval_minutes: number; batch_started_at: string | null; next_batch_at: string | null }
    | null;
  if (!b) throw new HttpError(404, "Broadcast not found.");
  if (b.status !== "sending") return progressOf(d, id);

  const settings = await getSettings(d);
  const base = await resolveBaseUrl(d);
  let room = settings.daily_cap - (await sentLast24h(d));
  let stop = false;
  let error: string | undefined;

  // --- Drip: only send inside a batch, then wait until the next one is due. ---
  let batchStart: string | null = b.batch_started_at;
  const batchUsed = async (since: string): Promise<number> => {
    const [sent, inFlight] = await Promise.all([
      d.from("broadcast_recipients").select("lead_id", { count: "exact", head: true }).eq("broadcast_id", id).eq("status", "sent").gte("sent_at", since),
      d.from("broadcast_recipients").select("lead_id", { count: "exact", head: true }).eq("broadcast_id", id).eq("status", "sending"),
    ]);
    return (sent.count ?? 0) + (inFlight.count ?? 0);
  };
  const endBatch = async (startedIso: string) => {
    // The next batch starts one interval after this one STARTED (keeps a steady rhythm).
    const next = Math.max(Date.parse(startedIso) + b.drip_interval_minutes * 60_000, Date.now());
    await d.from("broadcasts").update({ batch_started_at: null, next_batch_at: new Date(next).toISOString() }).eq("id", id);
  };
  if (b.drip_enabled) {
    if (!batchStart) {
      if (b.next_batch_at && Date.parse(b.next_batch_at) > Date.now()) {
        const p = await progressOf(d, id);
        return p; // not time yet
      }
      // Start a new batch. Only one caller wins this update, so two tabs can't both start it.
      const nowIso = new Date().toISOString();
      const won = must(await d.from("broadcasts").update({ batch_started_at: nowIso }).eq("id", id).is("batch_started_at", null).select("id")) as any[];
      if (!won.length) return progressOf(d, id);
      batchStart = nowIso;
    }
  }
  const batchRoom = async (): Promise<number> => (b.drip_enabled && batchStart ? b.drip_batch_size - (await batchUsed(batchStart)) : Infinity);

  while (!stop && room > 0 && Date.now() - started < budgetMs) {
    const slots = await batchRoom();
    if (slots <= 0) break;
    const claimed = must(await d.rpc("claim_recipients", { p_broadcast: id, p_limit: Math.min(5, room, slots) })) as string[];
    if (!claimed?.length) break;

    const leads = must(
      await d.from("leads").select("id,name,email,subscribed,marketing_consent,unsubscribe_token").in("id", claimed),
    ) as LeadRow[];
    const byId = new Map(leads.map((l) => [l.id, l]));

    await Promise.all(
      claimed.map(async (leadId) => {
        const lead = byId.get(leadId);
        const mark = (status: string, err?: string) =>
          d
            .from("broadcast_recipients")
            .update({ status, error: err ?? null, sent_at: status === "sent" ? new Date().toISOString() : null, claimed_at: null })
            .eq("broadcast_id", id)
            .eq("lead_id", leadId);

        // Re-check at the last moment: they may have unsubscribed since we built the list.
        if (!lead || !lead.subscribed || !lead.marketing_consent) {
          await mark("skipped", "No longer subscribed or no marketing consent");
          return;
        }
        try {
          const tracker = makeTracker(base, id, lead.id, false);
          const mail = buildEmail({
            subject: b.subject, bodyHtml: b.body_html, mode: b.mode, lead, settings,
            broadcastId: id, utmCampaign: b.utm_campaign, baseUrl: base, track: tracker.track,
          });
          // Save the links first, so a click is never lost even if it arrives a moment after sending.
          if (tracker.rows.length) must(await d.from("tracked_links").insert(tracker.rows));
          // One email per person: the only address in "To" is theirs. No CC, no BCC.
          await sendEmail({
            fromName: settings.sender_name,
            fromEmail: settings.sender_email,
            to: lead.email,
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
            unsubscribeUrl: mail.unsubscribeUrl,
          });
          room -= 1;
          await mark("sent");
        } catch (e) {
          const quota = e instanceof GmailError && e.quota;
          if (e instanceof GmailAuthError || quota) {
            // Not this person's fault: put them back in the queue and stop for now.
            stop = true;
            error = e instanceof GmailAuthError ? `Gmail isn't connected: ${e.message}` : "Gmail says we've hit its sending limit. Will retry later.";
            await d.from("broadcast_recipients").update({ status: "pending", claimed_at: null }).eq("broadcast_id", id).eq("lead_id", leadId);
          } else {
            await mark("failed", ((e as Error).message || "Unknown error").slice(0, 300));
          }
        }
      }),
    );
  }

  // Drip: batch full (or nothing left)? Close it and schedule the next one.
  if (b.drip_enabled && batchStart && !error && (await batchRoom()) <= 0) await endBatch(batchStart);

  // Finished? (nothing pending or mid-send)
  const progress = await progressOf(d, id);
  if (progress.pending === 0 && progress.status === "sending") {
    await d.from("broadcasts").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", id);
    progress.status = "sent";
  }
  progress.waiting_for_cap = progress.status === "sending" && !error && !progress.waiting_for_batch && progress.sent_last_24h >= progress.daily_cap;
  if (error) progress.error = error;
  return progress;
}
