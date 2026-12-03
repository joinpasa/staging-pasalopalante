import { Link } from "react-router-dom";
import { ArrowRight, LogOut, UserRound } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAccountCopy } from "./copy";
import { Card, SkeletonBlock } from "./ui";
import PasswordCard from "./PasswordCard";
import type { AccountProfile } from "./data/types";

/** Password here; profile, email, reminders and deleting the account on /account/settings as before. */
export default function SettingsPanel({
  userId,
  profile,
  email,
  onSignOut,
}: {
  userId: string;
  profile: AccountProfile | null | undefined;
  email: string;
  onSignOut: () => void;
}) {
  const { t } = useLanguage();
  const { c } = useAccountCopy();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="lg:col-span-2">
        {profile === undefined ? <SkeletonBlock className="h-28 w-full" /> : <PasswordCard userId={userId} hasPassword={!!profile?.hasPassword} />}
      </div>

      <Card accent="gold" className="h-full" bodyClassName="h-full p-5 md:p-6">
        <div className="flex h-full flex-col items-start justify-between gap-5">
          <div className="flex w-full min-w-0 items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-[#fdb813] text-[#0e234b]" aria-hidden="true">
              <UserRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="acc-h-card">{c.profileHeading}</h2>
              <p className="m-0 mt-0.5 max-w-md text-[14px] font-medium text-[#4a5875]">{c.profileBody}</p>
            </div>
          </div>
          <Link to="/account/settings" className="acc-btn acc-btn-orange">
            {c.openSettings}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </Card>

      <Card accent="magenta" className="h-full" bodyClassName="h-full p-5 md:p-6">
        <div className="flex h-full flex-col items-start justify-between gap-5">
          <div className="flex w-full min-w-0 items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-[#d81b60] text-white" aria-hidden="true">
              <LogOut className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="acc-h-card">{c.signOutHeading}</h2>
              {email && <p className="m-0 mt-0.5 truncate text-[14px] font-medium text-[#4a5875]">{c.signedInAs(email)}</p>}
            </div>
          </div>
          <button type="button" onClick={onSignOut} className="acc-btn acc-btn-line">
            {t.account.signOut}
          </button>
        </div>
      </Card>
    </div>
  );
}
