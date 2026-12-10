import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Target } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@shared/integrations/supabase/client";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { isRateLimitedError, pickRateLimitCheer } from "@shared/lib/rateLimitCheer";
import { accountKeys, useAccountCommitments } from "@/hooks/useAccountData";
import { useAccountCopy } from "./copy";
import { Card, SkeletonBlock, formatDate, useDemoGuard } from "./ui";

const PRESETS = [1, 5, 10, 25, 100];
const MAX = 1_000_000_000;

/** The personal pledge: progress against it, change it, or make one. */
const YourCommitment = ({ userId, email }: { userId: string; email: string }) => {
  const { t, lang } = useLanguage();
  const { c } = useAccountCopy();
  const client = useQueryClient();
  const guard = useDemoGuard();
  const { data } = useAccountCommitments(userId);
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [creating, setCreating] = useState(false);
  const [newCount, setNewCount] = useState(10);
  const [newCountText, setNewCountText] = useState("10");
  const [busy, setBusy] = useState(false);
  const nf = new Intl.NumberFormat(lang);

  const refresh = () => {
    client.invalidateQueries({ queryKey: accountKeys.commitments(userId) });
  };

  const active = data?.items[0];
  const done = data?.publishedActs ?? 0;
  const pct = active ? Math.min(100, Math.round((done / active.pledge_count) * 100)) : 0;

  const save = async () => {
    if (!active) return;
    const parsed = parseInt(draftText, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    if (guard()) return setEditing(false);
    setBusy(true);
    const { error } = await supabase
      .from("commitments")
      .update({ pledge_count: Math.min(MAX, parsed) })
      .eq("id", active.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success(t.account.saved);
      setEditing(false);
      refresh();
    }
  };

  const submitNew = async () => {
    if (newCount < 1 || !email) return;
    if (guard()) return setCreating(false);
    setBusy(true);
    try {
      const { error } = await supabase.functions.invoke("submit-commitment", {
        body: { type: "individual", email, pledge_count: newCount, lang },
      });
      if (error) {
        toast.error(isRateLimitedError(error) ? pickRateLimitCheer(lang) : error.message || "Could not save");
        return;
      }
      toast.success(t.account.saved);
      setCreating(false);
      refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      id="acc-pledge"
      accent="magenta"
      title={c.pledgeHeading}
      action={
        active &&
        !editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setDraftText(String(active.pledge_count));
            }}
            className="acc-btn-quiet"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            {c.pledgeChange}
          </button>
        )
      }
    >
      {data === undefined ? (
        <SkeletonBlock className="h-24 w-full" />
      ) : !active ? (
        creating ? (
          <div className="flex flex-col gap-4">
            <p className="m-0 text-[15px] font-semibold">{c.pledgeQuestion}</p>
            <div className="flex flex-wrap items-center gap-2">
              {PRESETS.map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => {
                    setNewCount(n);
                    setNewCountText(String(n));
                  }}
                  className={`h-11 min-w-[52px] rounded-sm px-3 text-[15px] font-extrabold transition-colors ${
                    newCount === n ? "bg-[#f37023] text-[#0e234b] shadow-[inset_0_0_0_2px_#0e234b]" : "bg-white shadow-[inset_0_0_0_2px_#0e234b] hover:bg-[#fdb813]"
                  }`}
                >
                  {n}
                </button>
              ))}
              <label className="sr-only" htmlFor="acc-new-pledge">
                {c.pledgeHeading}
              </label>
              <input
                id="acc-new-pledge"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX}
                value={newCountText}
                onChange={(e) => {
                  setNewCountText(e.target.value);
                  const parsed = parseInt(e.target.value, 10);
                  if (Number.isFinite(parsed)) setNewCount(Math.min(MAX, Math.max(1, parsed)));
                }}
                onBlur={() => {
                  const parsed = parseInt(newCountText, 10);
                  const next = Number.isFinite(parsed) ? Math.min(MAX, Math.max(1, parsed)) : 1;
                  setNewCount(next);
                  setNewCountText(String(next));
                }}
                className="acc-field !h-11 !w-28"
              />
            </div>
            <p className="m-0 text-[13px] font-medium text-[#4a5875]">{c.pledgeNote}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={submitNew} disabled={busy} className="acc-btn acc-btn-orange">
                {c.pledgeSave}
              </button>
              <button type="button" onClick={() => setCreating(false)} className="acc-btn acc-btn-line">
                {t.account.cancel}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-4 border-2 border-dashed border-[#d81b60] p-5">
            <p className="m-0 text-[17px] font-extrabold">{c.pledgeEmpty}</p>
            <button type="button" onClick={() => setCreating(true)} className="acc-btn acc-btn-magenta">
              <Target className="h-4 w-4" aria-hidden="true" />
              {c.pledgeMake}
            </button>
          </div>
        )
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <p className="m-0 flex items-baseline gap-2">
              <span className="acc-num text-[56px] leading-none md:text-[64px]">{nf.format(done)}</span>
              <span className="text-[20px] font-extrabold">/ {nf.format(active.pledge_count)}</span>
            </p>
            <span className="acc-tag acc-tag--magenta !text-[16px]">{pct}%</span>
          </div>
          <div className="acc-bigbar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={c.pledgeHeading}>
            <span style={{ width: `${Math.max(pct, done > 0 ? 3 : 0)}%` }} />
          </div>
          <p className="m-0 text-[14px] font-medium text-[#33415e]">{c.pledgeBody(active.pledge_count)}</p>

          {editing && (
            <div className="flex flex-wrap items-center gap-2 border-t-[1.5px] border-[#dcecf5] pt-4">
              <label className="sr-only" htmlFor="acc-edit-pledge">
                {c.pledgeHeading}
              </label>
              <input
                id="acc-edit-pledge"
                type="number"
                inputMode="numeric"
                min={1}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                className="acc-field !h-11 !w-32"
              />
              <button type="button" onClick={save} disabled={busy} className="acc-btn acc-btn-orange">
                {t.account.save}
              </button>
              <button type="button" onClick={() => setEditing(false)} className="acc-btn acc-btn-line">
                {t.account.cancel}
              </button>
            </div>
          )}

          {data.items.length > 1 && (
            <details className="mt-1">
              <summary className="cursor-pointer text-[13px] font-bold text-[#0086ba]">{c.pastPledges(data.items.length - 1)}</summary>
              <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-[13px] font-semibold text-[#4a5875]">
                {data.items.slice(1).map((item) => (
                  <li key={item.id}>
                    {formatDate(item.created_at, lang)} · {nf.format(item.pledge_count)}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </Card>
  );
};

export default YourCommitment;
