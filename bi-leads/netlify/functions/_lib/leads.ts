// Shared lead logic used by the website capture endpoint, CSV import and manual entry.
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSettings } from "./db.ts";
import { HttpError, must } from "./http.ts";

const COLOURS = ["#2563eb", "#7c3aed", "#db2777", "#dc2626", "#d97706", "#059669", "#0891b2", "#64748b"];

/** "UK website contact form" and "uk-website-contact-form" should match. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export async function resolveSourceId(d: SupabaseClient, name: string, fallback: string): Promise<{ id: string; matched: boolean }> {
  const sources: { id: string; name: string }[] = must(await d.from("sources").select("id,name"));
  const find = (n: string) => sources.find((s) => norm(s.name) === norm(n));
  const hit = name ? find(name) : undefined;
  if (hit) return { id: hit.id, matched: true };
  const fb = find(fallback) ?? find("Other") ?? sources[0];
  if (!fb) throw new HttpError(500, "No sources exist. Run the database migration.");
  return { id: fb.id, matched: false };
}

/** Finds tags by name. Unknown names are created when createMissing is true. */
export async function resolveTagIds(d: SupabaseClient, names: string[], createMissing = true): Promise<string[]> {
  if (!names.length) return [];
  const tags: { id: string; name: string }[] = must(await d.from("tags").select("id,name"));
  const ids: string[] = [];
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    const hit = tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (hit) {
      ids.push(hit.id);
    } else if (createMissing) {
      const { data, error } = await d.from("tags").insert({ name, colour: COLOURS[tags.length % COLOURS.length] }).select("id,name").single();
      if (error?.code === "23505") {
        // Someone created it a moment ago; look it up again.
        const again = must(await d.from("tags").select("id,name").ilike("name", name).limit(1));
        if (again[0]) ids.push(again[0].id);
      } else if (data) {
        tags.push(data);
        ids.push(data.id);
      }
    }
  }
  return [...new Set(ids)];
}

export async function addTags(d: SupabaseClient, leadId: string, tagIds: string[]): Promise<void> {
  if (!tagIds.length) return;
  must(
    await d
      .from("lead_tags")
      .upsert(tagIds.map((tag_id) => ({ lead_id: leadId, tag_id })), { onConflict: "lead_id,tag_id", ignoreDuplicates: true }),
  );
}

export async function addNote(d: SupabaseClient, leadId: string, text: string): Promise<void> {
  must(await d.from("notes").insert({ lead_id: leadId, text: text.slice(0, 5000) }));
}

export type LeadInput = {
  name?: string;
  email: string;
  whatsapp?: string;
  /** Either a source id, or a source name to look up. */
  sourceId?: string;
  sourceName?: string;
  fallbackSource?: string;
  tagNames?: string[];
  tagIds?: string[];
  consent?: boolean;
  details?: Record<string, unknown>;
  /** Added as a dated note on the lead. */
  note?: string;
  createMissingTags?: boolean;
};

/**
 * Creates the lead, or — if that email already exists — updates it instead of duplicating:
 * fills blank fields, merges details, adds tags and a note. It never re-subscribes someone
 * who unsubscribed, and never removes consent.
 */
export async function upsertLead(d: SupabaseClient, input: LeadInput, attempt = 0): Promise<{ id: string; created: boolean; sourceMatched: boolean }> {
  const email = input.email.trim().toLowerCase();
  const source = input.sourceId
    ? { id: input.sourceId, matched: true }
    : await resolveSourceId(d, input.sourceName || "", input.fallbackSource || "Manual entry");
  const tagIds = [...(input.tagIds ?? []), ...(await resolveTagIds(d, input.tagNames ?? [], input.createMissingTags ?? true))];

  const existing = must(
    await d.from("leads").select("id,name,whatsapp,marketing_consent,details").eq("email", email).maybeSingle(),
  ) as { id: string; name: string; whatsapp: string; marketing_consent: boolean; details: Record<string, unknown> } | null;

  if (!existing) {
    const defaults = (await getSettings(d)).default_tags;
    const ins = await d
      .from("leads")
      .insert({
        name: input.name || "",
        email,
        whatsapp: input.whatsapp || "",
        source_id: source.id,
        marketing_consent: !!input.consent,
        details: input.details ?? {},
      })
      .select("id")
      .single();
    if (ins.error?.code === "23505" && attempt < 2) return upsertLead(d, input, attempt + 1); // lost a race: now it exists
    const lead = must(ins) as { id: string };
    await addTags(d, lead.id, [...new Set([...tagIds, ...defaults])]);
    if (input.note) await addNote(d, lead.id, input.note);
    return { id: lead.id, created: true, sourceMatched: source.matched };
  }

  const patch: Record<string, unknown> = {};
  if (!existing.name && input.name) patch.name = input.name;
  if (!existing.whatsapp && input.whatsapp) patch.whatsapp = input.whatsapp;
  if (input.consent && !existing.marketing_consent) patch.marketing_consent = true;
  if (input.details && Object.keys(input.details).length) patch.details = { ...existing.details, ...input.details };
  if (Object.keys(patch).length) must(await d.from("leads").update(patch).eq("id", existing.id));
  await addTags(d, existing.id, tagIds);
  if (input.note) await addNote(d, existing.id, input.note);
  return { id: existing.id, created: false, sourceMatched: source.matched };
}
