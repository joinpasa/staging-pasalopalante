// Scheduling helpers: turn "date + time + timezone" into a real moment, and validate drip settings.
import { HttpError } from "./http.ts";

export function validTimezone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** How far ahead of UTC the clock in `tz` is at that moment, in ms. */
function offsetMs(at: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(at));
  const g = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - Math.floor(at / 1000) * 1000;
}

/** "2026-12-20T09:00" as wall-clock time in `tz` → the real UTC instant. */
export function zonedToUtc(local: string, tz: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m || !validTimezone(tz)) throw new HttpError(400, "Pick a valid date, time and timezone.");
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let utc = wall - offsetMs(wall, tz);
  utc = wall - offsetMs(utc, tz); // second pass handles daylight-saving edges
  return new Date(utc);
}

export type Delivery = {
  send_mode: "now" | "schedule";
  schedule_local: string;
  timezone: string;
  drip_enabled: boolean;
  drip_batch_size: number;
  drip_interval_minutes: number;
  drip_limit: number;
};

const int = (v: unknown, def: number, min: number, max: number, what: string): number => {
  if (v === undefined || v === null || v === "") return def;
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < min || n > max) throw new HttpError(400, `${what} must be between ${min} and ${max}.`);
  return n;
};

/** Picks out and checks the delivery fields that were posted. Only returns the ones that were given. */
export function cleanDelivery(b: Record<string, unknown>): Partial<Delivery> {
  const out: Partial<Delivery> = {};
  if (b.send_mode !== undefined) out.send_mode = b.send_mode === "schedule" ? "schedule" : "now";
  if (b.schedule_local !== undefined) {
    const s = typeof b.schedule_local === "string" ? b.schedule_local.trim() : "";
    if (s && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) throw new HttpError(400, "Pick a valid date and time.");
    out.schedule_local = s;
  }
  if (b.timezone !== undefined) {
    const tz = typeof b.timezone === "string" ? b.timezone.trim() : "";
    if (tz && !validTimezone(tz)) throw new HttpError(400, "That timezone isn't recognised.");
    out.timezone = tz;
  }
  if (b.drip_enabled !== undefined) out.drip_enabled = !!b.drip_enabled;
  if (b.drip_batch_size !== undefined) out.drip_batch_size = int(b.drip_batch_size, 50, 1, 2000, "Emails per batch");
  if (b.drip_interval_minutes !== undefined) out.drip_interval_minutes = int(b.drip_interval_minutes, 1440, 5, 60 * 24 * 60, "The gap between batches");
  if (b.drip_limit !== undefined) out.drip_limit = int(b.drip_limit, 0, 0, 100000, "The total limit");
  return out;
}
