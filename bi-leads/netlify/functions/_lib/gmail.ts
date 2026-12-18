// Sends mail through the Gmail API using an OAuth refresh token (no password, send scope only).

export class GmailAuthError extends Error {}
export class GmailError extends Error {
  constructor(message: string, public status: number, public quota: boolean) {
    super(message);
  }
}

let cached: { token: string; expires: number } | null = null;

export function gmailConfigured(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN);
}

/** Swaps the long-lived refresh token for a short-lived access token (cached ~1 hour). */
async function accessToken(): Promise<string> {
  if (!gmailConfigured()) throw new GmailAuthError("Gmail is not set up yet (missing Google environment variables).");
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: (process.env.GOOGLE_CLIENT_ID || "").trim(),
      client_secret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
      refresh_token: (process.env.GMAIL_REFRESH_TOKEN || "").trim().replace(/^["']|["']$/g, ""),
      grant_type: "refresh_token",
    }),
  });
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new GmailAuthError(`Google refused the login: ${[data.error, data.error_description].filter(Boolean).join(" – ") || res.status}`);
  }
  cached = { token: data.access_token, expires: Date.now() + (data.expires_in || 3600) * 1000 };
  return cached.token;
}

/** For the Settings page: can we get a token? */
export async function gmailStatus(): Promise<{ configured: boolean; connected: boolean; error?: string }> {
  if (!gmailConfigured()) return { configured: false, connected: false };
  try {
    await accessToken();
    return { configured: true, connected: true };
  } catch (e) {
    cached = null;
    return { configured: true, connected: false, error: (e as Error).message };
  }
}

// --- building the raw email (MIME) -------------------------------------------------------

const noBreaks = (s: string) => s.replace(/[\r\n]+/g, " ").trim(); // blocks header injection
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const wrap76 = (s: string) => s.replace(/(.{76})/g, "$1\r\n");
const encodeWord = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

export type OutgoingEmail = {
  fromName: string;
  fromEmail: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
};

export function buildMime(m: OutgoingEmail): string {
  const boundary = "bi_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  const fromName = noBreaks(m.fromName).replace(/"/g, "");
  const headers = [
    `From: "${encodeWord(fromName)}" <${noBreaks(m.fromEmail)}>`,
    `To: ${noBreaks(m.to)}`,
    `Subject: ${encodeWord(noBreaks(m.subject))}`,
    "MIME-Version: 1.0",
  ];
  if (m.unsubscribeUrl) {
    headers.push(`List-Unsubscribe: <${noBreaks(m.unsubscribeUrl)}>`);
    headers.push("List-Unsubscribe-Post: List-Unsubscribe=One-Click");
  }
  headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);

  const part = (type: string, body: string) =>
    `--${boundary}\r\nContent-Type: ${type}; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrap76(b64(body))}\r\n`;
  return headers.join("\r\n") + "\r\n\r\n" + part("text/plain", m.text) + part("text/html", m.html) + `--${boundary}--`;
}

/** Sends ONE email to ONE recipient. Throws GmailAuthError / GmailError on problems. */
export async function sendEmail(m: OutgoingEmail): Promise<void> {
  const token = await accessToken();
  const raw = Buffer.from(buildMime(m), "utf8").toString("base64url");
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw }),
  });
  if (res.ok) return;
  const data: any = await res.json().catch(() => ({}));
  const message: string = data?.error?.message || `Gmail error ${res.status}`;
  if (res.status === 401) {
    cached = null;
    throw new GmailAuthError(message);
  }
  const reasons = JSON.stringify(data?.error?.errors ?? "");
  const quota = res.status === 429 || /rateLimitExceeded|dailyLimitExceeded|userRateLimitExceeded|quota/i.test(reasons + message);
  throw new GmailError(message, res.status, quota);
}
