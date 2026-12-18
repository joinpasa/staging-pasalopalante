// Builds the final email for ONE recipient, the same way for Visual, HTML and Designer emails:
//   sanitise -> {{first_name}} -> UTM tags + click-tracking links -> footer + unsubscribe -> plain text.
// The editor preview and "Send test to me" use this exact function, so they match what is sent.
import type { Settings } from "./db.ts";

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function firstName(fullName: string): string {
  return (fullName || "").trim().split(/\s+/)[0] || "";
}

/** Replaces {{first_name}} (any spacing/case) anywhere, including inside HTML. Falls back to "there". */
export function personalise(text: string, fullName: string, escape: boolean): string {
  const value = firstName(fullName) || "there";
  return text.replace(/\{\{\s*first_name\s*\}\}/gi, escape ? escapeHtml(value) : value);
}

// ---------------------------------------------------------------------------------------------
// Sanitising
// ---------------------------------------------------------------------------------------------

const DROP_WITH_CONTENT = ["script", "iframe", "form", "object", "embed", "applet", "noscript"];

/**
 * Removes <script>, <iframe>, <form>, <object> (and friends), inline event handlers and
 * javascript: links. KEEPS inline CSS, <style> blocks and tables, which real HTML emails need.
 */
export function cleanHtml(html: string): string {
  let out = html;
  for (const tag of DROP_WITH_CONTENT) {
    out = out.replace(new RegExp(`<\\s*${tag}\\b[^>]*>[\\s\\S]*?<\\s*/\\s*${tag}\\s*>`, "gi"), "");
    out = out.replace(new RegExp(`<\\s*/?\\s*${tag}\\b[^>]*>`, "gi"), ""); // stray open/close tags
  }
  out = out
    .replace(/<\s*\/?\s*(input|button|textarea|select|base|link)\b[^>]*>/gi, "")
    .replace(/<\s*meta\b[^>]*http-equiv\s*=\s*["']?\s*refresh[^>]*>/gi, "")
    // onclick=, onerror=, ... only inside tags, so normal words in text are untouched
    .replace(/<[^>]+>/g, (tag) => tag.replace(/[\s/]on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ""))
    .replace(/(href|src|background)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/html)[^"']*\2/gi, '$1="#"')
    // dangerous CSS
    .replace(/@import[^;<]*;?/gi, "")
    .replace(/expression\s*\(/gi, "(")
    .replace(/-moz-binding\s*:[^;"']*/gi, "")
    .replace(/url\(\s*["']?\s*javascript:[^)]*\)/gi, "none");
  return out;
}

// ---------------------------------------------------------------------------------------------
// Plain text
// ---------------------------------------------------------------------------------------------

const decodeEntities = (s: string) =>
  s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)));

/** A readable plain-text copy of the email (images become [alt text], links become "text (url)"). */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<head[\s\S]*?<\/head>/gi, "")
      .replace(/<(style|title)[\s\S]*?<\/\1>/gi, "")
      .replace(/<img\b[^>]*?\balt\s*=\s*(["'])(.*?)\1[^>]*>/gis, (_m, _q, alt) => (alt.trim() ? `[${alt.trim()}]` : ""))
      .replace(/<img\b[^>]*>/gi, "")
      .replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, label) => {
        const text = label.replace(/<[^>]+>/g, "").trim();
        return text && text !== href ? `${text} (${href})` : href;
      })
      .replace(/<\s*br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li|tr|table)>/gi, "\n")
      .replace(/<\/t[dh]>/gi, " ")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ---------------------------------------------------------------------------------------------
// Links: UTM tags + click tracking
// ---------------------------------------------------------------------------------------------

const BI_HOST = /(^|\.)brandinginnovations\.(co\.uk|ae)$/i;

/** Adds utm_source/medium/campaign to links to OUR websites only (never to Amazon etc.). */
export function withUtm(url: string, campaign: string): string {
  try {
    const u = new URL(url);
    if (!BI_HOST.test(u.hostname)) return url;
    if (!u.searchParams.has("utm_source")) u.searchParams.set("utm_source", "newsletter");
    if (!u.searchParams.has("utm_medium")) u.searchParams.set("utm_medium", "email");
    if (campaign && !u.searchParams.has("utm_campaign")) u.searchParams.set("utm_campaign", campaign);
    return u.toString();
  } catch {
    return url;
  }
}

/** "Winter Newsletter 2026!" -> "winter-newsletter-2026" */
export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

/** Calls fn for every http(s) <a href>, including image links. Return a new URL, or null to leave it alone. */
export function rewriteLinks(html: string, fn: (url: string) => string | null): string {
  return html.replace(/(<a\b[^>]*?\shref\s*=\s*)(["'])(.*?)\2/gis, (m, pre: string, q: string, href: string) => {
    const url = decodeEntities(href.trim());
    if (!/^https?:\/\//i.test(url)) return m; // mailto:, tel:, #anchors stay as they are
    const out = fn(url);
    return out ? `${pre}${q}${out.replace(/&/g, "&amp;").replace(new RegExp(q, "g"), "%22")}${q}` : m;
  });
}

export function appBaseUrl(): string {
  return (process.env.APP_URL || process.env.URL || "").replace(/\/+$/, "");
}

export function unsubscribeUrl(token: string, broadcastId?: string, base = appBaseUrl()): string {
  return `${base}/unsubscribe?token=${encodeURIComponent(token)}${broadcastId ? `&b=${encodeURIComponent(broadcastId)}` : ""}`;
}

/** Our own unsubscribe / redirect links must never be rewritten. */
function isOwnLink(url: string, base: string): boolean {
  if (!base) return false;
  try {
    const u = new URL(url);
    return u.host === new URL(base).host && (u.pathname.startsWith("/unsubscribe") || u.pathname.startsWith("/go/"));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// Warnings shown on the page
// ---------------------------------------------------------------------------------------------

export function analyseEmail(bodyHtml: string, finalHtml: string): { size_kb: number; warnings: string[] } {
  const warnings: string[] = [];
  const bytes = Buffer.byteLength(finalHtml, "utf8");
  const size_kb = Math.round((bytes / 1024) * 10) / 10;
  if (bytes > 100 * 1024) {
    warnings.push(`The HTML is ${size_kb} KB. Gmail cuts off emails over about 102 KB and hides the rest behind "View entire message". Trim it (host images instead of embedding them, remove unused CSS).`);
  }
  const imgs = bodyHtml.match(/<img\b[^>]*>/gi) ?? [];
  const hasAlt = (t: string) => /\balt\s*=\s*"[^"]*\S[^"]*"/i.test(t) || /\balt\s*=\s*'[^']*\S[^']*'/i.test(t);
  const noAlt = imgs.filter((t) => !hasAlt(t)).length;
  if (noAlt) warnings.push(`${noAlt} image${noAlt === 1 ? " has" : "s have"} no alt text. Many people see emails with images switched off, so add a short description.`);
  const text = decodeEntities(
    bodyHtml.replace(/<head[\s\S]*?<\/head>/gi, "").replace(/<(style|script)[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ").trim();
  if (text.length < 5) {
    warnings.push("There is no live text in this email, only images (or nothing). Image-only emails look blank with images off and are more likely to go to spam. Add a line of text.");
  }
  return { size_kb, warnings };
}

// ---------------------------------------------------------------------------------------------
// The email itself
// ---------------------------------------------------------------------------------------------

export type BuiltEmail = {
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
  size_kb: number;
  warnings: string[];
};

const VIEWPORT = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';

/** Adds the footer to a full HTML document, or wraps a fragment in a minimal one. */
function injectFooter(doc: string, footer: string): string {
  if (/<\/body\s*>/i.test(doc)) {
    const i = doc.search(/<\/body\s*>(?![\s\S]*<\/body\s*>)/i);
    return doc.slice(0, i) + footer + doc.slice(i);
  }
  if (/<html[\s>]/i.test(doc)) return doc + footer;
  return `<!doctype html><html><head>${VIEWPORT}</head><body>${doc}${footer}</body></html>`;
}

/**
 * Builds the final email for one recipient.
 * - mode "visual": body is wrapped in a simple centred 600px layout.
 * - mode "html" / "template": the HTML is used as the full email; only the footer is added.
 * - track(): optional. Receives each destination URL (UTM already added) and returns the /go/... link.
 */
export function buildEmail(args: {
  subject: string;
  bodyHtml: string;
  mode?: string;
  lead: { name: string; unsubscribe_token: string };
  settings: Pick<Settings, "footer_text">;
  broadcastId?: string;
  utmCampaign?: string;
  baseUrl?: string;
  track?: (destinationUrl: string) => string;
}): BuiltEmail {
  const { lead, settings } = args;
  const base = (args.baseUrl ?? appBaseUrl()).replace(/\/+$/, "");
  const unsub = unsubscribeUrl(lead.unsubscribe_token, args.broadcastId, base);
  const campaign = args.utmCampaign || slugify(args.subject);

  const clean = cleanHtml(args.bodyHtml);

  // 1) {{first_name}} everywhere (HTML-escaped), 2) UTM + tracking on every link
  let body = personalise(clean, lead.name, true);
  body = rewriteLinks(body, (url) => {
    if (isOwnLink(url, base)) return null;
    const dest = withUtm(url, campaign);
    return args.track ? args.track(dest) : dest;
  });

  // 3) footer + unsubscribe link, always
  const footerText = escapeHtml(settings.footer_text || "");
  const note = `You are receiving this because you asked to hear from us. <a href="${escapeHtml(unsub)}" style="color:#64748b;">Unsubscribe</a>`;

  let html: string;
  if ((args.mode ?? "visual") === "visual") {
    html = `<!doctype html>
<html><head>${VIEWPORT}</head><body style="margin:0;padding:0;background:#f1f5f9;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:28px 28px 8px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#1e293b;">${body}</td></tr>
<tr><td style="padding:20px 28px 28px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#64748b;border-top:1px solid #e2e8f0;">
${footerText}<br>${note}
</td></tr></table></td></tr></table></body></html>`;
  } else {
    const footer = `<div style="max-width:600px;margin:0 auto;padding:20px 16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;">${footerText}<br>${note}</div>`;
    html = injectFooter(body, footer);
  }

  const text = `${htmlToText(body)}\n\n--\n${settings.footer_text || ""}\nUnsubscribe: ${unsub}`;
  return {
    subject: personalise(args.subject, lead.name, false),
    html,
    text,
    unsubscribeUrl: unsub,
    size_kb: Math.round((Buffer.byteLength(html, "utf8") / 1024) * 10) / 10,
    warnings: analyseEmail(clean, html).warnings,
  };
}
