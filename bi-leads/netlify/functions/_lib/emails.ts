// Builds the final email: personalisation, footer with unsubscribe link, plain-text copy.
import type { Settings } from "./db.ts";

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function firstName(fullName: string): string {
  return (fullName || "").trim().split(/\s+/)[0] || "";
}

/** Replaces {{first_name}} (any spacing/case). Falls back to "there" so it never reads "Hi ,". */
export function personalise(text: string, fullName: string, escape: boolean): string {
  const value = firstName(fullName) || "there";
  return text.replace(/\{\{\s*first_name\s*\}\}/gi, escape ? escapeHtml(value) : value);
}

/** Removes script tags, inline event handlers and javascript: links from editor HTML. */
export function cleanHtml(html: string): string {
  return html
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|iframe|object|embed)[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');
}

export function htmlToText(html: string): string {
  return html
    .replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href, label) => {
      const text = label.replace(/<[^>]+>/g, "").trim();
      return text && text !== href ? `${text} (${href})` : href;
    })
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function appBaseUrl(): string {
  return (process.env.APP_URL || process.env.URL || "").replace(/\/+$/, "");
}

export function unsubscribeUrl(token: string): string {
  return `${appBaseUrl()}/unsubscribe?token=${encodeURIComponent(token)}`;
}

export type BuiltEmail = { subject: string; html: string; text: string; unsubscribeUrl: string };

/** Wraps the body in a simple, readable layout and always appends the footer + unsubscribe link. */
export function buildEmail(args: {
  subject: string;
  bodyHtml: string;
  lead: { name: string; unsubscribe_token: string };
  settings: Pick<Settings, "footer_text">;
}): BuiltEmail {
  const { lead, settings } = args;
  const link = unsubscribeUrl(lead.unsubscribe_token);
  const body = personalise(cleanHtml(args.bodyHtml), lead.name, true);
  const footerText = escapeHtml(settings.footer_text || "");

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f1f5f9;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:28px 28px 8px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#1e293b;">${body}</td></tr>
<tr><td style="padding:20px 28px 28px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#64748b;border-top:1px solid #e2e8f0;">
${footerText}<br>You are receiving this because you asked to hear from us. <a href="${escapeHtml(link)}" style="color:#64748b;">Unsubscribe</a>
</td></tr></table></td></tr></table></body></html>`;

  const text = `${htmlToText(body)}\n\n--\n${settings.footer_text || ""}\nUnsubscribe: ${link}`;
  return { subject: personalise(args.subject, lead.name, false), html, text, unsubscribeUrl: link };
}
