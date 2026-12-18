// Every call to the backend goes through here. The browser never talks to Supabase directly.
const CODE_KEY = "bi_leads_access_code";

export const getCode = () => localStorage.getItem(CODE_KEY) || "";
export const setCode = (c: string) => localStorage.setItem(CODE_KEY, c);
export const clearCode = () => localStorage.removeItem(CODE_KEY);

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch("/api" + path, {
    method: opts.method || "GET",
    headers: { "content-type": "application/json", "x-access-code": getCode() },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) window.dispatchEvent(new Event("bi-auth-needed"));
  if (!res.ok) throw new ApiError(data.error || `Something went wrong (${res.status})`, res.status);
  return data as T;
}

/** Downloads a file from the API (the access code header means we can't use a plain link). */
export async function downloadFile(path: string, fallbackName: string) {
  const res = await fetch("/api" + path, { headers: { "x-access-code": getCode() } });
  if (!res.ok) throw new ApiError("Download failed", res.status);
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") || "")?.[1] || fallbackName;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

/** Uploads an image file (raw bytes, not a form) and returns the stored image. */
export async function uploadImage(file: File): Promise<import("../types").ImageRow & { warning?: string }> {
  const res = await fetch("/api/images", {
    method: "POST",
    headers: { "content-type": file.type || "application/octet-stream", "x-access-code": getCode(), "x-filename": encodeURIComponent(file.name) },
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) window.dispatchEvent(new Event("bi-auth-needed"));
  if (!res.ok) throw new ApiError(data.error || `Upload failed (${res.status})`, res.status);
  return data;
}
