import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@shared/integrations/supabase/client";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { fetchReachStats, EMPTY_REACH, type ReachStats } from "@shared/lib/reach";
import { fetchBadgeCatalogue } from "@shared/lib/badges";
import { useAccountDemo } from "@/components/account/data/demoContext";
import type {
  AccountAct,
  AccountBadges,
  AccountCommitments,
  AccountGroup,
  AccountProfile,
  AccountStreak,
  BadgeProgress,
  DailyIdea,
  GroupStats,
  HandOff,
  InviteesResult,
  ReferralStats,
} from "@/components/account/data/types";

/**
 * Data for the signed-in account page (website). Each hook reads the database
 * as the old account components did, unless the dev-only demo provides a
 * fixture, in which case it returns that and never touches Supabase.
 *
 * The return shape is always { data, isLoading } so the page can treat both
 * the same way.
 */
type Result<T> = { data: T | undefined; isLoading: boolean; isError?: boolean };

function demoResult<T>(value: T): Result<T> {
  return { data: value, isLoading: false, isError: false };
}

export const accountKeys = {
  profile: (uid?: string) => ["account", "profile", uid] as const,
  acts: (uid?: string) => ["account", "acts", uid] as const,
  streak: (uid?: string) => ["account", "streak", uid] as const,
  badges: (uid?: string) => ["account", "badges", uid] as const,
  commitments: (uid?: string) => ["account", "commitments", uid] as const,
  group: (uid?: string) => ["account", "group", uid] as const,
  referral: (uid?: string) => ["account", "referral", uid] as const,
  invitees: (uid?: string) => ["account", "invitees", uid] as const,
  handOffs: (uid?: string) => ["account", "handoffs", uid] as const,
  chain: (uid?: string) => ["account", "chain", uid] as const,
  ideas: (lang: string) => ["account", "ideas", lang] as const,
};

export function useAccountProfile(userId: string | undefined): Result<AccountProfile | null> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.profile(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<AccountProfile | null> => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId!).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        userId: data.user_id,
        email: data.email ?? "",
        displayName: data.display_name ?? "",
        firstName: data.first_name ?? "",
        lastName: data.last_name ?? "",
        country: data.country ?? "",
        avatarUrl: data.avatar_url ?? null,
        createdAt: data.created_at ?? null,
        helpRole: data.help_role ?? null,
        orgName: data.org_name ?? null,
        hasPassword: !!data.has_password,
        referralCode: data.referral_code ?? null,
        onboardingSeen: !!data.onboarding_seen,
      };
    },
  });
  return demo ? demoResult(demo.profile) : q;
}

/** Same query key as @shared/hooks/useReachStats, so the cache is shared with the rest of the site. */
export function useAccountReach(userId: string | undefined): Result<ReachStats> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: ["reach", userId],
    enabled: !demo && !!userId,
    queryFn: fetchReachStats,
  });
  if (demo) return demoResult(demo.reach);
  return { data: q.data ?? (q.isError ? EMPTY_REACH : undefined), isLoading: q.isLoading, isError: q.isError };
}

export function useAccountReferralStats(userId: string | undefined): Result<ReferralStats> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.referral(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<ReferralStats> => {
      const { data, error } = await supabase.rpc("my_referral_stats");
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : null;
      return {
        joined_count: Number(row?.joined_count) || 0,
        pledge_total: Number(row?.pledge_total) || 0,
        acts_count: Number(row?.acts_count) || 0,
      };
    },
  });
  return demo ? demoResult(demo.referralStats) : q;
}

/**
 * People who joined with your link, by public name. Needs my_invitees()
 * (supabase/migrations/20261203120000_my_invitees.sql, not applied yet). When the
 * function isn't there, this resolves to { available: false } and the page shows
 * counts only.
 */
export function useAccountInvitees(userId: string | undefined): Result<InviteesResult> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.invitees(userId),
    enabled: !demo && !!userId,
    retry: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<InviteesResult> => {
      // Not in the generated types until the migration is applied.
      const rpc = supabase.rpc as unknown as (
        fn: string,
      ) => Promise<{ data: unknown; error: { code?: string; message?: string } | null }>;
      try {
        const { data, error } = await rpc("my_invitees");
        if (error) return { available: false, rows: [] };
        const rows = (Array.isArray(data) ? data : []) as {
          display_name: string | null;
          country: string | null;
          joined_at: string;
        }[];
        return {
          available: true,
          rows: rows.map((r) => ({ displayName: r.display_name, country: r.country, joinedAt: r.joined_at })),
        };
      } catch {
        return { available: false, rows: [] };
      }
    },
  });
  return demo ? demoResult(demo.invitees) : q;
}

export function useAccountHandOffs(userId: string | undefined): Result<HandOff[]> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.handOffs(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<HandOff[]> => {
      const { data, error } = await supabase.rpc("my_connections");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        userId: row.user_id,
        name: row.name,
        connectedAt: row.connected_at,
        country: row.country ?? null,
        direction: (row.direction ?? "passed_to") as HandOff["direction"],
      }));
    },
  });
  return demo ? demoResult(demo.handOffs) : q;
}

export function useAccountLongestChain(userId: string | undefined): Result<number> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.chain(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase.rpc("my_longest_chain");
      if (error) throw error;
      return Number(data ?? 0);
    },
  });
  return demo ? demoResult(demo.longestChain) : q;
}

export function useAccountActs(userId: string | undefined): Result<AccountAct[]> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.acts(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<AccountAct[]> => {
      const { data, error } = await supabase
        .from("acts_of_kindness")
        .select("id, description, mode, type_tag, created_at, status, first_name, photo_paths")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      const rows = (data as Omit<AccountAct, "reaction_count">[]) || [];
      const ids = rows.map((r) => r.id);
      const counts: Record<string, number> = {};
      if (ids.length) {
        const { data: rx } = await supabase.rpc("reaction_counts", { _act_ids: ids });
        (rx ?? []).forEach((r: { act_id: string; count: number }) => {
          counts[r.act_id] = Number(r.count) || 0;
        });
      }
      return rows.map((r) => ({ ...r, reaction_count: counts[r.id] ?? 0 }));
    },
  });
  return demo ? demoResult(demo.acts) : q;
}

export function useAccountStreak(userId: string | undefined): Result<AccountStreak> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.streak(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<AccountStreak> => {
      const { data } = await supabase.rpc("user_streak", { _user_id: userId! });
      const s = data?.[0];
      return s
        ? { current_streak: s.current_streak, longest_streak: s.longest_streak, total_acts: s.total_acts }
        : { current_streak: 0, longest_streak: 0, total_acts: 0 };
    },
  });
  return demo ? demoResult(demo.streak) : q;
}

export function useAccountBadges(userId: string | undefined): Result<AccountBadges> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.badges(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<AccountBadges> => {
      let catalogue: AccountBadges["catalogue"] = [];
      try {
        catalogue = await fetchBadgeCatalogue();
      } catch {
        catalogue = [];
      }
      const { data: p } = await supabase.rpc("act_badge_progress", { _user_id: userId! });
      const progress: Record<string, BadgeProgress> = {};
      for (const row of (p as BadgeProgress[]) || []) progress[row.badge_id] = row;
      // Stages never go down (user_badges keeps the highest), but live progress
      // can be ahead of it for a moment right after logging.
      const { data: ub } = await supabase.from("user_badges").select("badge_id, stage").eq("user_id", userId!);
      const stages: Record<string, number> = {};
      for (const row of ub || []) stages[row.badge_id] = row.stage;
      for (const row of Object.values(progress)) stages[row.badge_id] = Math.max(stages[row.badge_id] ?? 0, row.stage);
      return { catalogue, progress, stages };
    },
  });
  return demo ? demoResult(demo.badges) : q;
}

export function useAccountCommitments(userId: string | undefined): Result<AccountCommitments> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.commitments(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<AccountCommitments> => {
      // Personal commitments only. handle_new_user / claim_my_acts link any
      // pre-signup commitments to user_id, so user_id alone is enough.
      const { data } = await supabase
        .from("commitments")
        .select("id, pledge_count, type, created_at")
        .eq("type", "individual")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      const { count } = await supabase
        .from("acts_of_kindness")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId!)
        .eq("status", "published");
      return { items: (data as AccountCommitments["items"]) || [], publishedActs: count || 0 };
    },
  });
  return demo ? demoResult(demo.commitments) : q;
}

export function useAccountGroup(userId: string | undefined): Result<AccountGroup | null> {
  const demo = useAccountDemo();
  const q = useQuery({
    queryKey: accountKeys.group(userId),
    enabled: !demo && !!userId,
    queryFn: async (): Promise<AccountGroup | null> => {
      const { data: m } = await supabase
        .from("org_members")
        .select("org_id, is_leader, organizations(id,name,logo_url,chapter)")
        .eq("user_id", userId!)
        .maybeSingle();
      if (!m?.organizations) return null;
      const org = m.organizations as AccountGroup["org"];
      const { data: s } = await supabase.rpc("org_stats", { _org_id: m.org_id });
      const stats = (s?.[0] as GroupStats | undefined) ?? null;

      const { data: gc } = await supabase
        .from("commitments")
        .select("id, pledge_count")
        .eq("type", "organization")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // A chapter also shows its parent (same name, no chapter).
      let parentStats: GroupStats | null = null;
      if (org.chapter) {
        const { data: parent } = await supabase
          .from("organizations")
          .select("id")
          .ilike("name", org.name)
          .is("chapter", null)
          .maybeSingle();
        if (parent?.id) {
          const { data: ps } = await supabase.rpc("org_stats", { _org_id: parent.id });
          parentStats = (ps?.[0] as GroupStats | undefined) ?? null;
        }
      }
      return {
        org,
        isLeader: !!m.is_leader,
        stats,
        parentStats,
        commitment: gc ? { id: gc.id, pledge_count: gc.pledge_count } : null,
      };
    },
  });
  return demo ? demoResult(demo.group) : q;
}

/** Today's ideas from the daily-acts function; force=true asks for a fresh set. */
export function useAccountIdeas(lang: string) {
  const demo = useAccountDemo();
  const client = useQueryClient();
  const q = useQuery({
    queryKey: accountKeys.ideas(lang),
    enabled: !demo,
    staleTime: 30 * 60 * 1000,
    queryFn: async (): Promise<DailyIdea[]> => {
      const { data, error } = await supabase.functions.invoke("daily-acts", { body: { lang, force: false } });
      if (error) throw error;
      return (data?.acts as DailyIdea[]) ?? [];
    },
  });
  async function refresh() {
    if (demo) return;
    const { data, error } = await supabase.functions.invoke("daily-acts", { body: { lang, force: true } });
    if (error) throw error;
    client.setQueryData(accountKeys.ideas(lang), (data?.acts as DailyIdea[]) ?? []);
  }
  return {
    data: demo ? demo.ideas : q.data,
    isLoading: demo ? false : q.isLoading,
    isError: demo ? false : q.isError,
    refresh,
  };
}

/** The movement's live count of acts pledged (pledge_totals.total_pledged_acts, a public read; live in the demo too). */
export function useAccountPledgeTotal() {
  return useQuery({
    queryKey: ["account", "pledgeTotal"],
    queryFn: async () => {
      const { data, error } = await supabasePublic.from("pledge_totals").select("total_pledged_acts").maybeSingle();
      if (error) throw error;
      return Number(data?.total_pledged_acts ?? 0);
    },
    staleTime: 60_000,
  });
}
