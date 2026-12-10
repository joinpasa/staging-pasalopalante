import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@shared/contexts/AuthContext";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { getAuthErrorMessage } from "@shared/lib/authErrors";
import { supabase } from "@shared/integrations/supabase/client";
import { supabasePublic } from "@shared/integrations/supabase/publicClient";
import { syncGhlTag } from "@shared/lib/ghlSync";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { Label } from "@shared/components/ui/label";
import { toast } from "sonner";
import { CheckCircle2, KeyRound } from "lucide-react";
import GoogleIcon from "@shared/components/icons/GoogleIcon";
import Footer from "@/components/Footer";
import AuthShell from "@/components/account/AuthShell";
import { useNoIndex } from "@/hooks/useNoIndex";

function safeNext(raw: string | null): string {
  if (!raw) return "/account";
  // Only allow same-origin relative paths.
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/account";
  return raw;
}

type AuthTab = "signin" | "signup";

const AuthPage = () => {
  useNoIndex();
  const { t } = useLanguage();
  const { signIn, signInWithMagicLink, signInWithGoogle, resetPassword, user, loading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [tab, setTab] = useState<AuthTab>(params.get("tab") === "signup" ? "signup" : "signin");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [magicSentTo, setMagicSentTo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [needsReset, setNeedsReset] = useState<{ email: string; sent: boolean; reason: "migrated" | "forgot" } | null>(null);
  const [firstName, setFirstName] = useState("");
  const signinEmailRef = useRef<HTMLInputElement>(null);
  // Client-side cooldown so a real, single impatient user going back and
  // resubmitting can't rapid-fire this and trip Supabase's own OTP rate
  // limit on themselves — separate from that server-side limit, which
  // governs actual abuse/scale and isn't something this can substitute for.
  const lastMagicLinkSentAt = useRef(0);
  const MAGIC_LINK_COOLDOWN_MS = 30_000;

  function selectTab(newTab: AuthTab) {
    setTab(newTab);
    setShowPassword(false); // password sign-in is a Sign in-tab-only affordance
  }

  useEffect(() => {
    if (!loading && user) navigate(next, { replace: true });
  }, [user, loading, navigate, next]);

  const handleMagicLink = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email"));
    const elapsed = Date.now() - lastMagicLinkSentAt.current;
    if (elapsed < MAGIC_LINK_COOLDOWN_MS) {
      toast.error(t.auth.magicLinkCooldown.replace("{n}", String(Math.ceil((MAGIC_LINK_COOLDOWN_MS - elapsed) / 1000))));
      return;
    }
    setBusy(true);
    const { error } = await signInWithMagicLink(email, tab === "signup" ? firstName.trim() : undefined);
    setBusy(false);
    if (error) {
      toast.error(getAuthErrorMessage(error));
    } else {
      lastMagicLinkSentAt.current = Date.now();
      // Tag the contact immediately on request, not just after the link is
      // clicked, so signups who never verify still show up in GHL.
      if (tab === "signup") syncGhlTag(email, "website-signup", { firstName });
      setMagicSentTo(email);
    }
  };

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email"));
    setBusy(true);
    const { error } = await signIn(email, String(fd.get("password")));
    if (error && "code" in error && error.code === "invalid_credentials") {
      // Wrong password could just mean "wrong password" - but it's also
      // exactly what every migrated/never-set-a-password account sees on
      // any password attempt, since none of them have a real one. Check
      // has_password (public profiles read) to tell the two apart instead
      // of showing a generic error to someone who was never going to get in
      // this way no matter what they typed.
      const { data: profile } = await supabasePublic.from("profiles").select("has_password").ilike("email", email).maybeSingle();
      if (profile && profile.has_password === false) {
        setBusy(false);
        setNeedsReset({ email, sent: false, reason: "migrated" });
        return;
      }
    }
    setBusy(false);
    if (error) toast.error(getAuthErrorMessage(error));
    else navigate(next);
  };

  const handleGoogleSignIn = async () => {
    setGoogleBusy(true);
    const { error } = await signInWithGoogle(next);
    if (error) {
      // Only reached if the redirect itself failed to start (e.g. the
      // provider isn't enabled on the Supabase project) — a successful call
      // navigates the whole page away to Google before this line runs.
      setGoogleBusy(false);
      toast.error(getAuthErrorMessage(error));
    }
  };

  function handleForgotPassword() {
    const email = signinEmailRef.current?.value.trim();
    if (!email) {
      toast.error(t.auth.forgotPasswordNeedsEmail);
      return;
    }
    setNeedsReset({ email, sent: false, reason: "forgot" });
  }

  const handleSendReset = async () => {
    if (!needsReset) return;
    setBusy(true);
    const { error } = await resetPassword(needsReset.email);
    setBusy(false);
    if (error) toast.error(getAuthErrorMessage(error));
    else setNeedsReset({ ...needsReset, sent: true });
  };

  // Presentation only (Dec 2026 redesign): every handler, field name, id and redirect above is unchanged.
  // House style: no exclamation marks, so shown text drops any "!" or "¡" from the shared translations.
  const calm = (text: string) => text.replace(/\s*!/g, "").replace(/¡/g, "");
  const tabClass = (active: boolean) =>
    `h-12 rounded-[3px] text-[15px] font-extrabold transition-colors ${
      active ? "bg-[#00a3e0] text-[#0e234b]" : "bg-white text-[#0e234b] shadow-[inset_0_0_0_2px_#0e234b] hover:bg-[#fdb813]"
    }`;
  const labelClass = "text-[14px] font-bold text-[#0e234b]";
  const inputClass =
    "mt-1.5 h-12 rounded-[3px] border-2 border-[#dcecf5] bg-white px-3.5 text-[16px] text-[#0e234b] focus-visible:border-[#00a3e0] focus-visible:ring-0 focus-visible:ring-offset-0";
  const primaryClass = "h-12 w-full rounded-[3px] bg-[#d81b60] text-[16px] font-extrabold text-white hover:bg-[#d81b60] hover:brightness-110";
  const outlineClass =
    "h-12 w-full rounded-[3px] border-2 border-[#0e234b] bg-white text-[15px] font-bold text-[#0e234b] hover:bg-[#fdb813] hover:text-[#0e234b]";

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <AuthShell>
        {!magicSentTo && !needsReset && (
          <div className="mb-7 grid grid-cols-2 gap-2" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "signin"} onClick={() => selectTab("signin")} className={tabClass(tab === "signin")}>
              {calm(t.auth.signInTab)}
            </button>
            <button type="button" role="tab" aria-selected={tab === "signup"} onClick={() => selectTab("signup")} className={tabClass(tab === "signup")}>
              {calm(t.auth.signUpTab)}
            </button>
          </div>
        )}

        <h1 className="m-0 mb-2 text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#0e234b] md:text-[42px]">
          {calm(tab === "signup" ? t.auth.createAccountHeading : t.auth.title)}
        </h1>
        <p className="mb-7 text-[15.5px] font-medium leading-relaxed text-[#33415e]">
          {calm(tab === "signup" ? t.auth.createAccountSubtitle : t.auth.subtitle)}
        </p>

        {magicSentTo ? (
          <div className="space-y-4 border-2 border-[#00a3e0] p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-[3px] bg-[#00a3e0] text-[#0e234b]" aria-hidden="true">
              <CheckCircle2 size={26} />
            </span>
            <h2 className="m-0 text-[24px] font-extrabold leading-tight text-[#0e234b]">{calm(t.auth.magicSent)}</h2>
            <p className="m-0 text-[15px] font-medium text-[#33415e]">{calm(t.auth.magicSentBody.replace("{email}", magicSentTo))}</p>
          </div>
        ) : needsReset ? (
          <div className="space-y-4 border-2 border-[#fdb813] p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-[3px] bg-[#fdb813] text-[#0e234b]" aria-hidden="true">
              <KeyRound size={26} />
            </span>
            <h2 className="m-0 text-[24px] font-extrabold leading-tight text-[#0e234b]">{calm(t.auth.welcomeBackHeading)}</h2>
            {needsReset.sent ? (
              <p className="m-0 text-[15px] font-medium text-[#33415e]">{calm(t.auth.resetLinkSent.replace("{email}", needsReset.email))}</p>
            ) : (
              <>
                <p className="m-0 text-[15px] font-medium text-[#33415e]">
                  {calm(needsReset.reason === "migrated" ? t.auth.welcomeBackBody : t.auth.forgotPasswordBody)}
                </p>
                <Button type="button" className={primaryClass} disabled={busy} onClick={handleSendReset}>
                  {busy ? "…" : t.auth.sendResetLink}
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={() => setNeedsReset(null)}
              className="text-[14px] font-bold text-[#0e234b] underline decoration-2 underline-offset-4 hover:text-[#d81b60]"
            >
              {calm(t.auth.tryDifferentEmail)}
            </button>
          </div>
        ) : (
          <>
            <Button type="button" variant="outline" className={`${outlineClass} gap-2.5`} disabled={googleBusy} onClick={handleGoogleSignIn}>
              <GoogleIcon size={18} />
              {googleBusy ? "…" : t.auth.continueWithGoogle}
            </Button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-[2px] flex-1 bg-[#dcecf5]" />
              <span className="text-[13px] font-bold text-[#33415e]">{calm(t.auth.orContinueWithEmail)}</span>
              <div className="h-[2px] flex-1 bg-[#dcecf5]" />
            </div>

            <form onSubmit={handleMagicLink} className="space-y-4">
              {tab === "signup" && (
                <div>
                  <Label htmlFor="signup-first-name" className={labelClass}>
                    {t.commit.firstNameLabel}
                  </Label>
                  <Input
                    id="signup-first-name"
                    required
                    maxLength={60}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    autoComplete="given-name"
                    className={inputClass}
                  />
                </div>
              )}
              <div>
                <Label htmlFor="magic-email" className={labelClass}>
                  {calm(t.auth.email)}
                </Label>
                <Input id="magic-email" name="email" type="email" required autoComplete="email" className={inputClass} />
              </div>
              <Button type="submit" className={primaryClass} disabled={busy}>
                {busy ? "…" : tab === "signup" ? t.auth.magicSendSignup : t.auth.magicSend}
              </Button>
              <p className="text-[13px] font-medium text-[#33415e]">{calm(t.auth.magicHint)}</p>
            </form>

            {tab === "signin" && (
              <div className="mt-7 border-t-2 border-[#dcecf5] pt-6">
                {!showPassword ? (
                  <button
                    type="button"
                    onClick={() => setShowPassword(true)}
                    className="text-[14.5px] font-bold text-[#0e234b] underline decoration-2 underline-offset-4 hover:text-[#d81b60]"
                  >
                    {calm(t.auth.orPassword)}
                  </button>
                ) : (
                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div>
                      <Label htmlFor="signin-email" className={labelClass}>
                        {calm(t.auth.email)}
                      </Label>
                      <Input ref={signinEmailRef} id="signin-email" name="email" type="email" required autoComplete="email" className={inputClass} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="signin-password" className={labelClass}>
                          {calm(t.auth.password)}
                        </Label>
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          className="text-[13px] font-bold text-[#0e234b] underline decoration-2 underline-offset-4 hover:text-[#d81b60]"
                        >
                          {calm(t.auth.forgotPassword)}
                        </button>
                      </div>
                      <Input
                        id="signin-password"
                        name="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        className={inputClass}
                      />
                    </div>
                    <Button type="submit" variant="outline" className={outlineClass} disabled={busy}>
                      {busy ? "…" : t.auth.signIn}
                    </Button>
                  </form>
                )}
              </div>
            )}
          </>
        )}

        <p className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 bg-[#fdb813] px-4 py-3.5 text-[14.5px] font-bold text-[#0e234b]">
          {calm(t.auth.newHerePrompt)}{" "}
          <Link to="/commit" className="font-extrabold underline decoration-2 underline-offset-4 hover:text-[#d81b60]">
            {calm(t.auth.newHereCta)}
          </Link>
        </p>

        <Link to="/" className="mt-6 inline-block text-[14px] font-bold text-[#33415e] hover:text-[#0e234b]">
          ← {calm(t.auth.backHome)}
        </Link>
      </AuthShell>
      <Footer />
    </div>
  );
};

export default AuthPage;
