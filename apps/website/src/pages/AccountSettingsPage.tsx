import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Smartphone } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { supabase } from "@shared/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProfileSettingsCard from "@/components/account/ProfileSettingsCard";
import ChangeEmailCard from "@/components/account/ChangeEmailCard";
import SetPasswordCard from "@/components/account/SetPasswordCard";
import RemindersCard from "@/components/account/RemindersCard";
import DeleteAccountDialog from "@/components/account/DeleteAccountDialog";
import { buttonVariants } from "@shared/components/ui/button";
import { Skeleton } from "@shared/components/ui/skeleton";
import DownloadAppButton from "@/components/DownloadAppButton";
import { useNoIndex } from "@/hooks/useNoIndex";
import Ribbon from "@/components/brand/Ribbon";
import { pt } from "@/lib/ribbon";
import { useAccountCopy } from "@/components/account/copy";
import fruitPhoto from "@/assets/account/account-fruit-1000.jpg";
import { useAccountBoxSize } from "@/hooks/useAccountBoxSize";
import "@/components/account/account.css";

/**
 * Account settings: profile, password, notifications, and account deletion — split
 * out from the activity dashboard at /account so that page stays focused on
 * acts/badges/commitment, and this one on managing the account itself.
 */
interface Profile {
  email?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  country?: string | null;
  public_name_mode?: string | null;
  custom_display_name?: string | null;
  display_name?: string | null;
}

// Dev-only preview (/account/settings?demo=1 on the dev server): sample profile, every control disabled, nothing saved.
const DEMO_USER = { id: "00000000-0000-0000-0000-000000000000", email: "maya.demo@example.com" };
const DEMO_PROFILE: Profile = { email: DEMO_USER.email, first_name: "Maya", last_name: "R.", country: "Puerto Rico", public_name_mode: "initial" };

/* the ribbon behind the photo card, drawn at its real size (560 x 320) */

const AccountSettingsPage = () => {
  useNoIndex();
  const { t } = useLanguage();
  const { c } = useAccountCopy();
  const { user: authUser, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const demo = import.meta.env.DEV && searchParams.get("demo") === "1";
  const user = demo ? DEMO_USER : authUser;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileRefresh, setProfileRefresh] = useState(0);

  useEffect(() => {
    if (demo) return;
    if (!loading && !user) navigate("/auth", { replace: true });
  }, [user, loading, navigate, demo]);

  useEffect(() => {
    if (demo) {
      setProfile(DEMO_PROFILE);
      setProfileLoading(false);
      return;
    }
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setProfile(data);
        setProfileLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user, profileRefresh, demo]);

  if (!demo && (loading || !user)) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-[#4a5875]">…</div>
      </div>
    );
  }
  if (!user) return null;

  const cards = (
    <>
      <div className="lg:col-span-2">
        {profileLoading ? (
          <Skeleton className="h-40 w-full rounded-[3px]" />
        ) : (
          <ProfileSettingsCard
            userId={user.id}
            profile={profile}
            onSaved={() => setProfileRefresh((n) => n + 1)}
          />
        )}
      </div>

      <ChangeEmailCard />

      <SetPasswordCard />

      <RemindersCard userId={user.id} email={profile?.email || user.email || ""} />

      <div className="bg-card border border-border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Smartphone className="text-primary" size={20} />
          <div>
            <h3 className="font-serif text-lg text-foreground">{t.account.downloadApp}</h3>
            <p className="text-sm text-foreground/60">app.pasalopalante.com</p>
          </div>
        </div>
        <DownloadAppButton className={buttonVariants({ variant: "outline" })} />
      </div>

      <div className="lg:col-span-2">
        <DeleteAccountDialog />
      </div>
    </>
  );

  return (
    <div className="acc acc-settings min-h-screen bg-white pt-[72px]">
      <Navbar />
      {demo && (
        <p className="m-0 bg-[#fdb813] px-4 py-2 text-center text-[13.5px] font-bold text-[#0e234b]">{c.demoBanner}</p>
      )}

      {/* a bright field with the page's name on tag bars, and real people beside it */}
      <header className="relative overflow-hidden bg-[#00a3e0]">
        <div className="mx-auto grid max-w-[1280px] items-end gap-8 px-4 pb-10 pt-8 md:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:pb-0 lg:pt-12">
          <div className="lg:pb-14">
            <button
              type="button"
              onClick={() => navigate("/account")}
              className="inline-flex h-11 items-center gap-2 rounded-[3px] bg-white px-4 text-[14.5px] font-extrabold text-[#0e234b] hover:bg-[#fdb813]"
            >
              <ArrowLeft size={18} />
              {t.account.backToDashboard}
            </button>

            <h1 className="m-0 mt-8 flex flex-col items-start text-[#0e234b]">
              <span className="sr-only">{t.navbar.myAccount}: </span>
              <span className="bg-white px-[0.35em] pb-[0.1em] pt-[0.06em] text-[24px] font-semibold md:text-[32px]">{c.settingsLine1}</span>
              <span className="-mt-0.5 ms-2 -rotate-2 bg-[#fdb813] px-[0.2em] pb-[0.06em] text-[52px] font-extrabold leading-[1.02] tracking-[-0.04em] md:text-[80px]">
                {c.settingsLine2}
              </span>
            </h1>
            <p className="m-0 mt-5 max-w-[34rem] text-[16px] font-semibold leading-relaxed text-[#0e234b]">{c.settingsBody}</p>
          </div>

          <SettingsPhoto />
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 pb-24 pt-10 md:px-6 md:pt-14">
        {demo ? (
          <fieldset disabled className="m-0 grid min-w-0 gap-6 border-0 p-0 lg:grid-cols-2">
            {cards}
          </fieldset>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">{cards}</div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default AccountSettingsPage;

/**
 * Real people (a Pásalo Pa'lante moment in a San Juan plaza, from the 2025 music video) with the brand ribbon behind
 * them: drawn 1:1 in its measured box, 64 px at its widest, a tapered tip showing at each side of the photo.
 */
function SettingsPhoto() {
  const [ref, box] = useAccountBoxSize<HTMLDivElement>();
  return (
    <div ref={ref} className="relative hidden h-[330px] w-[560px] max-w-full justify-self-end lg:block">
      {box && (
        <Ribbon
          // one gentle wave: in from the left, dipping behind the top of the photo, out again above it on the right
          anchors={[pt(14, 74), pt(box.w * 0.52, 120), pt(box.w - 14, 50)]}
          width={box.w}
          height={box.h}
          tone="sun"
          wmin={56}
          wmax={64}
          tip={130}
          px={64}
          pxSmall={40}
          viewAmount={0}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 h-full w-full"
        />
      )}
      <img
        src={fruitPhoto}
        alt=""
        width={1000}
        height={562}
        className="absolute bottom-[-24px] end-6 h-[250px] w-[380px] rotate-[1.5deg] rounded-[4px] object-cover object-[50%_30%] shadow-[0_24px_48px_-28px_rgba(14,35,75,0.55)]"
      />
    </div>
  );
}
