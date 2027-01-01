import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { isSatelliteDomain } from "@shared/lib/canonicalDomain";
import { useLanguage } from "@shared/contexts/LanguageContext";

// Sign-in and account pages are the website's own auth surface (separate
// from the installable app under /app/*, which CanonicalAppDomainGate in
// apps/app covers). On a satellite domain — a co-brand marketing domain
// (currently just passkindnessforward.com) routed at this same combined
// build for its marketing pages — these must not spin up a second,
// origin-scoped identity: redirect to the same path on the canonical
// pasalopalante.com instead, so there is exactly one account system, not
// one per marketing domain. /commit (the pledge/signup funnel) and the
// rest of the marketing site are intentionally left alone — those are
// meant to work on every domain.
const ACCOUNT_ROUTE_PREFIXES = ["/auth", "/account"];

export default function CanonicalDomainGate() {
  const { pathname, search } = useLocation();
  const { lang } = useLanguage();

  useEffect(() => {
    if (!isSatelliteDomain()) return;
    const onAccountRoute = ACCOUNT_ROUTE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
    if (!onAccountRoute) return;
    // the other address opens in Spanish by itself: carry the language the visitor is reading
    const query = new URLSearchParams(search);
    if (!query.has("lang")) query.set("lang", lang);
    window.location.replace(`https://pasalopalante.com${pathname}?${query}`);
  }, [pathname, search, lang]);

  return null;
}
