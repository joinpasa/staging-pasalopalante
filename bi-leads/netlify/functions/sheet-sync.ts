// Nightly: wakes up the background function that refreshes the Google Sheet (for Looker Studio).
import type { Config } from "@netlify/functions";
import { db } from "./_lib/db.ts";
import { resolveBaseUrl } from "./_lib/broadcasts.ts";
import { sheetConfig, syncToken } from "./_lib/sheets.ts";

export const config: Config = { schedule: "0 2 * * *" }; // 02:00 UTC every night

export default async (): Promise<void> => {
  if (!sheetConfig().configured) return; // not set up: nothing to do
  const base = await resolveBaseUrl(db());
  if (!base) {
    console.error("sheet sync: no app address known (set APP_URL).");
    return;
  }
  const res = await fetch(`${base}/.netlify/functions/sheet-sync-background`, { method: "POST", headers: { "x-sync-token": syncToken() } });
  console.log("sheet sync started:", res.status);
};
