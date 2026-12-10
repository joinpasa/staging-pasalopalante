import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Loader2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@shared/components/ui/tabs";
import { Dialog, DialogContent } from "@shared/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useAuth } from "@shared/contexts/AuthContext";
import { supabase } from "@shared/integrations/supabase/client";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { toast } from "sonner";
import { cn } from "@shared/lib/utils";
import WallCard, { WallMode, wallTone } from "./WallCard";
import { useNavTucked } from "@/components/redesign/story/ui";
import WallDialogBody from "./WallDialogBody";

import {
  parseYouTubeId,
  getYouTubeThumbnail,
  getYouTubeEmbedUrl,
} from "@shared/lib/youtube";
import { detectSocialLink } from "@shared/lib/socialLinks";

type TabValue = "all" | WallMode;
type SortValue = "liked" | "recent";
// Same Worldwide / My country / My chain filter as the app's Wall.
type ScopeValue = "world" | "country" | "mine";

interface ActRow {
  id: string;
  description: string | null;
  first_name: string | null;
  photo_paths: string[] | null;
  video_url: string | null;
  link_preview_image: string | null;
  created_at: string;
  mode: string;
  act_type: string | null;
  language: string | null;
}


interface ActWithCount extends ActRow {
  reaction_count: number;
  reacted: boolean;
}

const PUBLIC_BUCKET = "kindness-photos";
const PAGE_SIZE = 9;
const LIKED_CANDIDATE_BATCH = 120;
const SCOPES = [
  { value: "world", label: "worldwide" },
  { value: "country", label: "myCountry" },
  { value: "mine", label: "myChain" },
] as const satisfies readonly { value: ScopeValue; label: string }[];
const ACT_COLUMNS =
  "id, description, first_name, photo_paths, video_url, link_preview_image, created_at, mode, act_type, language";

function publicPhotoUrl(path: string) {
  return supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(path).data.publicUrl;
}

export default function WallOfKindness() {
  const { t } = useLanguage();
  const { user } = useAuth();
  // the filter bar sits under the site navigation, and slides up to the top while the navigation is tucked away
  const navTucked = useNavTucked();
  const [tab, setTab] = useState<TabValue>("all");
  const [sort, setSort] = useState<SortValue>("liked");
  const [scope, setScope] = useState<ScopeValue>("world");
  // Signed-in user's profile country; undefined while it's still loading.
  const [country, setCountry] = useState<string | null | undefined>(undefined);
  const [items, setItems] = useState<ActWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [openAct, setOpenAct] = useState<ActWithCount | null>(null);

  // For "recent" sort we use a DB offset.
  // For "liked" sort we hold a buffer of merged candidates sorted by hearts
  // and slice 9 at a time, fetching another batch when buffer runs low.
  const recentOffsetRef = useRef(0);
  const likedBufferRef = useRef<ActWithCount[]>([]);
  const likedFetchedOffsetRef = useRef(0);
  const likedDoneRef = useRef(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Bumped every time tab/sort/user changes so an in-flight loadMore() from
  // the *previous* selection (its while-loop for "liked" sort especially
  // can span several awaited round-trips) can tell it's stale once it
  // resolves, instead of appending wrong-mode results into the now-reset
  // items and mutating the refs the new selection is also using.
  const genRef = useRef(0);

  useEffect(() => {
    if (!user) {
      setCountry(null);
      return;
    }
    let cancelled = false;
    setCountry(undefined);
    supabase
      .from("profiles")
      .select("country")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setCountry(data?.country?.trim() || null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // My country / My chain need an account (and a country); until then the
  // grid is replaced by a prompt and nothing is fetched.
  const scopeBlocked =
    scope !== "world" && (!user || (scope === "country" && !country));

  // Reset state whenever tab, sort or scope changes
  useEffect(() => {
    genRef.current += 1;
    setItems([]);
    setHasMore(true);
    recentOffsetRef.current = 0;
    likedBufferRef.current = [];
    likedFetchedOffsetRef.current = 0;
    likedDoneRef.current = false;
    if (scope === "country" && country === undefined) return; // wait for the profile
    loadMore(true, genRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, sort, user, scope, country]);

  async function attachCounts(rows: ActRow[]): Promise<ActWithCount[]> {
    const ids = rows.map((r) => r.id);
    const counts: Record<string, number> = {};
    const myReactions = new Set<string>();
    if (ids.length) {
      // Public aggregate, same anon-visible data regardless of who's asking —
      // use the session-free client, same as the base acts query below.
      const { data: rx } = await supabasePublic.rpc("reaction_counts", { _act_ids: ids });
      (rx ?? []).forEach((r: { act_id: string; count: number }) => {
        counts[r.act_id] = Number(r.count) || 0;
      });
      if (user) {
        // Needs the real session — this one is genuinely user-specific.
        const { data: mine } = await supabase.rpc("my_reactions", { _act_ids: ids });
        (mine ?? []).forEach((r: { act_id: string }) => myReactions.add(r.act_id));
      }
    }
    return rows.map((a) => ({
      ...a,
      reaction_count: counts[a.id] ?? 0,
      reacted: myReactions.has(a.id),
    }));
  }

  // One page of acts for the current tab and scope, newest first, starting
  // at `from`. Returns fewer than `count` rows once the source runs out.
  async function fetchRows(from: number, count: number): Promise<ActRow[]> {
    const to = from + count - 1;
    if (scope === "country") {
      // Acts carry no country; the RPC matches on the author's profile.
      const { data: idRows, error: idError } = await supabasePublic.rpc("wall_act_ids_by_country", {
        _country: country ?? "",
        _mode: tab === "all" ? undefined : tab,
        _with_description: true,
        _limit: count,
        _offset: from,
      });
      if (idError) throw idError;
      const ids = (idRows ?? []).map((r) => r.id);
      if (ids.length === 0) return [];
      const { data, error } = await supabasePublic
        .from("acts_of_kindness")
        .select(ACT_COLUMNS)
        .in("id", ids)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as ActRow[]) ?? [];
    }
    // My chain: the member's own acts, like the app (needs their session).
    let q =
      scope === "mine"
        ? supabase.from("acts_of_kindness").select(ACT_COLUMNS).eq("user_id", user!.id)
        : supabasePublic.from("acts_of_kindness").select(ACT_COLUMNS).eq("status", "published");
    q = q.not("description", "is", null).neq("description", "");
    if (tab !== "all") q = q.eq("mode", tab);
    const { data, error } = await q.order("created_at", { ascending: false }).range(from, to);
    if (error) throw error;
    return (data as ActRow[]) ?? [];
  }

  async function loadMore(initial = false, gen = genRef.current) {
    if (scopeBlocked) {
      setLoading(false);
      setHasMore(false);
      return;
    }
    if (initial) {
      setLoading(true);
    } else {
      if (loadingMore || !hasMore) return;
      setLoadingMore(true);
    }
    try {
      if (sort === "recent") {
        const data = await fetchRows(recentOffsetRef.current, PAGE_SIZE);
        if (gen !== genRef.current) return; // stale — tab/sort/user changed while this was in flight
        const merged = await attachCounts(data);
        if (gen !== genRef.current) return;
        recentOffsetRef.current += merged.length;
        setItems((prev) => dedupe([...prev, ...merged]));
        if (data.length < PAGE_SIZE) setHasMore(false);
      } else {
        // liked sort — fill buffer until we have ≥ PAGE_SIZE or source exhausted
        while (likedBufferRef.current.length < PAGE_SIZE && !likedDoneRef.current) {
          const rows = await fetchRows(likedFetchedOffsetRef.current, LIKED_CANDIDATE_BATCH);
          if (gen !== genRef.current) return; // stale — abandon before touching the new selection's refs
          const merged = await attachCounts(rows);
          if (gen !== genRef.current) return;
          likedFetchedOffsetRef.current += rows.length;
          if (rows.length < LIKED_CANDIDATE_BATCH) likedDoneRef.current = true;
          likedBufferRef.current = [...likedBufferRef.current, ...merged];
        }
        // Sort full buffer by hearts desc, then recent desc
        likedBufferRef.current.sort(
          (a, b) =>
            b.reaction_count - a.reaction_count ||
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
        const next = likedBufferRef.current.splice(0, PAGE_SIZE);
        setItems((prev) => dedupe([...prev, ...next]));
        if (next.length < PAGE_SIZE && likedDoneRef.current) setHasMore(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (gen === genRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }

  function dedupe(arr: ActWithCount[]) {
    const seen = new Set<string>();
    return arr.filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));
  }

  // Infinite scroll
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore(false);
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, hasMore, loadingMore, sort, tab, scope, country]);

  async function toggleReaction(act: ActWithCount) {
    if (!user) {
      toast(t.inspiration.signInToReact);
      return;
    }
    const wasReacted = act.reacted;
    setItems((prev) =>
      prev.map((p) =>
        p.id === act.id
          ? { ...p, reacted: !wasReacted, reaction_count: p.reaction_count + (wasReacted ? -1 : 1) }
          : p,
      ),
    );
    if (wasReacted) {
      await supabase
        .from("act_reactions")
        .delete()
        .eq("act_id", act.id)
        .eq("user_id", user.id)
        .eq("reaction", "heart");
    } else {
      const { error } = await supabase
        .from("act_reactions")
        .insert({ act_id: act.id, user_id: user.id, reaction: "heart" });
      if (error && !String(error.message).includes("duplicate")) {
        setItems((prev) =>
          prev.map((p) =>
            p.id === act.id
              ? { ...p, reacted: wasReacted, reaction_count: p.reaction_count + (wasReacted ? 1 : -1) }
              : p,
          ),
        );
      }
    }
  }

  const dialogYouTubeId = useMemo(
    () => parseYouTubeId(openAct?.video_url),
    [openAct],
  );
  // Non-YouTube platforms (Facebook, Instagram, TikTok, X) don't get a rich
  // inline PLAYER here — Meta's oEmbed in particular requires an approved
  // Developer App + access token and still fails for most personal-profile
  // posts. They do get a thumbnail when fetch-link-preview managed to scrape
  // one from the post's own Open Graph tags (link_preview_image); either
  // way, the actual click target is always a plain "view the original post"
  // link, since that's what's reliable for every one of these.
  const dialogSocialLink = useMemo(
    () => (dialogYouTubeId ? null : detectSocialLink(openAct?.video_url)),
    [openAct, dialogYouTubeId],
  );
  const dialogPreviewImage = dialogSocialLink ? openAct?.link_preview_image ?? null : null;

  const sortSelect = (triggerClassName: string) => (
    <Select value={sort} onValueChange={(v) => setSort(v as SortValue)}>
      <SelectTrigger className={cn("rounded-[4px] border-2 border-pkf-navy/20 bg-white font-bold text-pkf-navy", triggerClassName)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="liked">{t.inspiration.sortMostLiked}</SelectItem>
        <SelectItem value="recent">{t.inspiration.sortMostRecent}</SelectItem>
      </SelectContent>
    </Select>
  );

  const scopePills = (className: string) => (
    <div className={cn("flex flex-wrap gap-2", className)} role="tablist" aria-label={t.appWall.filterAria}>
      {SCOPES.map(({ value, label }) => {
        const active = value === scope;
        return (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setScope(value)}
            className={cn(
              "min-h-[44px] whitespace-nowrap rounded-[4px] px-3.5 py-2 text-sm font-bold transition-colors lg:min-h-[40px]",
              active
                ? "bg-pkf-gold text-pkf-navy"
                : "bg-white text-pkf-navy shadow-[inset_0_0_0_2px_#dcecf5] hover:bg-pkf-sky-wash",
            )}
          >
            {t.appWall[label]}
          </button>
        );
      })}
    </div>
  );

  return (
    <section id="stories" className="scroll-mt-16 bg-white pb-24 md:pb-32">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        {/* Sticky control bar */}
        <div
          className="relative z-30 -mx-5 mb-10 border-b-2 border-pkf-sky-wash bg-white/95 px-5 py-3 backdrop-blur-md transition-[top] duration-300 md:-mx-10 md:px-10 lg:sticky lg:-mx-14 lg:px-14 lg:top-[var(--wall-bar-top)]"
          style={{ ["--wall-bar-top" as string]: navTucked ? "0px" : "72px" }}
        >
          <div>
            {/* Mobile / tablet: stacked rows */}
            <div className="lg:hidden space-y-2">
              <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)} className="w-full">
                <TabsList className="grid h-auto w-full grid-cols-4 items-center rounded-[5px] bg-pkf-sky-wash p-1">
                  <TabsTrigger value="all" className="h-11 px-1 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabAll}</TabsTrigger>
                  <TabsTrigger value="performed" className="h-11 px-1 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabGiven}</TabsTrigger>
                  <TabsTrigger value="received" className="h-11 px-1 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabReceived}</TabsTrigger>
                  <TabsTrigger value="witnessed" className="h-11 px-1 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabSeen}</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex flex-wrap items-center gap-2">
                {scopePills("gap-2")}
                {sortSelect("h-11 w-auto min-w-[9rem] text-sm")}
              </div>

            </div>

            {/* Desktop: heading, then mode tabs (left) · scope (center) · sort (right) */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)} className="w-auto justify-self-start">
                  <TabsList className="grid h-11 grid-cols-4 items-center rounded-[5px] bg-pkf-sky-wash p-1">
                    <TabsTrigger value="all" className="h-8 px-3 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabAll}</TabsTrigger>
                    <TabsTrigger value="performed" className="h-8 px-3 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabGiven}</TabsTrigger>
                    <TabsTrigger value="received" className="h-8 px-3 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabReceived}</TabsTrigger>
                    <TabsTrigger value="witnessed" className="h-8 px-3 text-sm rounded-[4px] font-bold text-pkf-navy data-[state=active]:bg-pkf-magenta data-[state=active]:text-white data-[state=active]:shadow-none">{t.inspiration.tabSeen}</TabsTrigger>
                  </TabsList>
                </Tabs>
                {scopePills("justify-center flex-nowrap")}
                <div className="justify-self-end">{sortSelect("h-11 w-48 text-sm")}</div>
              </div>
            </div>
          </div>
        </div>

        {scope !== "world" && !user ? (
          <p className="py-14 text-center text-lg font-semibold text-pkf-navy">
            {scope === "mine" ? t.appWall.yourChainAppears : t.appWall.yourCountryAppears}{" "}
            <Link to="/auth" className="font-extrabold text-pkf-magenta underline decoration-2 underline-offset-4">
              {t.appWall.joinOrLogin}
            </Link>
          </p>
        ) : scope === "country" && country === null ? (
          <p className="py-14 text-center text-lg font-semibold text-pkf-navy">
            {t.appWall.noCountrySet}{" "}
            <Link to="/account/settings" className="font-extrabold text-pkf-magenta underline decoration-2 underline-offset-4">
              {t.appWall.addCountry}
            </Link>
          </p>
        ) : loading || (scope === "country" && country === undefined) ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-pkf-magenta" size={30} />
          </div>
        ) : items.length === 0 ? (
          <p className="py-14 text-center text-lg font-semibold text-pkf-navy">
            {scope === "mine"
              ? t.appWall.noPersonalActs
              : scope === "country"
              ? t.appWall.noCountryActs.replace("{country}", country ?? "")
              : t.inspiration.wallEmpty}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-x-7 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((a) => {
                const photoUrl =
                  a.photo_paths && a.photo_paths.length > 0
                    ? publicPhotoUrl(a.photo_paths[0])
                    : null;
                const ytId = parseYouTubeId(a.video_url);
                const videoThumbUrl = ytId ? getYouTubeThumbnail(ytId) : null;
                const socialLink = ytId ? null : detectSocialLink(a.video_url);
                const socialPreviewImage = socialLink ? a.link_preview_image : null;
                return (
                  <WallCard
                    key={a.id}
                    id={a.id}
                    description={a.description}
                    firstName={a.first_name}
                    mode={(a.mode as WallMode) ?? "performed"}
                    actType={a.act_type}
                    language={a.language}
                    photoUrl={photoUrl}
                    videoThumbUrl={videoThumbUrl}
                    socialLink={socialLink}
                    socialPreviewImage={socialPreviewImage}
                    reactionCount={a.reaction_count}
                    reacted={a.reacted}
                    onToggleReact={() => toggleReaction(a)}
                    onOpen={() => setOpenAct(a)}
                  />

                );
              })}
            </div>
            <div ref={sentinelRef} className="h-10" />
            {loadingMore && (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-pkf-magenta" size={24} />
              </div>
            )}
            {!hasMore && items.length > 0 && (
              <p className="py-8 text-center text-sm font-bold text-pkf-navy">
                {t.inspiration.wallEnd}
              </p>
            )}
          </>
        )}
      </div>

      <Dialog open={!!openAct} onOpenChange={(o) => !o && setOpenAct(null)}>
        <DialogContent
          className="max-w-2xl overflow-hidden rounded-[6px] border-0 bg-white p-0"
          style={{ boxShadow: `0 0 0 6px ${wallTone(openAct?.id).bg}, 0 40px 80px -30px rgba(14,35,75,0.6)` }}
        >
          {openAct && (() => {
            const live = items.find((i) => i.id === openAct.id) ?? openAct;
            const photo =
              live.photo_paths && live.photo_paths.length > 0
                ? publicPhotoUrl(live.photo_paths[0])
                : null;
            return (
              <div className="flex flex-col max-h-[85vh]">
                {dialogYouTubeId ? (
                  <div className="aspect-video w-full" style={{ background: "#e8f6fc" }}>
                    <iframe
                      src={getYouTubeEmbedUrl(dialogYouTubeId)}
                      className="w-full h-full"
                      title="Video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : photo ? (
                  <div className="flex w-full items-center justify-center bg-pkf-sky-wash" style={{ maxHeight: "55vh" }}>
                    <img
                      src={photo}
                      alt=""
                      className="max-w-full max-h-[55vh] w-auto h-auto object-contain"
                    />
                  </div>
                ) : dialogPreviewImage ? (
                  <a
                    href={dialogSocialLink!.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center bg-pkf-sky-wash transition-opacity hover:opacity-90"
                    style={{ maxHeight: "55vh" }}
                  >
                    <img
                      src={dialogPreviewImage}
                      alt=""
                      className="max-w-full max-h-[55vh] w-auto h-auto object-contain"
                    />
                  </a>
                ) : null}
                <WallDialogBody
                  id={live.id}
                  description={live.description}
                  firstName={live.first_name}
                  language={live.language}
                  reactionCount={live.reaction_count}
                  reacted={live.reacted}
                  anonymousLabel={t.inspiration.anonymous}
                  onToggleReact={() => toggleReaction(live)}
                  socialLink={dialogSocialLink}
                />

              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </section>
  );
}
