import { Award, HandHeart, LayoutGrid, Settings, UserPlus, Waves, type LucideIcon } from "lucide-react";
import type { AccountCopy } from "./copy";

export type AccountTab = "overview" | "ripple" | "invitations" | "acts" | "badges" | "settings";

export const ACCOUNT_TABS: { id: AccountTab; icon: LucideIcon; label: (c: AccountCopy) => string }[] = [
  { id: "overview", icon: LayoutGrid, label: (c) => c.tabOverview },
  { id: "ripple", icon: Waves, label: (c) => c.tabRipple },
  { id: "invitations", icon: UserPlus, label: (c) => c.tabInvites },
  { id: "acts", icon: HandHeart, label: (c) => c.tabActs },
  { id: "badges", icon: Award, label: (c) => c.tabBadges },
  { id: "settings", icon: Settings, label: (c) => c.tabSettings },
];

export function isAccountTab(v: string | null): v is AccountTab {
  return !!v && ACCOUNT_TABS.some((t) => t.id === v);
}
