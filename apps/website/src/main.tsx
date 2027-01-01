import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./fonts/fonts.css";
import "@shared/styles/index.css";
import "./styles/brand.css";
import { detectLanguage, setSiteLanguage } from "@shared/contexts/LanguageContext";
import { loadTranslations } from "@shared/i18n/translations";
import { reloadOnceForStaleBuild } from "@shared/components/ErrorBoundary";
import { siteHome } from "@shared/lib/siteHome";
import { rememberArrival } from "./lib/attribution";

// which link or site brought this visit, for the pledge it may lead to
rememberArrival();

// A tab left open across a deploy asks for JS files that no longer exist.
// Vite reports that here: reload once to pick up the new build. The error is
// left to reach whoever asked for the file: for a page that is ErrorBoundary,
// which shows the loader meanwhile and keeps trying for a little while.
window.addEventListener("vite:preloadError", () => {
  reloadOnceForStaleBuild(new Error("Failed to fetch dynamically imported module"));
});

// pasalopalante.com opens in Spanish and passkindnessforward.com in English, unless the visitor chose a language
setSiteLanguage(siteHome()?.lang ?? null);

// Loads the visitor's language chunk before the app ever mounts, so the
// first real paint is already in the right language - no flash of English
// first. #boot-splash (pure CSS, painted before any JS runs) covers this
// wait exactly as it already covers the JS-download/parse gap.
loadTranslations(detectLanguage()).finally(() => {
  createRoot(document.getElementById("root")!).render(<App />);
});
