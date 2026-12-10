import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { AccountDemoContext } from "../data/demoContext";
import AccountDashboard from "../AccountDashboard";
import { buildAccountFixture } from "./accountFixture";

/**
 * The account page with sample data, for presenting without signing in.
 * /account?demo=1 is an active member; /account?demo=1&state=new is someone who just joined.
 * DEV ONLY: AccountPage imports this lazily behind import.meta.env.DEV, so production builds
 * never include it. No account hook touches Supabase while the fixture is provided, and every
 * save, share-an-act and sign-out button says "nothing was saved" instead.
 */
export default function AccountDemo() {
  const { lang } = useLanguage();
  const [params] = useSearchParams();
  const variant = params.get("state"); // ?demo=1&state=new shows a brand-new member
  const fixture = useMemo(() => buildAccountFixture(lang, variant), [lang, variant]);
  return (
    <AccountDemoContext.Provider value={fixture}>
      <AccountDashboard userId={fixture.profile.userId} email={fixture.profile.email} onSignOut={() => undefined} />
    </AccountDemoContext.Provider>
  );
}
