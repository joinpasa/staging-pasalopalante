// Tiny router shared by api.ts and the route modules (routes-*.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import { db } from "./db.ts";
import { requireAccess } from "./auth.ts";
import { HttpError, json, readBody } from "./http.ts";

export type Body = Record<string, any>;
export type Ctx = { req: Request; url: URL; p: Record<string, string>; d: SupabaseClient; body: () => Promise<Body> };
export type Handler = (c: Ctx) => Promise<Response>;
type Route = { method: string; re: RegExp; keys: string[]; handler: Handler; open: boolean };

const routes: Route[] = [];

/** Register a route. ":name" in the path becomes a parameter. `open` = no access code needed. */
export function route(method: string, path: string, handler: Handler, open = false) {
  const keys: string[] = [];
  const re = new RegExp("^" + path.replace(/:(\w+)/g, (_m, k) => (keys.push(k), "([^/]+)")) + "/?$");
  routes.push({ method, re, keys, handler, open });
}

export async function dispatch(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  try {
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = r.re.exec(path);
      if (!m) continue;
      const d = db();
      if (!r.open) await requireAccess(req, d);
      const p: Record<string, string> = {};
      r.keys.forEach((k, i) => (p[k] = decodeURIComponent(m[i + 1])));
      let cached: Body | undefined;
      return await r.handler({ req, url, p, d, body: async () => (cached ??= (await readBody(req)) as Body) });
    }
    return json({ error: "Not found." }, 404);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error("api error", e);
    return json({ error: (e as Error).message || "Something went wrong." }, 500);
  }
}
