import { useQuery } from "@tanstack/react-query";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { CAMPAIGN } from "./config";

/*
 * The fashion page's own totals and the company names the partner has chosen to show (public functions in the
 * campaign_pledges migration). Until those functions are live, or if a read fails, the page shows its "be the first"
 * state: no retries, no more polling, nothing broken.
 */

export type FashionTotals = { acts: number; organisations: number; people: number; countries: number };
export type Seat = { name: string; country: string | null };

type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
const rpc: Rpc = (fn, args) => (supabasePublic.rpc as unknown as Rpc).call(supabasePublic, fn, args);

export const TOTALS_KEY = ["campaign", CAMPAIGN, "totals"];
export const ROW_KEY = ["campaign", CAMPAIGN, "front-row"];

const NONE: FashionTotals = { acts: 0, organisations: 0, people: 0, countries: 0 };

export function useFashionTotals() {
  return useQuery({
    queryKey: TOTALS_KEY,
    queryFn: async (): Promise<FashionTotals> => {
      const { data, error } = await rpc("campaign_totals", { _campaign: CAMPAIGN });
      if (error) throw error;
      const row = (Array.isArray(data) ? data[0] : data) as Partial<Record<keyof FashionTotals, number | string>> | undefined;
      if (!row) return NONE;
      return { acts: Number(row.acts ?? 0), organisations: Number(row.organisations ?? 0), people: Number(row.people ?? 0), countries: Number(row.countries ?? 0) };
    },
    retry: false,
    staleTime: 30_000,
    refetchInterval: (q) => (q.state.status === "error" ? false : 60_000),
  });
}

export function useFrontRow() {
  return useQuery({
    queryKey: ROW_KEY,
    queryFn: async (): Promise<Seat[]> => {
      const { data, error } = await rpc("campaign_front_row", { _campaign: CAMPAIGN, _limit: 60 });
      if (error) throw error;
      return ((data as Seat[]) ?? []).filter((s) => s.name);
    },
    retry: false,
    staleTime: 60_000,
  });
}
