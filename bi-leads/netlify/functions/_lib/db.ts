// The ONLY place that talks to Supabase. Uses the service role key, which never leaves the server.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Netlify.");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

export type Settings = {
  sender_name: string;
  sender_email: string;
  footer_text: string;
  daily_cap: number;
  access_code_enabled: boolean;
  default_tags: string[];
  include_contact_details: boolean;
  sync_state: string;
  sync_last_at: string;
  sync_last_result: string;
  app_url: string;
};

const DEFAULTS: Settings = {
  sender_name: "Branding Innovations",
  sender_email: "info@brandinginnovations.co.uk",
  footer_text: "Branding Innovations — drinks development consultancy, UK & UAE.",
  daily_cap: 400,
  access_code_enabled: true,
  default_tags: [],
  include_contact_details: false,
  sync_state: "",
  sync_last_at: "",
  sync_last_result: "",
  app_url: "",
};

/** Reads the key/value settings table into one tidy object (with safe defaults). */
export async function getSettings(d: SupabaseClient = db()): Promise<Settings> {
  const { data, error } = await d.from("settings").select("key,value");
  if (error) throw new Error(error.message);
  const raw: Record<string, string> = {};
  for (const row of data ?? []) raw[row.key] = row.value;

  let defaultTags: string[] = [];
  try {
    const parsed = JSON.parse(raw.default_tags || "[]");
    if (Array.isArray(parsed)) defaultTags = parsed.filter((x) => typeof x === "string");
  } catch {
    /* ignore bad JSON */
  }
  const cap = parseInt(raw.daily_cap, 10);
  return {
    sender_name: raw.sender_name || DEFAULTS.sender_name,
    sender_email: raw.sender_email || DEFAULTS.sender_email,
    footer_text: raw.footer_text ?? DEFAULTS.footer_text,
    daily_cap: Number.isFinite(cap) && cap > 0 ? cap : DEFAULTS.daily_cap,
    access_code_enabled: raw.access_code_enabled !== "false",
    default_tags: defaultTags,
    include_contact_details: raw.include_contact_details === "true", // privacy: OFF unless switched on
    sync_state: raw.sync_state || "",
    sync_last_at: raw.sync_last_at || "",
    sync_last_result: raw.sync_last_result || "",
    app_url: raw.app_url || "",
  };
}
