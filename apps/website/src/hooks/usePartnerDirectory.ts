import { useQuery } from "@tanstack/react-query";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";

export interface PartnerEntry {
  id: string;
  category: string;
  name: string;
  logoUrl: string | null;
  website: string | null;
  facebook: string | null;
  role: string | null;
  dark: boolean;
  /** Shown in the Featured Partners section at the top of /partners. */
  featured: boolean;
  /** Sheet's "Founding Partner" column: shows the yellow "Founding Organization Partner" tag. */
  founding: boolean;
}

// The sheet stores logos kept on the site itself as full addresses (https://pasalopalante.com/partners/...).
// Load those from the same site instead, so a local preview shows the files in public/partners (4 Dec 2026:
// SHRM asked for its new "Better Workplaces Better World" logo) and the other domain needs no second fetch.
const SITE_LOGO = /^https?:\/\/(?:www\.)?(?:pasalopalante|passkindnessforward)\.com(?=\/partners\/)/i;
const sameSite = (url: string | null) => (url ? url.replace(SITE_LOGO, "") : url);

/**
 * Live read of the Partners directory — mirrored from the PKF_Partners
 * Google Sheet by the sync-partners edge function. Public, session-free
 * read since this must work the same for a signed-out visitor.
 */
export function usePartnerDirectory() {
  return useQuery({
    queryKey: ["partner-entries"],
    queryFn: async () => {
      const { data, error } = await supabasePublic
        .from("partner_entries")
        // "*" rather than a column list so the page keeps working in the
        // window between a frontend deploy and the migration that adds
        // newer columns like `featured` — missing ones just read as unset.
        .select("*")
        .order("sort_order", { ascending: true, nullsFirst: false })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []).map(
        (e): PartnerEntry => ({
          id: e.id,
          category: e.category,
          name: e.name,
          logoUrl: sameSite(e.logo_url),
          website: e.website,
          facebook: e.facebook,
          role: e.role,
          dark: e.dark,
          featured: (e as { featured?: boolean }).featured === true,
          founding: (e as { founding?: boolean }).founding === true,
        }),
      );
    },
  });
}
