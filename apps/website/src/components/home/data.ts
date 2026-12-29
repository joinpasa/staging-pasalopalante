import { useQuery } from "@tanstack/react-query";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";

/**
 * Live public reads for the homepage (read only, session-free). Shared through react-query so the hero, the
 * closing band, the live numbers and the map read each number once.
 */

/**
 * Acts of kindness pledged for Global Kindness Season, from the live pledge_totals view. With `live`, it is read
 * again every minute (the live numbers section passes it while it is on screen).
 */
export function usePledgeTotal(live = false) {
  return useQuery({
    queryKey: ["home", "pledge-total"],
    queryFn: async () => {
      const { data, error } = await supabasePublic.from("pledge_totals").select("total_pledged_acts").maybeSingle();
      if (error) throw error;
      return Number(data?.total_pledged_acts ?? 0);
    },
    staleTime: 60_000,
    refetchInterval: live ? 60_000 : false,
  });
}

export type CountryCount = { country: string; acts: number; commitments: number };

/** Countries with pledges or shared acts (the same read the /map page uses). */
export function useCountryCounts(enabled: boolean, live = false) {
  return useQuery({
    queryKey: ["home", "country-counts"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabasePublic.rpc("kindness_map_counts");
      if (error) throw error;
      return ((data as CountryCount[]) ?? []).filter((r) => r.country);
    },
    staleTime: 5 * 60_000,
    refetchInterval: live ? 5 * 60_000 : false,
  });
}

export type RecentPledge = { id: string; createdAt: string; firstName: string; country: string };

type RecentRow = { created_at: string; first_name: string | null; country: string | null };

// Dev-only preview of the strip before the function is live: add ?demoPledges=1 to the address on the local dev
// server. Never active in a production build. The names are made up and only ever shown with that flag.
const DEMO: RecentRow[] = [
  ["Ana", "Puerto Rico"],
  ["Joseph", "Sierra Leone"],
  ["Priya", "India"],
  ["Lukas", "Germany"],
  ["Grace", "United States"],
  ["Mateo", "Colombia"],
  ["Amara", "Nigeria"],
  ["Sofia", "Spain"],
  ["Kenji", "Japan"],
  ["Chloe", "Canada"],
].map(([first_name, country], i) => ({ created_at: new Date(Date.now() - i * 7 * 60_000).toISOString(), first_name, country }));

function demoOn() {
  return import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("demoPledges");
}

/**
 * The newest individual pledges (first name and country only), from the public_recent_pledges function
 * (supabase/migrations/20261209120000_public_recent_pledges.sql). Read every 45 seconds while `enabled` (the
 * section is on screen). Until the function is live the read fails quietly: no retries, no more polling, and the
 * caller shows nothing.
 */
export function useRecentPledges(enabled: boolean) {
  return useQuery({
    queryKey: ["home", "recent-pledges"],
    enabled,
    retry: false,
    staleTime: 30_000,
    refetchInterval: (query) => (query.state.status === "error" ? false : 45_000),
    refetchIntervalInBackground: false,
    queryFn: async (): Promise<RecentPledge[]> => {
      let rows: RecentRow[];
      if (demoOn()) {
        // each poll, the demo "receives" one more pledge so the arrival animation can be checked
        const n = Math.floor(Date.now() / 45_000) % DEMO.length;
        rows = [{ ...DEMO[n], created_at: new Date().toISOString() }, ...DEMO.filter((_, i) => i !== n)];
      } else {
        // the function is newer than the generated types, so it is called untyped
        const rpc = supabasePublic.rpc as unknown as (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ data: RecentRow[] | null; error: unknown }>;
        const { data, error } = await rpc.call(supabasePublic, "public_recent_pledges", { _limit: 12 });
        if (error) throw error;
        rows = data ?? [];
      }
      return rows
        .filter((r) => r.first_name && r.country)
        .map((r) => ({
          id: `${r.created_at}|${r.first_name}|${r.country}`,
          createdAt: r.created_at,
          firstName: r.first_name!.trim(),
          country: r.country!.trim(),
        }));
    },
  });
}

/* ---------------------------------------------------------------- dates (Puerto Rico time) */

// Puerto Rico keeps Atlantic Standard Time all year (UTC-4, no daylight saving).
const PR = "-04:00";
export const SEASON_START = new Date(`2026-11-01T00:00:00${PR}`);
/** the first moment after the season (it runs to the end of 31 January 2027) */
export const SEASON_END = new Date(`2027-02-01T00:00:00${PR}`);

/** Whole days left in the Global Kindness Season, counting today (Puerto Rico time); 0 once it is over. */
export function seasonDaysLeft(now = new Date()) {
  if (now >= SEASON_END) return 0;
  const from = now < SEASON_START ? SEASON_START : now;
  return Math.ceil((SEASON_END.getTime() - from.getTime()) / 86_400_000);
}

/**
 * What a pledge comes to at one, two or three acts a day from today to the end of the season, counting today: 34, 68
 * and 102 on 29 December, 33, 66 and 99 the day after. Null once the season is over.
 */
export function dailyPledges(now = new Date()): { perDay: number; total: number }[] | null {
  const days = seasonDaysLeft(now);
  return days > 0 ? [1, 2, 3].map((perDay) => ({ perDay, total: perDay * days })) : null;
}

/** Whole days since the season began (0 on 1 November), Puerto Rico time: picks the idea of the day. */
export function seasonDay(now = new Date()) {
  return Math.floor((now.getTime() - SEASON_START.getTime()) / 86_400_000);
}

/**
 * The figures as last checked (29 December 2026). They hold the counters' places until the live read arrives, or if it
 * can't be reached, so a visitor never meets a row of zeros.
 */
export const LAST_KNOWN = { acts: 183_404_664, countries: 90, partners: 162 };

/** How far through the season we are, 0 to 1. */
export function seasonProgress(now = new Date()) {
  const total = SEASON_END.getTime() - SEASON_START.getTime();
  return Math.min(1, Math.max(0, (now.getTime() - SEASON_START.getTime()) / total));
}
