import type { ReachStats } from "@shared/lib/reach";
import type { BadgeDef } from "@shared/lib/badges";

/** What the account page needs from profiles (owner-only RLS). */
export interface AccountProfile {
  userId: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  country: string;
  avatarUrl: string | null;
  createdAt: string | null;
  helpRole: string | null;
  orgName: string | null;
  hasPassword: boolean;
  referralCode: string | null;
  onboardingSeen: boolean;
}

export type ActMode = "performed" | "received" | "witnessed";

export interface AccountAct {
  id: string;
  description: string | null;
  mode: string;
  type_tag: string | null;
  created_at: string;
  status: string;
  reaction_count: number;
  first_name: string | null;
  photo_paths: string[] | null;
}

export interface AccountStreak {
  current_streak: number;
  longest_streak: number;
  total_acts: number;
}

export interface BadgeProgress {
  badge_id: string;
  current_count: number;
  target: number;
  stage: number;
  max_stage: number;
}

export interface AccountBadges {
  catalogue: BadgeDef[];
  progress: Record<string, BadgeProgress>;
  /** Highest stage reached per badge (saved or live, whichever is higher). */
  stages: Record<string, number>;
}

export interface AccountCommitment {
  id: string;
  pledge_count: number;
  type: string;
  created_at: string;
}

export interface AccountCommitments {
  items: AccountCommitment[];
  /** Published acts, counted against the pledge. */
  publishedActs: number;
}

export interface GroupStats {
  member_count: number;
  total_acts: number;
  total_pledged: number;
}

export interface AccountGroup {
  org: { id: string; name: string; logo_url: string | null; chapter: string | null };
  isLeader: boolean;
  stats: GroupStats | null;
  parentStats: GroupStats | null;
  commitment: { id: string; pledge_count: number } | null;
}

export interface ReferralStats {
  joined_count: number;
  pledge_total: number;
  acts_count: number;
}

/** Someone who joined with your link (my_invitees, when it exists). */
export interface Invitee {
  displayName: string | null;
  country: string | null;
  joinedAt: string;
}

export interface InviteesResult {
  /** false when my_invitees() isn't in the database yet: the page falls back to counts. */
  available: boolean;
  rows: Invitee[];
}

/** A hand-off (pass_handoffs), from my_connections(). */
export interface HandOff {
  userId: string;
  name: string;
  connectedAt: string;
  country: string | null;
  direction: "passed_to" | "received_from" | "both";
}

export interface DailyIdea {
  title: string;
  why: string;
  time_minutes: number;
}

/** Everything the demo hands the page in place of the database. */
export interface AccountFixture {
  profile: AccountProfile;
  acts: AccountAct[];
  streak: AccountStreak;
  badges: AccountBadges;
  commitments: AccountCommitments;
  group: AccountGroup | null;
  reach: ReachStats;
  referralStats: ReferralStats;
  invitees: InviteesResult;
  handOffs: HandOff[];
  longestChain: number;
  ideas: DailyIdea[];
}
