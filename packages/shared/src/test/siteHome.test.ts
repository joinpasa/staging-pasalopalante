import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectLanguage, setSiteLanguage } from "@shared/contexts/LanguageContext";
import { homeLink, homeTitle, KF_HOME, PASALO_HOME, siteHome } from "@shared/lib/siteHome";

describe("each address has its own language", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.spyOn(window.navigator, "languages", "get").mockReturnValue(["fr-FR"]);
  });
  afterEach(() => {
    setSiteLanguage(null);
    vi.restoreAllMocks();
  });

  it("ends page titles with the name of the address", () => {
    expect(homeTitle("Mapa de bondad en vivo | Kindness Forward", PASALO_HOME)).toBe("Mapa de bondad en vivo | Pásalo Pa'lante");
    expect(homeTitle("Live kindness map | Kindness Forward", KF_HOME)).toBe("Live kindness map | Kindness Forward");
    expect(homeTitle("Kindness is fashionable | Kindness Forward and LA Fashion Closet", PASALO_HOME)).toContain("Kindness Forward and LA");
    expect(homeTitle("Live kindness map | Kindness Forward", null)).toBe("Live kindness map | Kindness Forward");
  });

  it("knows the two addresses, with and without www, and nothing else", () => {
    expect(siteHome("pasalopalante.com")?.lang).toBe("es");
    expect(siteHome("www.pasalopalante.com")?.lang).toBe("es");
    expect(siteHome("passkindnessforward.com")?.lang).toBe("en");
    expect(siteHome("www.passkindnessforward.com")?.lang).toBe("en");
    for (const host of ["app.pasalopalante.com", "localhost", "preview.pages.dev", "notpasalopalante.com", ""]) expect(siteHome(host), host).toBeNull();
  });

  it("opens in the site's language, before the browser's", () => {
    expect(detectLanguage()).toBe("fr");
    setSiteLanguage("es");
    expect(detectLanguage()).toBe("es");
  });

  it("lets a choice in the menu, and a language in the link, win", () => {
    setSiteLanguage("es");
    window.localStorage.setItem("ppl-lang", "en");
    expect(detectLanguage()).toBe("en");
    window.history.replaceState(null, "", "/?lang=pt");
    expect(detectLanguage()).toBe("pt");
    expect(window.localStorage.getItem("ppl-lang")).toBe("pt");
  });

  it("builds links that open in the reader's language", () => {
    expect(homeLink("/commit", "es")).toBe("https://pasalopalante.com/commit");
    expect(homeLink("/commit", "en")).toBe("https://passkindnessforward.com/commit");
    expect(homeLink("/commit", "fr")).toBe("https://passkindnessforward.com/commit?lang=fr");
  });
});
