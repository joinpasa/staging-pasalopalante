import { useState } from "react";
import { KeyRound, X } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAccountCopy } from "./copy";
import { RippleCard } from "./RipplePanel";
import { InviteLinkCard, JourneyCard } from "./InvitationsPanel";
import YourCommitment from "./YourCommitment";
import InspirationCard from "./InspirationCard";
import YourActs from "./YourActs";
import YourGroup from "./YourGroup";
import MovementStats from "./MovementStats";
import type { AccountProfile } from "./data/types";
import type { AccountTab } from "./tabs";

export default function OverviewPanel({
  userId,
  name,
  email,
  profile,
  onTab,
  onShareAct,
}: {
  userId: string;
  name: string;
  email: string;
  profile: AccountProfile | null | undefined;
  onTab: (t: AccountTab, anchor?: string) => void;
  onShareAct: () => void;
}) {
  const { t } = useLanguage();
  const { c } = useAccountCopy();
  const [dismissed, setDismissed] = useState(false);
  const askPassword = !!profile && !profile.hasPassword && !dismissed;

  return (
    <div className="flex flex-col gap-6">
      {askPassword && (
        <div className="flex items-start gap-3 border-2 border-[#00a3e0] bg-white px-4 py-3 sm:items-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[#00a3e0] text-[#0e234b]" aria-hidden="true">
            <KeyRound className="h-5 w-5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <p className="m-0 flex-1 text-[14.5px] font-bold text-[#0e234b]">{c.passwordNudge}</p>
            <button type="button" onClick={() => onTab("settings", "password")} className="acc-btn acc-btn-soft acc-btn-sm self-start sm:self-auto">
              {c.passwordNudgeCta}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={t.account.dismiss}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-[#0e234b] hover:bg-[#fdb813]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* the ripple first, wide */}
      <RippleCard userId={userId} name={name} onTab={onTab} />

      {/* the next steps as a bold numbered strip */}
      <JourneyCard userId={userId} onTab={onTab} />

      {/* the pledge on white beside the invite on a sky field */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <YourCommitment userId={userId} email={email} />
        <InviteLinkCard userId={userId} compact />
      </div>

      {/* a solid gold block, full width */}
      <InspirationCard />

      {/* the latest acts as tilted colour notes */}
      <YourActs userId={userId} onShareAct={onShareAct} limit={3} onSeeAll={() => onTab("acts")} />

      <YourGroup userId={userId} />

      {/* the whole movement, on a bright field */}
      <MovementStats />
    </div>
  );
}
