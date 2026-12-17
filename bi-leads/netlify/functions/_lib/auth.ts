// The shared access code. This is a light "keep it private" gate, not user accounts.
import { timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSettings } from "./db.ts";
import { HttpError } from "./http.ts";

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * The gate is ON only when APP_ACCESS_CODE is set AND the Settings switch is on.
 * To switch it off: untick it in Settings, or empty the APP_ACCESS_CODE variable.
 */
export async function accessRequired(d: SupabaseClient): Promise<boolean> {
  if (!process.env.APP_ACCESS_CODE) return false;
  return (await getSettings(d)).access_code_enabled;
}

export function codeIsValid(req: Request): boolean {
  const expected = process.env.APP_ACCESS_CODE || "";
  const given = req.headers.get("x-access-code") || "";
  return expected !== "" && safeEqual(given, expected);
}

export async function requireAccess(req: Request, d: SupabaseClient): Promise<void> {
  if (!(await accessRequired(d))) return;
  if (!codeIsValid(req)) throw new HttpError(401, "Access code needed.");
}
