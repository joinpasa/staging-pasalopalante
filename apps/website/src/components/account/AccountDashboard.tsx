import { useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { Info, LogOut } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useUI } from "@shared/contexts/UIContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  useAccountActs,
  useAccountCommitments,
  useAccountProfile,
  useAccountReach,
  useAccountStreak,
} from "@/hooks/useAccountData";
import { useAccountDemo } from "./data/demoContext";
import { useAccountCopy } from "./copy";
import { useDemoGuard } from "./ui";
import { ACCOUNT_TABS, isAccountTab, type AccountTab } from "./tabs";
import AccountHeader from "./AccountHeader";
import OverviewPanel from "./OverviewPanel";
import RipplePanel from "./RipplePanel";
import InvitationsPanel from "./InvitationsPanel";
import YourActs from "./YourActs";
import StreaksBadges from "./StreaksBadges";
import SettingsPanel from "./SettingsPanel";
import "./account.css";

/**
 * The signed-in account page (Dec 2026 redesign): a bright photo band with the name huge and the
 * people reached on tag bars, the numbers on solid colour tiles, then sections in a side menu on a
 * computer and a tab strip on a phone.
 * The section lives in ?tab= so it can be linked to and survives a reload.
 */
export default function AccountDashboard({ userId, email, onSignOut }: { userId: string; email: string; onSignOut: () => void }) {
  const { t } = useLanguage();
  const { c } = useAccountCopy();
  const { openShareModal } = useUI();
  const demo = useAccountDemo();
  const guard = useDemoGuard();
  const reduce = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const tab: AccountTab = isAccountTab(raw) ? raw : "overview";
  const panelRef = useRef<HTMLDivElement>(null);
  const pendingAnchor = useRef<string | null>(null);

  const { data: profile } = useAccountProfile(userId);
  const { data: acts } = useAccountActs(userId);
  const { data: commitments } = useAccountCommitments(userId);
  const { data: streak } = useAccountStreak(userId);
  const { data: reach } = useAccountReach(userId);

  const name =
    profile?.displayName ||
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    email.split("@")[0] ||
    "";

  const setTab = useCallback(
    (next: AccountTab, anchor?: string) => {
      pendingAnchor.current = anchor ?? null;
      const p = new URLSearchParams(params);
      if (next === "overview") p.delete("tab");
      else p.set("tab", next);
      if (next !== tab) setParams(p);
      else scrollToAnchor();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [params, setParams, tab],
  );

  function scrollToAnchor() {
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    const anchor = pendingAnchor.current;
    pendingAnchor.current = null;
    window.setTimeout(() => {
      const el = anchor && anchor !== "top" ? document.getElementById(`acc-${anchor}`) : panelRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      // only move when the target is out of view (or asked for by name)
      if (anchor || top < 80) el.scrollIntoView({ behavior, block: "start" });
    }, 60);
  }

  useEffect(() => {
    scrollToAnchor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const shareAct = () => {
    if (guard()) return;
    openShareModal();
  };

  const signOut = () => {
    if (guard()) return;
    onSignOut();
  };

  const activePledge = commitments?.items[0];

  return (
    <div className="acc min-h-screen pt-[72px]">
      <Navbar />
      {demo && (
        <p className="m-0 flex items-center justify-center gap-2 bg-[#fdb813] px-4 py-2 text-center text-[13.5px] font-bold text-[#0e234b]">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          {c.demoBanner}
        </p>
      )}

      <AccountHeader
        profile={profile}
        name={name}
        actsShared={acts?.length}
        pledged={commitments ? activePledge?.pledge_count ?? 0 : undefined}
        pledgeDone={commitments?.publishedActs}
        streak={streak?.current_streak}
        joined={reach?.directJoins}
        reached={reach?.peopleReached}
        onTab={setTab}
        onShareAct={shareAct}
      />

      <main className="mx-auto w-full max-w-[1280px] px-4 pb-20 md:px-6">
        <div className="mt-10 flex gap-8 md:mt-12">
          {/* computer: side menu */}
          <aside className="hidden w-[232px] shrink-0 lg:block">
            <div className="sticky top-24 flex flex-col gap-1">
              <div role="tablist" aria-label={c.tabsLabel} aria-orientation="vertical" className="flex flex-col gap-1">
                {ACCOUNT_TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={`acc-tab-${item.id}`}
                    aria-selected={tab === item.id}
                    aria-controls="acc-panel"
                    onClick={() => setTab(item.id)}
                    className="acc-rail-link"
                  >
                    <item.icon className="h-[20px] w-[20px]" aria-hidden="true" />
                    {item.label(c)}
                  </button>
                ))}
              </div>
              <div className="my-3 h-[1.5px] bg-[#dcecf5]" aria-hidden="true" />
              <button type="button" onClick={signOut} className="acc-rail-link !text-[14px] !font-bold">
                <LogOut className="h-[18px] w-[18px] text-[#7a8499]" aria-hidden="true" />
                {t.account.signOut}
              </button>
            </div>
          </aside>

          <div className="min-w-0 flex-1">
            {/* phone and tablet: tab strip */}
            <div className="-mx-4 mb-5 bg-white px-4 md:-mx-6 md:px-6 lg:hidden">
              <div role="tablist" aria-label={c.tabsLabel} className="acc-tabstrip">
                {ACCOUNT_TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    aria-controls="acc-panel"
                    onClick={() => setTab(item.id)}
                    className="acc-tab"
                  >
                    <item.icon className="h-4 w-4" aria-hidden="true" />
                    {item.label(c)}
                  </button>
                ))}
              </div>
            </div>

            <div ref={panelRef} id="acc-panel" role="tabpanel" aria-labelledby={`acc-tab-${tab}`} className="scroll-mt-24">
              <div key={tab} className="acc-panel-in">
                {tab === "overview" && (
                  <OverviewPanel userId={userId} name={name} email={profile?.email || email} profile={profile} onTab={setTab} onShareAct={shareAct} />
                )}
                {tab === "ripple" && <RipplePanel userId={userId} name={name} onTab={setTab} />}
                {tab === "invitations" && (
                  <div id="acc-top" className="scroll-mt-24">
                    <InvitationsPanel userId={userId} onTab={setTab} />
                  </div>
                )}
                {tab === "acts" && <YourActs userId={userId} onShareAct={shareAct} />}
                {tab === "badges" && <StreaksBadges userId={userId} />}
                {tab === "settings" && <SettingsPanel userId={userId} profile={profile} email={profile?.email || email} onSignOut={signOut} />}
              </div>
            </div>
          </div>
        </div>

        <p className="m-0 mt-12 text-center text-[12.5px] font-semibold text-[#7a8499]">{t.account.footerNote}</p>
      </main>
      <Footer />
    </div>
  );
}
