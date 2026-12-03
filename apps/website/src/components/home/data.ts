import { useQuery } from "@tanstack/react-query";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";

/**
 * Live public reads for the homepage (read only, session-free). Shared through react-query so the hero, the
 * closing band and the map read each number once.
 */

/** Acts of kindness pledged for Global Kindness Season, from the live pledge_totals view. */
export function usePledgeTotal() {
  return useQuery({
    queryKey: ["home", "pledge-total"],
    queryFn: async () => {
      const { data, error } = await supabasePublic.from("pledge_totals").select("total_pledged_acts").maybeSingle();
      if (error) throw error;
      return Number(data?.total_pledged_acts ?? 0);
    },
    staleTime: 60_000,
  });
}

export type CountryCount = { country: string; acts: number; commitments: number };

/** Countries with pledges or shared acts (the same read the /map page uses). */
export function useCountryCounts(enabled: boolean) {
  return useQuery({
    queryKey: ["home", "country-counts"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabasePublic.rpc("kindness_map_counts");
      if (error) throw error;
      return ((data as CountryCount[]) ?? []).filter((r) => r.country);
    },
    staleTime: 5 * 60_000,
  });
}
