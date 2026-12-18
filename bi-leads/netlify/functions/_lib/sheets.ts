// Nightly Google Sheet sync: overwrites four tabs (Leads, Broadcasts, Clicks, Daily Summary).
// Uses a Google service account; no extra libraries (we sign the login token ourselves).
import { createHash, createSign } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSettings } from "./db.ts";
import { must } from "./http.ts";

export type ServiceAccount = { client_email: string; private_key: string };
type Cell = string | number | boolean | null;

// ---------------------------------------------------------------------------------------------
// Service account + Google login
// ---------------------------------------------------------------------------------------------

/**
 * GOOGLE_SERVICE_ACCOUNT_JSON may be the full key file, just {"client_email","private_key"}
 * (shorter, handy because Netlify limits how much environment-variable text a site can hold),
 * or either of those base64-encoded.
 */
export function parseServiceAccount(raw: string | undefined): ServiceAccount | null {
  let text = (raw || "").trim();
  if (!text) return null;
  if (!text.startsWith("{")) {
    try {
      text = Buffer.from(text, "base64").toString("utf8").trim();
    } catch {
      return null;
    }
  }
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    try {
      json = JSON.parse(text.replace(/\r?\n/g, "\\n")); // real line breaks pasted inside the key
    } catch {
      return null;
    }
  }
  const key = typeof json?.private_key === "string" ? json.private_key.replace(/\\n/g, "\n") : "";
  if (typeof json?.client_email !== "string" || !key.includes("BEGIN PRIVATE KEY")) return null;
  return { client_email: json.client_email, private_key: key };
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

export function signJwt(sa: ServiceAccount, scope: string, nowMs = Date.now()): string {
  const iat = Math.floor(nowMs / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: sa.client_email, scope, aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(sa.private_key);
  return `${head}.${claim}.${b64url(sig)}`;
}

async function accessToken(sa: ServiceAccount): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: signJwt(sa, "https://www.googleapis.com/auth/spreadsheets"),
    }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(`Google refused the service account login: ${data.error_description || data.error || res.status}`);
  return data.access_token;
}

// ---------------------------------------------------------------------------------------------
// Sheets API
// ---------------------------------------------------------------------------------------------

/** Text that starts with = + - @ would run as a formula in a Sheet. Make it plain text. */
export function safeCell(v: Cell): Cell {
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(v)) return "'" + v;
  return v;
}

async function sheetsCall(token: string, url: string, init: RequestInit = {}, sheetEmail = ""): Promise<any> {
  const res = await fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" } });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Google Sheets error ${res.status}`;
    if (res.status === 403 || res.status === 404) throw new Error(`${msg}. Check SHEET_ID, and that the sheet is shared (as Editor) with ${sheetEmail}.`);
    throw new Error(msg);
  }
  return data;
}

export type Tab = { name: string; rows: Cell[][] };

export async function writeTabs(sa: ServiceAccount, sheetId: string, tabs: Tab[]): Promise<void> {
  const token = await accessToken(sa);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}`;
  const call = (path: string, init?: RequestInit) => sheetsCall(token, base + path, init, sa.client_email);

  const meta = await call("?fields=sheets.properties.title");
  const existing = new Set<string>((meta.sheets ?? []).map((s: any) => s.properties.title));
  const missing = tabs.filter((t) => !existing.has(t.name));
  if (missing.length) {
    await call(":batchUpdate", { method: "POST", body: JSON.stringify({ requests: missing.map((t) => ({ addSheet: { properties: { title: t.name } } })) }) });
  }
  await call("/values:batchClear", { method: "POST", body: JSON.stringify({ ranges: tabs.map((t) => `'${t.name}'`) }) });

  for (const tab of tabs) {
    for (let i = 0; i < tab.rows.length; i += 2000) {
      const values = tab.rows.slice(i, i + 2000).map((r) => r.map(safeCell));
      await call(`/values/${encodeURIComponent(`'${tab.name}'!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
        method: "POST",
        body: JSON.stringify({ majorDimension: "ROWS", values }),
      });
    }
  }
}

// ---------------------------------------------------------------------------------------------
// What goes in the tabs
// ---------------------------------------------------------------------------------------------

const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : "");
const dateTime = (iso?: string | null) => (iso ? iso.slice(0, 19).replace("T", " ") : "");

async function fetchAll<T = any>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const rows = must(await page(from, from + 999)) as T[];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}

export async function buildTabs(d: SupabaseClient, includeContacts: boolean): Promise<Tab[]> {
  const [leads, clicks, broadcasts, bStats, cStats, tags, sources] = await Promise.all([
    fetchAll((a, b) =>
      d.from("leads")
        .select("id,name,email,whatsapp,stage,subscribed,marketing_consent,next_follow_up,created_at,updated_at,source:sources(name),tags:lead_tags(tag:tags(name))")
        .order("created_at").order("id").range(a, b)),
    fetchAll((a, b) =>
      d.from("link_clicks")
        .select("id,clicked_at,url,lead_id,broadcast_id,broadcast:broadcasts(subject),short:short_links(slug),lead:leads(email,source:sources(name))")
        .eq("is_bot", false).order("clicked_at").order("id").range(a, b)),
    fetchAll((a, b) => d.from("broadcasts").select("id,subject,status,audience_filter,created_at,sent_at").order("created_at").range(a, b)),
    fetchAll((a, b) => d.from("broadcast_stats").select("*").range(a, b)),
    fetchAll((a, b) => d.from("broadcast_click_stats").select("*").range(a, b)),
    must(await d.from("tags").select("id,name")) as { id: string; name: string }[],
    must(await d.from("sources").select("id,name")) as { id: string; name: string }[],
  ]);

  // --- Leads (no personal details unless the setting is on) ---
  const clickCount = new Map<string, number>();
  for (const c of clicks) if (c.lead_id) clickCount.set(c.lead_id, (clickCount.get(c.lead_id) ?? 0) + 1);
  const leadHead = ["lead_id", ...(includeContacts ? ["name", "email", "whatsapp"] : []), "source", "tags", "stage", "subscribed", "marketing_consent", "created_date", "updated_date", "next_follow_up", "clicks"];
  const leadRows: Cell[][] = leads.map((l: any) => [
    l.id,
    ...(includeContacts ? [l.name, l.email, l.whatsapp] : []),
    l.source?.name ?? "",
    (l.tags ?? []).map((t: any) => t.tag?.name).filter(Boolean).sort().join("; "),
    l.stage, l.subscribed, l.marketing_consent,
    day(l.created_at), day(l.updated_at), l.next_follow_up ?? "",
    clickCount.get(l.id) ?? 0,
  ]);

  // --- Broadcasts ---
  const tagName = new Map(tags.map((t) => [t.id, t.name]));
  const sourceName = new Map(sources.map((s) => [s.id, s.name]));
  const bs = new Map(bStats.map((s: any) => [s.broadcast_id, s]));
  const cs = new Map(cStats.map((s: any) => [s.broadcast_id, s]));
  const audience = (f: any) => {
    const bits: string[] = [];
    if (f?.tag_id) bits.push("Tag: " + (tagName.get(f.tag_id) ?? "(deleted)"));
    if (f?.source_id) bits.push("Source: " + (sourceName.get(f.source_id) ?? "(deleted)"));
    if (f?.stage) bits.push("Stage: " + f.stage);
    return bits.length ? bits.join(" · ") : "All subscribed leads";
  };
  const broadcastRows: Cell[][] = broadcasts.map((b: any) => {
    const s: any = bs.get(b.id) ?? {};
    const c: any = cs.get(b.id) ?? {};
    return [b.id, b.subject, b.status, audience(b.audience_filter), day(b.created_at), day(b.sent_at),
      Number(s.total ?? 0), Number(s.sent ?? 0), Number(s.failed ?? 0), Number(s.unsubscribed ?? 0), Number(c.unique_clickers ?? 0), Number(c.total_clicks ?? 0)];
  });

  // --- Clicks (real clicks only: bots are left out) ---
  const clickHead = ["click_id", "clicked_at", "clicked_date", "broadcast_id", "broadcast_subject", "short_link", "url", "lead_id", ...(includeContacts ? ["lead_email"] : []), "lead_source"];
  const clickRows: Cell[][] = clicks.map((c: any) => [
    c.id, dateTime(c.clicked_at), day(c.clicked_at), c.broadcast_id ?? "", c.broadcast?.subject ?? "", c.short?.slug ?? "", c.url, c.lead_id ?? "",
    ...(includeContacts ? [c.lead?.email ?? ""] : []), c.lead?.source?.name ?? "",
  ]);

  // --- Daily Summary (long format: easy to filter by "metric" in Looker Studio) ---
  const summary = new Map<string, number>();
  const bump = (date: string, metric: string, dim: string) => {
    const k = [date, metric, dim].join("\u0000");
    summary.set(k, (summary.get(k) ?? 0) + 1);
  };
  const stageCounts: Record<string, number> = { New: 0, Won: 0, Dropped: 0 };
  for (const l of leads as any[]) {
    bump(day(l.created_at), "new_leads", l.source?.name ?? "Unknown");
    stageCounts[l.stage] = (stageCounts[l.stage] ?? 0) + 1;
  }
  for (const c of clicks as any[]) bump(day(c.clicked_at), "clicks", "all");
  const summaryRows: Cell[][] = [...summary.entries()]
    .map(([k, v]) => [...k.split("\u0000"), v] as Cell[])
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[1]).localeCompare(String(b[1])) || String(a[2]).localeCompare(String(b[2])));
  const today = new Date().toISOString().slice(0, 10);
  for (const [stage, n] of Object.entries(stageCounts)) summaryRows.push([today, "stage_count", stage, n]);

  return [
    { name: "Leads", rows: [leadHead, ...leadRows] },
    { name: "Broadcasts", rows: [["broadcast_id", "subject", "status", "audience", "created_date", "sent_date", "recipients", "sent", "failed", "unsubscribed", "unique_clickers", "total_clicks"], ...broadcastRows] },
    { name: "Clicks", rows: [clickHead, ...clickRows] },
    { name: "Daily Summary", rows: [["date", "metric", "dimension", "value"], ...summaryRows] },
  ];
}

// ---------------------------------------------------------------------------------------------
// Running a sync + remembering the result
// ---------------------------------------------------------------------------------------------

/** Token that lets the app (and the nightly job) start the background sync, nobody else. */
export function syncToken(): string {
  return createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY || ""}:sheet-sync`).digest("hex");
}

export function sheetConfig() {
  const sa = parseServiceAccount(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const sheetId = (process.env.SHEET_ID || "").trim();
  return { sa, sheetId, configured: !!(sa && sheetId), serviceAccountEmail: sa?.client_email ?? "" };
}

async function remember(d: SupabaseClient, values: Record<string, string>) {
  await d.from("settings").upsert(Object.entries(values).map(([key, value]) => ({ key, value })), { onConflict: "key" });
}

export async function runSheetSync(d: SupabaseClient): Promise<{ ok: boolean; message: string }> {
  const { sa, sheetId, configured } = sheetConfig();
  const finish = async (ok: boolean, message: string) => {
    await remember(d, { sync_state: "", sync_last_at: new Date().toISOString(), sync_last_result: (ok ? "OK: " : "Failed: ") + message });
    return { ok, message };
  };
  if (!configured || !sa) {
    return finish(false, "Not set up. Add GOOGLE_SERVICE_ACCOUNT_JSON and SHEET_ID in Netlify.");
  }
  try {
    await remember(d, { sync_state: "running:" + new Date().toISOString() });
    const settings = await getSettings(d);
    const tabs = await buildTabs(d, settings.include_contact_details);
    await writeTabs(sa, sheetId, tabs);
    const counts = tabs.map((t) => `${t.name} ${Math.max(0, t.rows.length - 1)}`).join(", ");
    return finish(true, `${counts}${settings.include_contact_details ? " (with contact details)" : " (no contact details)"}`);
  } catch (e) {
    return finish(false, ((e as Error).message || "Unknown error").slice(0, 400));
  }
}
