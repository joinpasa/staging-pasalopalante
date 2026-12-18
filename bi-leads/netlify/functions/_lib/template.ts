// The "Designer image email" template: one image (optionally clickable) with optional text above/below.
import { escapeHtml } from "./emails.ts";

export type ImageTemplate = {
  image_url: string;
  link: string;
  alt: string;
  text_above: string;
  text_below: string;
};

const safeUrl = (u: unknown): string => {
  const s = typeof u === "string" ? u.trim() : "";
  return /^https?:\/\//i.test(s) ? s.slice(0, 2000) : "";
};

export function cleanTemplate(raw: unknown): ImageTemplate {
  const t = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  return {
    image_url: safeUrl(t.image_url),
    link: safeUrl(t.link),
    alt: s(t.alt, 300),
    text_above: s(t.text_above, 2000),
    text_below: s(t.text_below, 2000),
  };
}

const textRow = (text: string) =>
  text
    ? `<tr><td style="padding:16px 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#1e293b;text-align:center;">${escapeHtml(text).replace(/\r?\n/g, "<br>")}</td></tr>`
    : "";

/** Full HTML document. The image is centred, at most 600px wide, and shrinks on small screens. */
export function renderTemplate(raw: unknown): string {
  const t = cleanTemplate(raw);
  const img = t.image_url
    ? `<img src="${escapeHtml(t.image_url)}" alt="${escapeHtml(t.alt)}" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;margin:0 auto;">`
    : "";
  const imageCell = img
    ? `<tr><td align="center" style="font-size:0;line-height:0;">${t.link ? `<a href="${escapeHtml(t.link)}" target="_blank" style="text-decoration:none;">${img}</a>` : img}</td></tr>`
    : "";
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title></title></head>
<body style="margin:0;padding:0;background:#f1f5f9;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;"><tr><td align="center" style="padding:16px 8px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">
${textRow(t.text_above)}${imageCell}${textRow(t.text_below)}
</table></td></tr></table></body></html>`;
}

export type BodyInput = { mode?: unknown; body_html?: unknown; template?: unknown };

/** Works out what to store/send from what the editor posted. */
export function resolveBody(b: BodyInput, clean: (h: string) => string): { mode: "visual" | "html" | "template"; body_html: string; template: ImageTemplate | Record<string, never> } {
  const mode = b.mode === "html" || b.mode === "template" ? b.mode : "visual";
  if (mode === "template") {
    const template = cleanTemplate(b.template);
    return { mode, body_html: renderTemplate(template), template };
  }
  return { mode, body_html: clean(String(b.body_html ?? "")), template: {} };
}
