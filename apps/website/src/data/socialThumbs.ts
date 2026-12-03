/**
 * Preview images for social posts on /media, kept on our own site so a card shows a whole picture instead of an embed.
 * Only from sources we may fetch (never facebook.com or instagram.com). A sheet row's own Image URL wins over these.
 * Keyed by the post's URL exactly as it is in the PKF_Media sheet.
 */
export const SOCIAL_THUMBS: Record<string, string> = {
  // WIPR TV on LinkedIn, Nov 2025: the post's own image, from LinkedIn's public embed page
  "https://www.linkedin.com/feed/update/urn:li:activity:7391264750606684160": "/press/social/wipr-linkedin-2025-11.webp",
};

export function socialThumb(url: string): string | undefined {
  return SOCIAL_THUMBS[url] ?? SOCIAL_THUMBS[url.replace(/\/$/, "")];
}
