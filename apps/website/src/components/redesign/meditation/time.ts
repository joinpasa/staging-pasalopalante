import { useEffect, useMemo, useState } from "react";
import { EVENT_END, EVENT_START, RECORDING_UNTIL, previewParam } from "./config";

/** The current time, ticking (once a second by default). */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export type Phase = "before" | "live" | "after" | "ended";

/** before the session, during it (about 30 minutes), while the recording is up (48 hours), then over. */
export function phaseAt(now: number): Phase {
  const p = previewParam();
  if (p === "live" || p === "after" || p === "ended") return p;
  if (now < EVENT_START) return "before";
  if (now < EVENT_END) return "live";
  if (now < RECORDING_UNTIL) return "after";
  return "ended";
}

export function countdown(diff: number) {
  const d = Math.max(0, diff);
  return {
    days: Math.floor(d / 86400000),
    hours: Math.floor((d / 3600000) % 24),
    mins: Math.floor((d / 60000) % 60),
    secs: Math.floor((d / 1000) % 60),
  };
}

export const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, "0");

/** The visitor's own time zone (falls back to Puerto Rico). */
export function useVisitorZone() {
  return useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Puerto_Rico";
    } catch {
      return "America/Puerto_Rico";
    }
  }, []);
}

/** Formatters in the page's language, never throwing on an odd zone. */
export function useTimeFormat(lang: string) {
  return useMemo(() => {
    const loc = lang === "es" ? "es-PR" : "en-US";
    const fmt = (ms: number, timeZone: string, opts: Intl.DateTimeFormatOptions) => {
      try {
        return new Intl.DateTimeFormat(loc, { timeZone, ...opts }).format(ms);
      } catch {
        return new Intl.DateTimeFormat(loc, { timeZone: "UTC", ...opts }).format(ms);
      }
    };
    const time = (ms: number, tz: string) => fmt(ms, tz, { hour: "numeric", minute: "2-digit" });
    const day = (ms: number, tz: string) => fmt(ms, tz, { weekday: "long", day: "numeric", month: "long" });
    const shortDay = (ms: number, tz: string) => fmt(ms, tz, { weekday: "short", day: "numeric", month: "short" });
    const zoneName = (ms: number, tz: string) => {
      try {
        return (
          new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(ms).find((p) => p.type === "timeZoneName")
            ?.value ?? ""
        );
      } catch {
        return "";
      }
    };
    /** The city part of a zone id, for the visitor's own row ("America/Puerto_Rico" -> "Puerto Rico"). */
    const city = (tz: string) => (tz.split("/").pop() ?? tz).replace(/_/g, " ");
    return { fmt, time, day, shortDay, zoneName, city, loc };
  }, [lang]);
}
