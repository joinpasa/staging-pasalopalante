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
  status: "draft" | "sending" | "sent" | "cancelled";
  total: number; sent: number; pending: number; failed: number; skipped: number;
  waiting_for_cap: boolean; sent_last_24h: number; daily_cap: number; error?: string;
};

export type BroadcastRow = {
  id: string; subject: string; status: string; audience: string;
  created_at: string; sent_at: string | null;
  total: number; sent: number; pending: number; failed: number;
};

export type Recipient = {
  lead_id: string; status: string; error: string | null; sent_at: string | null;
  lead: { name: string; email: string } | null;
};

export type SettingsData = {
  sender_name: string; sender_email: string; footer_text: string; daily_cap: number;
  access_code_enabled: boolean; default_tags: string[];
  access_code_configured: boolean; app_url: string;
};
