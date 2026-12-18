// Shapes of the data the API returns.
export type Stage = "New" | "Won" | "Dropped";
export const STAGES: Stage[] = ["New", "Won", "Dropped"];

export type Source = { id: string; name: string };
export type Tag = { id: string; name: string; colour: string; lead_count?: number };

export type LeadRow = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  stage: Stage;
  subscribed: boolean;
  marketing_consent: boolean;
  next_follow_up: string | null;
  created_at: string;
  source: Source | null;
  tag_ids: string[];
};

export type Note = { id: string; text: string; created_at: string };
export type LeadDetail = LeadRow & { details: Record<string, unknown>; notes: Note[]; source_id: string };

export type AudienceFilter = { tag_id?: string; source_id?: string; stage?: string };

export type Progress = {
  status: "draft" | "scheduled" | "sending" | "sent" | "cancelled";
  total: number; sent: number; pending: number; failed: number; skipped: number;
  waiting_for_cap: boolean; sent_last_24h: number; daily_cap: number; error?: string;
  waiting_for_batch?: boolean; next_batch_at?: string | null; scheduled_at?: string | null; timezone?: string;
  drip?: { enabled: boolean; batch_size: number; interval_minutes: number; limit: number };
};

export type BroadcastRow = {
  id: string; subject: string; status: string; audience: string;
  created_at: string; sent_at: string | null;
  total: number; sent: number; pending: number; failed: number;
  unsubscribed?: number; unique_clickers?: number; mode?: string;
};

export type ImageRow = { id: string; url: string; filename: string; size_bytes: number; content_type: string; created_at: string };
export type ImageTemplate = { image_url: string; link: string; alt: string; text_above: string; text_below: string };
export const EMPTY_TEMPLATE: ImageTemplate = { image_url: "", link: "", alt: "", text_above: "", text_below: "" };
export type ShortLink = { id: string; slug: string; destination: string; created_at: string; total_clicks: number; unique_clicks: number; last_click: string | null };

export type Recipient = {
  lead_id: string; status: string; error: string | null; sent_at: string | null;
  lead: { name: string; email: string } | null;
};

export type SettingsData = {
  sender_name: string; sender_email: string; footer_text: string; daily_cap: number;
  access_code_enabled: boolean; default_tags: string[];
  access_code_configured: boolean; app_url: string;
  include_contact_details: boolean; sync_last_at: string; sync_last_result: string; sync_state: string;
};
