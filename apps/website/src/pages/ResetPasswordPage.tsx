import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import SEO from "@/components/SEO";
import AuthShell from "@/components/account/AuthShell";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { Label } from "@shared/components/ui/label";
import { Skeleton } from "@shared/components/ui/skeleton";
import { toast } from "sonner";
import { Eye, EyeOff, KeyRound, CheckCircle2 } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { supabase } from "@shared/integrations/supabase/client";
import { PASSWORD_HINT, validatePassword } from "@shared/lib/passwordStrength";

/**
 * Where every "reset your password" email link lands (AuthContext.tsx's
 * resetPassword() points here, from both the website and the app — same
 * origin now, so one page covers both). Supabase's own verify link, which
 * the email actually points to, establishes a recovery session via the URL
 * fragment before this page ever mounts (its JS client parses it
 * automatically), so by the time `loading` clears here, `user` is already
 * set if the link was valid.
 */
export default function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const [pw, setPw] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validatePassword(pw);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    if (pw !== pwConfirm) {
      toast.error("Passwords don't match. Watch out for a password manager auto-filling a different one.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (!error && user) {
      await supabase.from("profiles").update({ has_password: true }).eq("user_id", user.id);
    }
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated.");
    setDone(true);
  };

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title="Reset your password | Kindness Forward"
        description="Set a new password for your Pásalo Pa'lante account."
        path="/reset-password"
        noindex
      />
      <Navbar />
      {/* Presentation only (Dec 2026 redesign): the form, its handler and the links are unchanged. */}
      <main className="flex flex-col pt-[72px]">
        <AuthShell logos={false} topOffset>
          {loading ? (
            <Skeleton className="h-40 w-full rounded-[3px]" />
          ) : done ? (
            <div className="space-y-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-[3px] bg-[#00a3e0] text-[#0e234b]" aria-hidden="true">
                <CheckCircle2 size={26} />
              </span>
              <h1 className="m-0 text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#0e234b] md:text-[42px]">Password updated</h1>
              <p className="m-0 text-[15.5px] font-medium text-[#33415e]">You can now sign in with your email and new password.</p>
              <Link
                to="/account"
                className="inline-flex h-12 items-center justify-center rounded-[3px] bg-[#d81b60] px-6 text-[16px] font-extrabold text-white transition hover:brightness-110"
              >
                Go to your account
              </Link>
            </div>
          ) : !user ? (
            <div className="space-y-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-[3px] bg-[#fdb813] text-[#0e234b]" aria-hidden="true">
                <KeyRound size={26} />
              </span>
              <h1 className="m-0 text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#0e234b] md:text-[42px]">This link has expired</h1>
              <p className="m-0 text-[15.5px] font-medium leading-relaxed text-[#33415e]">
                Password reset links only work once and expire after a while. Request a new one to
                continue.
              </p>
              <Link
                to="/auth"
                className="inline-flex h-12 items-center justify-center rounded-[3px] px-5 text-[15px] font-bold text-[#0e234b] shadow-[inset_0_0_0_2px_#0e234b] hover:bg-[#fdb813]"
              >
                Back to sign in →
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-7 flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[3px] bg-[#fdb813] text-[#0e234b]" aria-hidden="true">
                  <KeyRound size={24} />
                </span>
                <div>
                  <h1 className="m-0 text-[30px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#0e234b] md:text-[38px]">Reset your password</h1>
                  <p className="m-0 mt-1.5 text-[15px] font-medium text-[#33415e]">Choose a new password for your account.</p>
                </div>
              </div>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label htmlFor="new-pw" className="text-[14px] font-bold text-[#0e234b]">
                    New password
                  </Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="new-pw"
                      type={showPw ? "text" : "password"}
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      minLength={8}
                      autoFocus
                      value={pw}
                      onChange={(e) => setPw(e.target.value)}
                      required
                      className="h-12 rounded-[3px] border-2 border-[#dcecf5] bg-white pe-11 text-[16px] text-[#0e234b] focus-visible:border-[#00a3e0] focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                      className="absolute end-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[3px] text-[#0e234b] hover:bg-[#fdb813]"
                    >
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="new-pw-confirm" className="text-[14px] font-bold text-[#0e234b]">
                    Confirm password
                  </Label>
                  <Input
                    id="new-pw-confirm"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    minLength={8}
                    value={pwConfirm}
                    onChange={(e) => setPwConfirm(e.target.value)}
                    required
                    className="mt-1.5 h-12 rounded-[3px] border-2 border-[#dcecf5] bg-white text-[16px] text-[#0e234b] focus-visible:border-[#00a3e0] focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
                <p className="text-[13px] font-medium text-[#33415e]">{PASSWORD_HINT}</p>
                <Button
                  type="submit"
                  disabled={busy}
                  className="h-12 w-full rounded-[3px] bg-[#d81b60] text-[16px] font-extrabold text-white hover:bg-[#d81b60] hover:brightness-110"
                >
                  {busy ? "…" : "Save new password"}
                </Button>
              </form>
            </>
          )}
        </AuthShell>
      </main>
      <Footer />
      <ScrollToTop />
    </div>
  );
}
