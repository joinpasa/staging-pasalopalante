// Runs every 5 minutes. Keeps big broadcasts going after the daily cap resets,
// or if someone closed the browser tab mid-send.
import type { Config } from "@netlify/functions";
import { db } from "./_lib/db.ts";
import { processBroadcast, startBroadcast } from "./_lib/broadcasts.ts";

export const config: Config = { schedule: "*/5 * * * *" };

export default async function handler(): Promise<Response> {
  const d = db();
  const started = Date.now();
  // 1) Scheduled broadcasts whose time has come: freeze the audience and start them.
  const due = await d.from("broadcasts").select("id").eq("status", "scheduled").lte("scheduled_at", new Date().toISOString());
  for (const b of due.data ?? []) {
    try {
      await startBroadcast(d, b.id);
      console.log("scheduled broadcast started", b.id);
    } catch (e) {
      // Couldn't start (e.g. nobody matches any more): put it back as a draft with a note.
      console.error("scheduled broadcast", b.id, "couldn't start", e);
      await d.from("broadcasts").update({ status: "draft", schedule_error: ((e as Error).message || "Couldn't start").slice(0, 300) }).eq("id", b.id).eq("status", "scheduled");
    }
  }

  // 2) Everything that's sending (including drips whose next batch is due).
  const { data } = await d.from("broadcasts").select("id").eq("status", "sending").order("created_at");
  for (const b of data ?? []) {
    const left = 22_000 - (Date.now() - started); // scheduled functions get ~30s
    if (left < 3000) break;
    try {
      const p = await processBroadcast(d, b.id, left);
      console.log("broadcast", b.id, p.status, `sent=${p.sent} pending=${p.pending} failed=${p.failed}`, p.error ?? "");
    } catch (e) {
      console.error("broadcast", b.id, "failed to process", e);
    }
  }
  return new Response("ok");
}
