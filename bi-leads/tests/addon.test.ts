import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { buildEmail, cleanHtml, rewriteLinks, withUtm, analyseEmail, htmlToText } from "../netlify/functions/_lib/emails.ts";
import { isBotUserAgent } from "../netlify/functions/_lib/bots.ts";
import { renderTemplate, resolveBody } from "../netlify/functions/_lib/template.ts";
import { makeTracker } from "../netlify/functions/_lib/broadcasts.ts";
import { detectImage } from "../netlify/functions/_lib/images.ts";
import { parseServiceAccount, safeCell, signJwt } from "../netlify/functions/_lib/sheets.ts";

const lead = { name: "Sam Smith", unsubscribe_token: "tok123" };
const settings = { footer_text: "Branding Innovations, 1 Example St" };
const base = "https://bi-leads.example.app";

test("sanitiser removes dangerous tags but keeps tables and inline CSS", () => {
  const out = cleanHtml(`<table style="width:600px"><tr><td style="color:red" onclick="x()">Hi</td></tr></table>
    <script>alert(1)</script><iframe src="//x"></iframe><form action="/x"><input name=a></form><object data="x"></object>
    <a href="javascript:alert(1)">bad</a><style>p{color:blue}</style>`);
  assert.match(out, /<table style="width:600px">/);
  assert.match(out, /color:red/);
  assert.match(out, /<style>p\{color:blue\}<\/style>/);
  assert.doesNotMatch(out, /<script|<iframe|<form|<object|<input|onclick|javascript:/i);
});

test("{{first_name}} works inside pasted HTML, and the footer is added when missing", () => {
  const html = `<!doctype html><html><body><table><tr><td>Hello {{first_name}}!</td></tr></table></body></html>`;
  const m = buildEmail({ subject: "Hi {{first_name}}", bodyHtml: html, mode: "html", lead, settings, baseUrl: base });
  assert.match(m.html, /Hello Sam!/);
  assert.equal(m.subject, "Hi Sam");
  assert.match(m.html, /unsubscribe\?token=tok123/);
  assert.match(m.html, /Branding Innovations, 1 Example St/);
  assert.ok(m.html.indexOf("Unsubscribe") < m.html.lastIndexOf("</body>"), "footer sits inside the body");
  assert.match(m.text, /Hello Sam!/);
  assert.match(m.text, /Unsubscribe: https:\/\/bi-leads\.example\.app\/unsubscribe\?token=tok123/);
});

test("links: tracked, UTM only on Branding Innovations sites, unsubscribe/mailto untouched", () => {
  const html = `<p><a href="https://www.brandinginnovations.co.uk/x">a</a> <a href="https://www.amazon.co.uk/dp/B0HV83CB8V">b</a>
    <a href="mailto:a@b.com">m</a> <a href="https://www.brandinginnovations.ae/y?utm_source=keep"><img src="https://img/x.jpg" alt="pic"></a></p>`;
  const t = makeTracker(base, "bid", "lid", false);
  const m = buildEmail({ subject: "Spring Offer!", bodyHtml: html, mode: "html", lead, settings, baseUrl: base, broadcastId: "bid", track: t.track });
  const urls = t.rows.map((r) => r.url);
  assert.equal(urls.length, 3);
  const bi = urls.find((u) => u.includes("brandinginnovations.co.uk"))!;
  assert.match(bi, /utm_source=newsletter/);
  assert.match(bi, /utm_medium=email/);
  assert.match(bi, /utm_campaign=spring-offer/);
  assert.equal(urls.find((u) => u.includes("amazon"))!, "https://www.amazon.co.uk/dp/B0HV83CB8V");
  assert.match(urls.find((u) => u.includes(".ae"))!, /utm_source=keep/); // never overwrite the sender's own UTM
  assert.match(m.html, /mailto:a@b\.com/);
  assert.equal((m.html.match(/\/go\/_/g) || []).length, 3);
  assert.match(m.html, /unsubscribe\?token=tok123&amp?;?b=bid|unsubscribe\?token=tok123&b=bid/);
  assert.ok(!m.html.includes("/go/_") || !/\/unsubscribe[^"]*\/go\//.test(m.html));
  assert.ok(t.rows.every((r) => /^_[A-Za-z0-9_-]{12}$/.test(r.code)));
  assert.equal(new Set(t.rows.map((r) => r.code)).size, t.rows.length);
});

test("each recipient gets different codes for the same link", () => {
  const a = makeTracker(base, "b", "1", false);
  const b = makeTracker(base, "b", "2", false);
  assert.notEqual(a.track("https://x.com/"), b.track("https://x.com/"));
});

test("withUtm / rewriteLinks basics", () => {
  assert.equal(withUtm("https://example.com/", "c"), "https://example.com/");
  assert.match(withUtm("https://brandinginnovations.ae/", "c"), /utm_campaign=c/);
  assert.equal(rewriteLinks('<a href="https://a.com">x</a><a href="#top">y</a>', () => "https://z.com"), '<a href="https://z.com">x</a><a href="#top">y</a>');
});

test("warnings: big HTML, missing alt, no live text", () => {
  const big = "<p>" + "x".repeat(110 * 1024) + "</p>";
  assert.ok(analyseEmail(big, big).warnings.some((w) => /100 KB|Gmail/i.test(w)));
  const imgOnly = `<a href="https://x.com"><img src="https://i/x.jpg"></a>`;
  const w = analyseEmail(imgOnly, imgOnly).warnings.join(" ");
  assert.match(w, /alt text/);
  assert.match(w, /no live text/);
  const ok = `<p>Hello there friend</p><img src="https://i/x.jpg" alt="A bottle">`;
  assert.deepEqual(analyseEmail(ok, ok).warnings, []);
});

test("plain-text version keeps links and image alt", () => {
  const t = htmlToText(`<p>Hi <a href="https://x.com">there</a></p><img src="a.jpg" alt="Bottle">`);
  assert.match(t, /there \(https:\/\/x\.com\)/);
  assert.match(t, /\[Bottle\]/);
});

test("designer template: centred responsive image with link, alt and text", () => {
  const r = resolveBody({ mode: "template", template: { image_url: "https://i/x.jpg", link: "https://www.brandinginnovations.co.uk/", alt: "Offer <b>", text_above: "Hi {{first_name}}", text_below: "" } }, cleanHtml);
  assert.equal(r.mode, "template");
  assert.match(r.body_html, /max-width:600px/);
  assert.match(r.body_html, /<a href="https:\/\/www\.brandinginnovations\.co\.uk\/"/);
  assert.match(r.body_html, /alt="Offer &lt;b&gt;"/);
  const m = buildEmail({ subject: "s", bodyHtml: r.body_html, mode: "template", lead, settings, baseUrl: base });
  assert.match(m.html, /Hi Sam/);
  assert.match(m.html, /unsubscribe\?token=tok123/);
  assert.equal(renderTemplate({}).includes("<img"), false);
});

test("bot detection", () => {
  assert.equal(isBotUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"), false);
  assert.equal(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"), false);
  assert.equal(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
  assert.equal(isBotUserAgent("Mozilla/5.0 Microsoft Office Protocol Discovery"), true);
  assert.equal(isBotUserAgent("python-requests/2.31"), true);
  assert.equal(isBotUserAgent(""), true);
  assert.equal(isBotUserAgent("Mozilla/5.0 Chrome/120 Safari/537.36", "HEAD"), true);
});

test("image type is detected from the file itself", () => {
  assert.equal(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))?.ext, "jpg");
  assert.equal(detectImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]))?.ext, "png");
  assert.equal(detectImage(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>")), null);
});

test("sheet sync: cell sanitiser, key parsing and JWT signing", () => {
  assert.equal(safeCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(safeCell("+1 555"), "'+1 555");
  assert.equal(safeCell("hello"), "hello");
  assert.equal(safeCell(5), 5);

  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const minimal = JSON.stringify({ client_email: "sync@proj.iam.gserviceaccount.com", private_key: pem });
  for (const raw of [minimal, Buffer.from(minimal).toString("base64"), minimal.replace(/\\n/g, "\n")]) {
    assert.equal(parseServiceAccount(raw)?.client_email, "sync@proj.iam.gserviceaccount.com");
  }
  assert.equal(parseServiceAccount("nonsense"), null);
  assert.equal(parseServiceAccount(undefined), null);

  const sa = parseServiceAccount(minimal)!;
  const jwt = signJwt(sa, "https://www.googleapis.com/auth/spreadsheets", 1_700_000_000_000);
  const [h, c, s] = jwt.split(".");
  assert.equal(JSON.parse(Buffer.from(h, "base64url").toString()).alg, "RS256");
  const claim = JSON.parse(Buffer.from(c, "base64url").toString());
  assert.equal(claim.iss, sa.client_email);
  assert.equal(claim.exp - claim.iat, 3600);
  assert.ok(createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(s, "base64url")));
});

import { zonedToUtc, cleanDelivery, validTimezone } from "../netlify/functions/_lib/schedule.ts";

test("scheduling: date + time + timezone become the right UTC moment", () => {
  assert.equal(zonedToUtc("2026-12-20T09:00", "Europe/London").toISOString(), "2026-12-20T09:00:00.000Z"); // winter = UTC
  assert.equal(zonedToUtc("2026-07-01T09:00", "Europe/London").toISOString(), "2026-07-01T08:00:00.000Z"); // summer = UTC+1
  assert.equal(zonedToUtc("2026-12-20T09:00", "Asia/Dubai").toISOString(), "2026-12-20T05:00:00.000Z"); // UTC+4
  assert.equal(zonedToUtc("2026-12-20T09:00", "America/New_York").toISOString(), "2026-12-20T14:00:00.000Z"); // UTC-5
  assert.equal(zonedToUtc("2026-12-20T09:00", "Asia/Kolkata").toISOString(), "2026-12-20T03:30:00.000Z");
  assert.throws(() => zonedToUtc("nonsense", "Europe/London"));
  assert.throws(() => zonedToUtc("2026-12-20T09:00", "Mars/Base"));
  assert.equal(validTimezone("UTC"), true);
});

test("drip settings are validated", () => {
  assert.deepEqual(cleanDelivery({ send_mode: "schedule", drip_enabled: true, drip_batch_size: "100", drip_interval_minutes: 1440, drip_limit: 0 }),
    { send_mode: "schedule", drip_enabled: true, drip_batch_size: 100, drip_interval_minutes: 1440, drip_limit: 0 });
  assert.throws(() => cleanDelivery({ drip_batch_size: 0 }));
  assert.throws(() => cleanDelivery({ drip_interval_minutes: 1 }));
  assert.throws(() => cleanDelivery({ timezone: "Nope/Zone" }));
  assert.throws(() => cleanDelivery({ schedule_local: "tomorrow" }));
  assert.deepEqual(cleanDelivery({}), {});
});
