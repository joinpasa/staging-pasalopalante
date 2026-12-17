// Runs every 5 minutes. Keeps big broadcasts going after the daily cap resets,
// or if someone closed the browser tab mid-send.
import type { Config } from "@netlify/functions";
import { db } from "./_lib/db.ts";
import { processBroadcast } from "./_lib/broadcasts.ts";

export const config: Config = { schedule: "*/5 * * * *" };

export default async function handler(): Promise<Response> {
  const d = db();
  const started = Date.now();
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
