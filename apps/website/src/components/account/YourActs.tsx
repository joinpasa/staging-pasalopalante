import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Heart, Plus, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@shared/integrations/supabase/client";
import { useLanguage } from "@shared/contexts/LanguageContext";
import ShareGraphic from "@shared/components/share/ShareGraphic";
import ShareDialog from "@shared/components/share/ShareDialog";
import { siteOrigin, withReferral } from "@shared/lib/referral";
import { accountKeys, useAccountActs, useAccountProfile } from "@/hooks/useAccountData";
import { useAccountCopy } from "./copy";
import { Card, SkeletonBlock, formatDate, useDemoGuard } from "./ui";
import type { AccountAct } from "./data/types";

type Mode = "all" | "performed" | "received" | "witnessed";

const PUBLIC_BUCKET = "kindness-photos";
function publicPhotoUrl(path: string) {
  return supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(path).data.publicUrl;
}

const tileColours = (m: string) => ({ bg: MODE_STYLE[m]?.bg ?? "#f37023", fg: MODE_STYLE[m]?.fg ?? "#0e234b" });

// the overview's notes: three brand colours in turn, each tilted a little
const NOTE_TONES = [
  { bg: "#fdb813", fg: "#0e234b" },
  { bg: "#d81b60", fg: "#ffffff" },
  { bg: "#00a3e0", fg: "#0e234b" },
];
const NOTE_TILT = [-1.6, 1.1, -0.7];

// solid tags, full strength
export const MODE_STYLE: Record<string, { bg: string; fg: string; bar: string }> = {
  performed: { bg: "#f37023", fg: "#0e234b", bar: "#f37023" },
  received: { bg: "#d81b60", fg: "#ffffff", bar: "#d81b60" },
  witnessed: { bg: "#00a3e0", fg: "#0e234b", bar: "#00a3e0" },
};

/**
 * The member's acts: filter by kind, share one as a picture, delete one. `limit` shows a
 * short list on the overview with no filters.
 */
const YourActs = ({ userId, onShareAct, limit, onSeeAll }: { userId: string; onShareAct: () => void; limit?: number; onSeeAll?: () => void }) => {
  const { t } = useLanguage();
  const { c, lang } = useAccountCopy();
  const client = useQueryClient();
  const guard = useDemoGuard();
  const { data: acts } = useAccountActs(userId);
  const { data: profile } = useAccountProfile(userId);
  const referralCode = profile?.referralCode ?? null;
  const [mode, setMode] = useState<Mode>("all");
  const [shareAct, setShareAct] = useState<AccountAct | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const graphicRef = useRef<HTMLDivElement>(null);
  const short = typeof limit === "number";

  const remove = async (id: string) => {
    if (guard()) return;
    if (!confirm(t.account.confirmDeleteAct)) return;
    const { error } = await supabase.from("acts_of_kindness").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(t.account.deleted);
      client.invalidateQueries({ queryKey: accountKeys.acts(userId) });
      client.invalidateQueries({ queryKey: accountKeys.commitments(userId) });
      client.invalidateQueries({ queryKey: accountKeys.streak(userId) });
      client.invalidateQueries({ queryKey: accountKeys.badges(userId) });
    }
  };

  async function generatePng(): Promise<Blob | null> {
    if (!graphicRef.current) return null;
    const dataUrl = await toPng(graphicRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#ffffff" });
    const res = await fetch(dataUrl);
    return await res.blob();
  }

  // The old page looked up share.modePerformed etc., which don't exist, so it showed the raw mode.
  const modeLabel = (m: string) =>
    m === "performed" ? t.share.modeGaveShort : m === "received" ? t.share.modeReceivedShort : m === "witnessed" ? t.share.modeWitnessedShort : m;

  const all = acts ?? [];
  const filtered = all.filter((a) => mode === "all" || a.mode === mode);
  const list = short ? all.slice(0, limit) : filtered;
  const sharePhotoUrl = shareAct?.photo_paths?.length ? publicPhotoUrl(shareAct.photo_paths[0]) : null;
  const countOf = (m: Mode) => (m === "all" ? all.length : all.filter((a) => a.mode === m).length);
  // the filters are solid count tiles in the act colours; "all" is gold
  const filters: { id: Mode; label: string; bg: string; fg: string }[] = [
    { id: "all", label: c.actsAll, bg: "#fdb813", fg: "#0e234b" },
    { id: "performed", label: modeLabel("performed"), ...tileColours("performed") },
    { id: "received", label: modeLabel("received"), ...tileColours("received") },
    { id: "witnessed", label: modeLabel("witnessed"), ...tileColours("witnessed") },
  ];

  // On the overview: the latest acts as solid colour notes, each tilted a little, straight on the page.
  if (short) {
    return (
      <section aria-labelledby="acc-recent-acts">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 id="acc-recent-acts" className="acc-h-big m-0">
            {c.recentActs}
          </h2>
          {onSeeAll && all.length > 0 && (
            <button type="button" onClick={onSeeAll} className="acc-btn acc-btn-line acc-btn-sm">
              {c.seeAll}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          )}
        </div>
        {acts === undefined ? (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <SkeletonBlock key={i} className="h-40" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-[4px] bg-[#f37023] px-4 py-10 text-center text-[#0e234b]">
            <p className="m-0 max-w-sm text-[17px] font-extrabold">{c.actsEmpty}</p>
            <button type="button" onClick={onShareAct} className="acc-btn acc-btn-line">
              <Heart className="h-4 w-4" aria-hidden="true" />
              {c.shareAct}
            </button>
          </div>
        ) : (
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3 md:gap-5 md:px-1 md:pt-1">
            {list.map((a, i) => {
              const hasText = !!a.description?.trim();
              const text = hasText ? a.description : (t.account.emptyAct as Record<string, string>)[a.mode] ?? "";
              const tone = NOTE_TONES[i % NOTE_TONES.length];
              return (
                <li
                  key={a.id}
                  className="flex min-h-[176px] flex-col gap-3 rounded-[3px] p-5 shadow-[0_18px_30px_-24px_rgba(14,35,75,0.7)] transition-transform duration-300 hover:rotate-0"
                  style={{ background: tone.bg, color: tone.fg, transform: `rotate(${NOTE_TILT[i % NOTE_TILT.length]}deg)` }}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="acc-tag bg-white text-[#0e234b]">{modeLabel(a.mode)}</span>
                    <span className="text-[12.5px] font-bold">{formatDate(a.created_at, lang, { day: "numeric", month: "short" })}</span>
                  </span>
                  <p className={`m-0 line-clamp-4 text-[18px] leading-snug ${hasText ? "font-extrabold" : "font-semibold italic"}`}>{text}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-[13.5px] font-extrabold" aria-label={c.hearts(a.reaction_count)}>
                    <Heart className={`h-4 w-4 ${a.reaction_count > 0 ? "fill-current" : ""}`} aria-hidden="true" />
                    {a.reaction_count}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  }

  return (
    <Card
      accent="orange"
      title={short ? c.recentActs : c.actsHeading}
      action={
        short ? (
          onSeeAll && all.length > 0 && (
            <button type="button" onClick={onSeeAll} className="acc-btn-quiet">
              {c.seeAll}
            </button>
          )
        ) : (
          <button type="button" onClick={onShareAct} className="acc-btn acc-btn-orange acc-btn-sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.account.logAnother}
          </button>
        )
      }
    >
      {!short && acts && <p className="m-0 -mt-3 mb-4 text-[14px] font-semibold text-[#4a5875]">{c.actsCount(all.length)}</p>}

      {!short && (
        <div role="tablist" aria-label={c.actsHeading} className="mb-6 grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {filters.map((f) => {
            const on = mode === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setMode(f.id)}
                className="relative flex items-end justify-between gap-2 rounded-[4px] px-4 pb-3 pt-3.5 text-start transition-transform duration-200 hover:-translate-y-0.5"
                style={{ background: f.bg, color: f.fg, boxShadow: on ? "inset 0 0 0 4px #0e234b" : undefined }}
              >
                <span className="flex flex-col">
                  <span className="acc-num text-[34px] leading-none md:text-[40px]">{acts ? countOf(f.id) : "–"}</span>
                  <span className="mt-1.5 text-[14.5px] font-extrabold">{f.label}</span>
                </span>
                {on && (
                  <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-[#0e234b] text-white" aria-hidden="true">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {acts === undefined ? (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <SkeletonBlock key={i} className="h-32" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center gap-4 border-2 border-dashed border-[#f37023] px-4 py-10 text-center">
          <p className="m-0 max-w-sm text-[15px] font-bold text-[#0e234b]">{all.length === 0 ? c.actsEmpty : c.actsFilterEmpty}</p>
          {all.length === 0 && (
            <button type="button" onClick={onShareAct} className="acc-btn acc-btn-orange">
              <Heart className="h-4 w-4" aria-hidden="true" />
              {c.shareAct}
            </button>
          )}
        </div>
      ) : (
        <ul className={`m-0 grid list-none gap-3 p-0 ${short ? "md:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-3"}`}>
          {list.map((a) => {
            const hasText = !!a.description?.trim();
            const text = hasText ? a.description : (t.account.emptyAct as Record<string, string>)[a.mode] ?? "";
            const style = MODE_STYLE[a.mode] ?? MODE_STYLE.performed;
            const photo = a.photo_paths?.[0];
            return (
              <li key={a.id} className="group relative flex flex-col border-[1.5px] border-[#dcecf5] bg-white">
                <span className="block h-2" style={{ background: style.bar }} aria-hidden="true" />
                <div className="flex flex-1 flex-col gap-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="acc-tag" style={{ background: style.bg, color: style.fg }}>
                      {modeLabel(a.mode)}
                    </span>
                    <span className="text-[12px] font-semibold text-[#7a8499]">{formatDate(a.created_at, lang, { day: "numeric", month: "short" })}</span>
                  </div>
                  <div className="flex gap-3">
                    {photo && !short && (
                      <img src={publicPhotoUrl(photo)} alt="" className="h-14 w-14 shrink-0 rounded-sm object-cover" loading="lazy" />
                    )}
                    <p className={`m-0 line-clamp-3 text-[14.5px] leading-snug ${hasText ? "font-semibold text-[#0e234b]" : "font-medium italic text-[#4a5875]"}`}>
                      {text}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-1 text-[12.5px] font-bold">
                    <span className="inline-flex items-center gap-1 text-[#d81b60]" aria-label={c.hearts(a.reaction_count)}>
                      <Heart className={`h-3.5 w-3.5 ${a.reaction_count > 0 ? "fill-current" : ""}`} aria-hidden="true" />
                      {a.reaction_count}
                    </span>
                    {!short && (
                      <span className="flex items-center gap-1">
                        {hasText && (
                          <button
                            type="button"
                            onClick={() => {
                              setShareAct(a);
                              setShareOpen(true);
                            }}
                            className="inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-[#0086ba] hover:bg-[#e6f6fc]"
                          >
                            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {t.share.shareButton}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => remove(a.id)}
                          aria-label={c.deleteAct}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#7a8499] hover:bg-[#fbe9f0] hover:text-[#a3134a] md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* off-screen picture for sharing */}
      {shareAct && (
        <div aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: 540, pointerEvents: "none", opacity: 0 }}>
          <ShareGraphic
            ref={graphicRef}
            description={shareAct.description}
            firstName={shareAct.first_name}
            mode={shareAct.mode}
            seed={shareAct.id}
            photoUrl={sharePhotoUrl}
          />
        </div>
      )}

      {!short && (
        <ShareDialog
          open={shareOpen}
          onOpenChange={(o) => {
            setShareOpen(o);
            if (!o) setShareAct(null);
          }}
          getImageBlob={generatePng}
          shareUrl={withReferral(`${siteOrigin()}/wave/${shareAct?.id ?? ""}`, referralCode)}
          shareText={`${shareAct?.description || t.share.defaultGraphicLine} #PasaloPalante`}
          title={t.share.shareDialog.title}
          description={t.share.shareDialog.description}
          helperText={t.share.shareDialog.helper}
          labels={{
            nativeShare: t.share.shareDialog.nativeShare,
            facebook: t.share.shareDialog.facebook,
            twitter: t.share.shareDialog.twitter,
            whatsapp: t.share.shareDialog.whatsapp,
            linkedin: t.share.shareDialog.linkedin,
            instagram: t.share.shareDialog.instagram,
            copyLink: t.share.shareDialog.copyLink,
            download: t.share.shareDialog.download,
            copied: t.share.copied,
            instagramHint: t.share.shareDialog.instagramHint,
            shareFailed: t.share.shareDialog.shareFailed,
          }}
        />
      )}
    </Card>
  );
};

export default YourActs;
