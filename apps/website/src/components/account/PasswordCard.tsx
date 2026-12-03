import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@shared/integrations/supabase/client";
import { useAuth } from "@shared/contexts/AuthContext";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { PASSWORD_HINT, validatePassword } from "@shared/lib/passwordStrength";
import { syncGhlTag } from "@shared/lib/ghlSync";
import { accountKeys } from "@/hooks/useAccountData";
import { useAccountCopy } from "./copy";
import { Card, useDemoGuard } from "./ui";

/**
 * Set or change the password, in the account page's look. Same steps as SetPasswordCard
 * (which the settings page still uses): update the auth user, then mark has_password and
 * tag the contact the first time.
 */
export default function PasswordCard({ hasPassword, userId, defaultOpen = false }: { hasPassword: boolean; userId: string; defaultOpen?: boolean }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { c } = useAccountCopy();
  const client = useQueryClient();
  const guard = useDemoGuard();
  const [open, setOpen] = useState(defaultOpen);
  const [pw, setPw] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [has, setHas] = useState(hasPassword);

  const reset = () => {
    setPw("");
    setPwConfirm("");
    setOpen(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guard()) return reset();
    const problem = validatePassword(pw);
    if (problem) return void toast.error(problem);
    if (pw !== pwConfirm) return void toast.error(c.passwordMismatch);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (!error && user) await supabase.from("profiles").update({ has_password: true }).eq("user_id", user.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(has ? c.passwordUpdated : c.passwordSaved);
    if (!has) syncGhlTag(user?.email, "password-set");
    setHas(true);
    reset();
    client.invalidateQueries({ queryKey: accountKeys.profile(userId) });
  };

  return (
    <Card id="acc-password" accent="sky">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-[#00a3e0] text-[#0e234b]" aria-hidden="true">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="acc-h-card">{has ? c.passwordChangeTitle : c.passwordSetTitle}</h2>
            <p className="m-0 mt-0.5 text-[14px] font-medium text-[#4a5875]">{has ? c.passwordChangeBody : c.passwordSetBody}</p>
          </div>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="acc-btn acc-btn-line acc-btn-sm">
            {has ? c.passwordChangeTitle : c.passwordSetTitle}
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mt-5 flex max-w-sm flex-col gap-3">
          <div>
            <label className="acc-label" htmlFor="acc-new-pw">
              {c.passwordNew}
            </label>
            <div className="relative">
              <input
                id="acc-new-pw"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                minLength={8}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                required
                className="acc-field pe-11"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? c.passwordHide : c.passwordShow}
                className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#4a5875] hover:text-[#0e234b]"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="acc-label" htmlFor="acc-new-pw-confirm">
              {c.passwordConfirm}
            </label>
            <input
              id="acc-new-pw-confirm"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              minLength={8}
              value={pwConfirm}
              onChange={(e) => setPwConfirm(e.target.value)}
              required
              className="acc-field"
            />
          </div>
          <p className="m-0 text-[12.5px] font-medium text-[#7a8499]">{PASSWORD_HINT}</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="acc-btn acc-btn-orange">
              {busy ? "…" : has ? c.passwordUpdate : c.passwordSave}
            </button>
            <button type="button" onClick={reset} className="acc-btn acc-btn-line">
              {t.account.cancel}
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}
