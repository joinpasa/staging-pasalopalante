// Small helpers shared by all functions: JSON responses, errors, reading request bodies.
import { createHash } from "node:crypto";

/** An error we want to show to the caller with a specific HTTP status. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

/**
 * Reads a request body whether it's JSON or a form (urlencoded / multipart).
 * Repeated form keys (e.g. tags[]=a&tags[]=b) become arrays.
 */
export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const type = (req.headers.get("content-type") || "").toLowerCase();
  if (type.includes("application/json")) {
    try {
      const data = await req.json();
      return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    } catch {
      throw new HttpError(400, "That doesn't look like valid JSON.");
    }
  }
  if (type.includes("form")) {
    const form = await req.formData();
    const out: Record<string, unknown> = {};
    form.forEach((value, key) => {
      if (typeof value !== "string") return; // ignore file uploads
      if (key in out) out[key] = ([] as unknown[]).concat(out[key], value);
      else out[key] = value;
    });
    return out;
  }
  // Unknown content type: try JSON, then form-style text.
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    const data = JSON.parse(text);
    return data && typeof data === "object" ? data : {};
  } catch {
    const out: Record<string, unknown> = {};
    new URLSearchParams(text).forEach((v, k) => (out[k] = v));
    return out;
  }
}

/** Turns a Supabase result into its data, or throws a friendly error. */
export function must<T>(res: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    if (res.error.code === "23505") throw new HttpError(409, "That already exists.");
    if (res.error.code === "23503") throw new HttpError(409, "That is still in use by something else.");
    throw new HttpError(500, res.error.message);
  }
  return res.data as T;
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("x-nf-client-connection-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown"
  );
}

/** Hash so we never store raw IP addresses in the rate-limit table. */
export function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

export const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;

export function str(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
