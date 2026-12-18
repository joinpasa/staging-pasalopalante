// Image uploads to the public Supabase Storage bucket "email-images".
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError, must } from "./http.ts";

export const BUCKET = "email-images";
export const MAX_BYTES = 2 * 1024 * 1024; // 2 MB hard limit
export const WARN_BYTES = 1 * 1024 * 1024; // warn above 1 MB (slow to load, may be clipped)

/** Works out the real image type from the file's first bytes (we don't trust the file name or header). */
export function detectImage(buf: Uint8Array): { mime: string; ext: string } | null {
  const b = buf;
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return { mime: "image/gif", ext: "gif" };
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}

export type StoredImage = { id: string; url: string; filename: string; size_bytes: number; content_type: string; created_at: string };

export async function storeImage(d: SupabaseClient, bytes: Uint8Array, originalName: string): Promise<{ image: StoredImage; warning?: string }> {
  if (!bytes.length) throw new HttpError(400, "No file received.");
  if (bytes.length > MAX_BYTES) throw new HttpError(413, "That image is over 2 MB. Please shrink it first (a 1200px-wide JPG is usually well under 500 KB).");
  const type = detectImage(bytes);
  if (!type) throw new HttpError(415, "Only JPG, PNG, GIF and WebP images are allowed.");

  const now = new Date();
  // Random file name: never use the uploader's name in the path.
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(9).toString("base64url")}.${type.ext}`;
  const up = await d.storage.from(BUCKET).upload(path, bytes, { contentType: type.mime, cacheControl: "31536000", upsert: false });
  if (up.error) throw new HttpError(500, `Upload failed: ${up.error.message}`);

  const url = d.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const filename = originalName.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || `image.${type.ext}`;
  const row = must(
    await d.from("images").insert({ path, url, filename, size_bytes: bytes.length, content_type: type.mime }).select("id,url,filename,size_bytes,content_type,created_at").single(),
  ) as StoredImage;
  return {
    image: row,
    warning: bytes.length > WARN_BYTES ? "This image is over 1 MB. It may load slowly on phones. Consider a smaller file (1200px wide is plenty)." : undefined,
  };
}
