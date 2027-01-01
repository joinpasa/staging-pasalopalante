import { useEffect } from "react";
import { setNoIndex } from "@/hooks/useNoIndex";
import { KF_HOME, PASALO_HOME, homeTitle, siteHome } from "@shared/lib/siteHome";

interface SEOProps {
  title: string;
  description: string;
  path: string;
  image?: string;
  /**
   * Canonical origin override — e.g. a page that should always declare
   * itself canonical to https://passkindnessforward.com regardless of
   * which domain actually served the bytes (both domains serve the same
   * static build; see canonicalDomain.ts). Defaults to the address the
   * visitor is on: each one is the home of its own language (siteHome.ts).
   */
  siteUrl?: string;
  /** One or more JSON-LD objects (e.g. FAQPage, Organization) to embed. */
  schema?: object | object[];
  /** Keep this page out of search results (sign-in, account, personal links). */
  noindex?: boolean;
}

const SITE_URL = "https://pasalopalante.com";
const DEFAULT_IMAGE = `${SITE_URL}/social-share-kf.webp?v=2`;
const JSON_LD_ID = "seo-json-ld";

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/** Tells search engines that the two addresses are the same page in two languages. */
function setLanguageLinks(path: string | null) {
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
  if (path === null) return;
  for (const [hreflang, origin] of [["es", PASALO_HOME.origin], ["en", KF_HOME.origin], ["x-default", KF_HOME.origin]]) {
    const el = document.createElement("link");
    el.rel = "alternate";
    el.hreflang = hreflang;
    el.href = `${origin}${path}`;
    document.head.appendChild(el);
  }
}

export default function SEO({ title: pageTitle, description, path, image, siteUrl, schema, noindex = false }: SEOProps) {
  const origin = siteUrl ?? siteHome()?.origin ?? SITE_URL;
  const title = siteUrl ? pageTitle : homeTitle(pageTitle);
  const languagePath = siteUrl || noindex ? null : path;
  const url = `${origin}${path}`;
  const img = image ?? DEFAULT_IMAGE;

  useEffect(() => {
    document.title = title;
    setMeta("name", "description", description);
    setLink("canonical", url);
    setLanguageLinks(languagePath);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", img);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", img);
    setNoIndex(noindex);

    let script = document.head.querySelector<HTMLScriptElement>(`script[data-id="${JSON_LD_ID}"]`);
    if (schema) {
      if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        script.dataset.id = JSON_LD_ID;
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(schema);
    } else if (script) {
      script.remove();
    }
  }, [title, description, url, img, schema, noindex, languagePath]);

  return null;
}
