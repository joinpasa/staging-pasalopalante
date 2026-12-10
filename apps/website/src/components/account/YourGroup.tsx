import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Crown, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@shared/integrations/supabase/client";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { accountKeys, useAccountGroup } from "@/hooks/useAccountData";
import { SkeletonBlock, useDemoGuard } from "./ui";
import type { GroupStats } from "./data/types";

/** The member's kindness group, its numbers, and (for a leader) the group pledge. Hidden when there's no group. */
const YourGroup = ({ userId }: { userId: string }) => {
  const { t, lang } = useLanguage();
  const client = useQueryClient();
  const guard = useDemoGuard();
  const { data: group, isLoading } = useAccountGroup(userId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(100);
  const [saving, setSaving] = useState(false);

  if (isLoading) return <SkeletonBlock className="h-40 w-full" />;
  if (!group) return null;
  const { org, stats, parentStats, isLeader, commitment } = group;

  const save = async () => {
    if (!commitment || draft < 100) return;
    if (guard()) return setEditing(false);
    setSaving(true);
    const { error } = await supabase.from("commitments").update({ pledge_count: draft }).eq("id", commitment.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t.account.saved);
    setEditing(false);
    client.invalidateQueries({ queryKey: accountKeys.group(userId) });
  };

  return (
    // white, with the group's name big and its numbers on solid colour tiles (the page stays mostly white)
    <section className="acc-card grid gap-6 p-6 text-[#0e234b] md:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center" aria-labelledby="acc-group">
      <div className="min-w-0">
        <h2 id="acc-group" className="acc-eyebrow m-0">
          {t.account.groupHeading}
        </h2>
        <div className="mt-3 flex items-center gap-4">
          {org.logo_url ? (
            <img src={org.logo_url} alt="" className="h-16 w-16 shrink-0 rounded-sm border-[1.5px] border-[#dcecf5] bg-white object-contain p-1.5" />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm bg-[#d81b60] text-white" aria-hidden="true">
              <Users className="h-8 w-8" />
            </span>
          )}
          <div className="min-w-0">
            <div className="text-[28px] font-extrabold leading-[1.05] tracking-[-0.02em] md:text-[36px]">{org.name}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13.5px] font-bold text-[#33415e]">
              {org.chapter && <span>{org.chapter}</span>}
              {isLeader && (
                <span className="acc-tag acc-tag--gold">
                  <Crown className="h-3 w-3" aria-hidden="true" />
                  {t.account.leaderRole}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="min-w-0">
        {stats && (
          <div className="flex flex-col gap-4">
            <div>
              {parentStats && <p className="m-0 mb-2 text-[13px] font-extrabold">{t.account.yourChapter}</p>}
              <StatGrid stats={stats} lang={lang} />
            </div>
            {parentStats && (
              <div>
                <p className="m-0 mb-2 text-[13px] font-extrabold">{t.account.wholeOrg}</p>
                <StatGrid stats={parentStats} lang={lang} />
              </div>
            )}
          </div>
        )}

        {isLeader && commitment && (
          <div className="mt-5 border-t-[1.5px] border-[#dcecf5] pt-4">
            <p className="m-0 mb-2 text-[13px] font-extrabold">{t.account.groupPledgeHeading}</p>
            {editing ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={100}
                  max={1000000000}
                  value={draft}
                  onChange={(e) => setDraft(Math.max(100, parseInt(e.target.value || "100", 10)))}
                  className="acc-field !h-10 !w-32"
                  aria-label={t.account.groupPledgeHeading}
                />
                <button type="button" onClick={save} disabled={saving} className="acc-btn acc-btn-orange acc-btn-sm">
                  {t.account.save}
                </button>
                <button type="button" onClick={() => setEditing(false)} className="acc-btn acc-btn-line acc-btn-sm">
                  {t.account.cancel}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="acc-num text-[30px]">{new Intl.NumberFormat(lang).format(commitment.pledge_count)}</span>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(commitment.pledge_count);
                    setEditing(true);
                  }}
                  className="acc-btn acc-btn-line acc-btn-sm"
                >
                  {t.account.modify}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

function StatGrid({ stats, lang }: { stats: GroupStats; lang: string }) {
  const { t } = useLanguage();
  const nf = new Intl.NumberFormat(lang);
  const cells = [
    { label: t.account.members, value: stats.member_count },
    { label: t.account.acts, value: stats.total_acts },
    { label: t.account.pledges, value: stats.total_pledged },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {cells.map((cell, i) => (
        <div
          key={cell.label}
          className="rounded-[3px] px-3 py-3.5 md:px-4"
          style={{ background: ["#00a3e0", "#f37023", "#fdb813"][i % 3], color: "#0e234b" }}
        >
          <div className="acc-num text-[30px] leading-none md:text-[36px]">{nf.format(Number(cell.value) || 0)}</div>
          <div className="mt-2 text-[12.5px] font-extrabold leading-tight">{cell.label}</div>
        </div>
      ))}
    </div>
  );
}

export default YourGroup;
