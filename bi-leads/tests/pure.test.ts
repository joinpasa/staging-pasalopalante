// Quick checks of the pure (no database) logic: node --test via `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { allowedOrigin, parseCapture } from "../netlify/functions/_lib/capture-parse.ts";
import { buildEmail, cleanHtml, personalise } from "../netlify/functions/_lib/emails.ts";
import { buildMime } from "../netlify/functions/_lib/gmail.ts";

test("plain form fields", () => {
  const c = parseCapture({ name: "Ann Lee", email: " ANN@Example.com ", phone: "+44 1", consent: "on", tags: "A, B", extra: "x", bi_hp: "" });
  assert.equal(c.email, "ann@example.com");
  assert.equal(c.whatsapp, "+44 1");
  assert.equal(c.consent, true);
  assert.deepEqual(c.tags, ["A", "B"]);
  assert.deepEqual(c.details, { extra: "x" });
});

test("elementor-style bracket keys", () => {
  const c = parseCapture({
    "form[id]": "7", "form[name]": "Contact",
    "fields[name][value]": "Bo", "fields[name][title]": "Name",
    "fields[email][value]": "bo@x.com", "fields[message][value]": "hi",
  });
  assert.equal(c.name, "Bo");
  assert.equal(c.email, "bo@x.com");
  assert.equal(c.message, "hi");
  assert.equal(c.details.form_name, "Contact");
});

test("nested GoHighLevel-style json, first/last name, consent false", () => {
  const c = parseCapture({ contact: { first_name: "Cy", last_name: "Doe", email: "c@d.com" }, consent: "false" });
  assert.equal(c.name, "Cy Doe");
  assert.equal(c.consent, false);
});

test("honeypot is read", () => {
  assert.equal(parseCapture({ email: "a@b.co", bi_hp: "spam" }).honeypot, "spam");
});

test("cors allow-list", () => {
  assert.ok(allowedOrigin("https://www.brandinginnovations.co.uk", ""));
  assert.ok(allowedOrigin("https://brandinginnovations.ae", ""));
  assert.equal(allowedOrigin("https://evilbrandinginnovations.ae", ""), null);
  assert.equal(allowedOrigin("https://brandinginnovations.ae.evil.com", ""), null);
});

test("personalisation falls back to 'there' and escapes", () => {
  assert.equal(personalise("Hi {{ first_name }}", "Zoe Q", false), "Hi Zoe");
  assert.equal(personalise("Hi {{first_name}}", "", false), "Hi there");
  assert.equal(personalise("Hi {{first_name}}", "<b>x", true), "Hi &lt;b&gt;x");
});

test("email always has footer + unsubscribe link, scripts removed", () => {
  process.env.APP_URL = "https://leads.example.net";
  const m = buildEmail({
    subject: "Hello {{first_name}}",
    bodyHtml: '<p onclick="x()">Hi</p><script>alert(1)</script>',
    lead: { name: "Mia K", unsubscribe_token: "tok123" },
    settings: { footer_text: "Branding Innovations" },
  });
  assert.equal(m.subject, "Hello Mia");
  assert.match(m.html, /https:\/\/leads\.example\.net\/unsubscribe\?token=tok123/);
  assert.match(m.html, /Branding Innovations/);
  assert.doesNotMatch(m.html, /script|onclick/);
  assert.match(m.text, /Unsubscribe: https:/);
  assert.equal(cleanHtml("<a href='javascript:x'>a</a>").includes("javascript"), false);
});

test("mime: single To, no cc/bcc, header injection blocked, utf-8 subject", () => {
  const raw = buildMime({ fromName: "BI\r\nBcc: x@y.z", fromEmail: "info@a.com", to: "p@q.com", subject: "Café ☕", html: "<p>x</p>", text: "x", unsubscribeUrl: "https://u" });
  assert.match(raw, /\r\nTo: p@q\.com\r\n/);
  assert.doesNotMatch(raw, /^Bcc:/im);
  assert.doesNotMatch(raw, /^Cc:/im);
  assert.match(raw, /Subject: =\?UTF-8\?B\?/);
  assert.match(raw, /List-Unsubscribe: <https:\/\/u>/);
});
