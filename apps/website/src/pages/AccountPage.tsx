import { lazy, Suspense, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@shared/contexts/AuthContext";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { supabase } from "@shared/integrations/supabase/client";
import type { Tables } from "@shared/integrations/supabase/types";
import { isRateLimitedError, pickRateLimitCheer } from "@shared/lib/rateLimitCheer";
import { submitPPLForm } from "@shared/lib/pplForm";
import AccountDashboard from "@/components/account/AccountDashboard";
import WelcomeCarousel, { type OnboardingResult } from "@/components/account/WelcomeCarousel";
import { accountKeys } from "@/hooks/useAccountData";
import { useNoIndex } from "@/hooks/useNoIndex";

/**
 * Local demo (/account?demo=1) with sample data and no sign-in. Development only:
 * import.meta.env.DEV is the literal false in a production build, so this whole branch,
 * the lazy import and the fixture are dropped from the bundle.
 */
const AccountDemo = import.meta.env.DEV ? lazy(() => import("@/components/account/demo/AccountDemo")) : null;

const AccountPage = () => {
  useNoIndex();
  const [searchParams] = useSearchParams();
  if (AccountDemo && searchParams.get("demo") === "1") {
    return (
      <Suspense fallback={<div className="min-h-screen bg-white" />}>
        <AccountDemo />
      </Suspense>
    );
  }
  return <LiveAccountPage />;
};

const LiveAccountPage = () => {
  const { t, lang } = useLanguage();
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [profile, setProfile] = useState<Tables<"profiles"> | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingBusy, setOnboardingBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate("/auth", { replace: true });
  }, [user, loading, navigate]);

  useEffect(() => {
    if (searchParams.get("committed") === "1") {
      toast.success(t.commit.thanks, { description: t.commit.thanksBody });
      searchParams.delete("committed");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, t]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      // Safety net: heal any acts/commitments that came in unlinked
      // (e.g. submitted before sign-up). The DB also has a trigger that
      // auto-links on insert; this covers anything legacy.
      try {
        await supabase.rpc("claim_my_acts");
      } catch {
        /* non-fatal */
      }
      const [{ data }, { data: commitments }] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("commitments").select("id").eq("type", "individual").eq("user_id", user.id).limit(1),
      ]);
      if (cancelled) return;
      setProfile(data);
      if (data && !data.onboarding_seen && !(commitments ?? []).length) setShowOnboarding(true);
      // anything claimed above now shows in the page's own queries
      for (const key of [accountKeys.acts(user.id), accountKeys.commitments(user.id), accountKeys.streak(user.id), accountKeys.badges(user.id)]) {
        client.invalidateQueries({ queryKey: key });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, client]);

  async function finishOnboarding({ pledgeCount, firstName, lastName, country }: OnboardingResult) {
    if (!user) return;
    setOnboardingBusy(true);
    try {
      const { error } = await supabase.functions.invoke("submit-commitment", {
        body: {
          type: "individual",
          first_name: firstName,
          last_name: lastName,
          email: user.email,
          pledge_count: pledgeCount,
          country,
          help_role: "do_acts",
          lang,
        },
      });
      if (error) toast.error(isRateLimitedError(error) ? pickRateLimitCheer(lang) : error.message);
      // PPL Integration — sync to Airtable + GHL (tags get-involved-lead /
      // get-involved-individual). CommitFlow.tsx's individual pledge already
      // does this; this onboarding-carousel pledge is the same kind of
      // commitment and was missing this sync entirely.
      try {
        await submitPPLForm("pledge", {
          fullName: `${firstName} ${lastName}`.trim(),
          email: user.email || "",
          country: country || undefined,
          pledgeCount,
          message: "Role: do_acts",
          mode: "individual",
          helpRole: "do_acts",
          pledgeContext: "onboarding",
        });
      } catch {
        // Non-fatal — commitment already succeeded
      }
    } catch {
      toast.error("Something went wrong saving your pledge. You can set it later below.");
    } finally {
      // Checked: a failed update here meant the carousel dismissed in the UI
      // while onboarding_seen never persisted, so it could reappear on the next
      // visit even though the pledge itself had already saved fine.
      const { error: seenError } = await supabase.from("profiles").update({ onboarding_seen: true }).eq("user_id", user.id);
      if (seenError) console.error("onboarding_seen update failed", seenError);
      setProfile((prev) => (prev ? { ...prev, onboarding_seen: true } : prev));
      setOnboardingBusy(false);
      setShowOnboarding(false);
      client.invalidateQueries({ queryKey: accountKeys.profile(user.id) });
      client.invalidateQueries({ queryKey: accountKeys.commitments(user.id) });
    }
  }

  // Flush any signup consent stashed in sessionStorage during /auth → magic link → /account.
  useEffect(() => {
    if (!user) return;
    const raw = sessionStorage.getItem("ppl_pending_signup_consent");
    if (!raw) return;
    let parsed: {
      email?: string;
      terms_version?: string;
      privacy_version?: string;
      terms_major?: number;
      privacy_major?: number;
      reminders?: boolean;
    } | null = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      /* ignore */
    }
    if (!parsed) {
      sessionStorage.removeItem("ppl_pending_signup_consent");
      return;
    }
    (async () => {
      try {
        await supabase
          .from("profiles")
          .update({
            terms_version_accepted: parsed.terms_version ?? null,
            terms_major_accepted: parsed.terms_major ?? null,
            privacy_version_accepted: parsed.privacy_version ?? null,
            privacy_major_accepted: parsed.privacy_major ?? null,
          })
          .eq("user_id", user.id);
        if (parsed.reminders) {
          // Default daily reminder at 09:00 in their stored timezone.
          await supabase.from("reminders").insert({
            user_id: user.id,
            channel: "email",
            frequency: "daily",
            send_time: "09:00:00",
            enabled: true,
          });
        }
      } catch (e) {
        console.error("flush signup consent failed", e);
      } finally {
        sessionStorage.removeItem("ppl_pending_signup_consent");
      }
    })();
  }, [user]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-[#7a8499]">…</div>
      </div>
    );
  }

  if (showOnboarding) {
    return (
      <WelcomeCarousel
        firstName={profile?.first_name || ""}
        lastName={profile?.last_name || ""}
        country={profile?.country || ""}
        onFinish={finishOnboarding}
        busy={onboardingBusy}
      />
    );
  }

  return (
    <AccountDashboard
      userId={user.id}
      email={user.email || ""}
      onSignOut={async () => {
        await signOut();
        navigate("/");
      }}
    />
  );
};

export default AccountPage;
