// /go/<code>: log the click and send the visitor on. Kept tiny so the redirect is instant.
//   /go/_AbC123...  a tracked link inside a sent email (one per recipient + link)
//   /go/book        a named short link made on the Links page
import type { Config } from "@netlify/functions";
import { createHash } from "node:crypto";
import { db } from "./_lib/db.ts";
import { isBotUserAgent } from "./_lib/bots.ts";

export const config: Config = { path: "/go/*" };

const NOT_FOUND = () =>
  new Response("This link doesn't exist or has expired.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

export default async (req: Request): Promise<Response> => {
  const code = decodeURIComponent(new URL(req.url).pathname.replace(/^\/go\//, "").replace(/\/+$/, "")).slice(0, 80);
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(code)) return NOT_FOUND();

  const ua = req.headers.get("user-agent") || "";
  const ip = req.headers.get("x-nf-client-connection-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const visitor = createHash("sha256").update(`${ip}|${ua}`).digest("hex").slice(0, 24);

  let dest: string | null = null;
  try {
    const { data, error } = await db().rpc("go_click", { p_code: code, p_ua: ua, p_visitor: visitor, p_ua_bot: isBotUserAgent(ua, req.method) });
    if (error) throw new Error(error.message);
    dest = typeof data === "string" ? data : null;
  } catch (e) {
    console.error("go error", (e as Error).message);
    return new Response("Something went wrong. Please try again in a moment.", { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (!dest || !/^https?:\/\//i.test(dest)) return NOT_FOUND();
  return new Response(null, { status: 302, headers: { location: dest, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
};
