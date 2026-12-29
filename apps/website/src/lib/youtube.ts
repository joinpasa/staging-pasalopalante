import type { LocalizedText, MediaItem } from "@/data/mediaCoverage";

const PATTERNS = [/youtube\.com\/watch\?(?:.*&)?v=([\w-]+)/, /youtube(?:-nocookie)?\.com\/(?:live|shorts|embed)\/([\w-]+)/, /youtu\.be\/([\w-]+)/];

/** The video's id from any of YouTube's own link shapes (watch, live, shorts, embed, youtu.be). */
export function extractYouTubeId(url: string): string | null {
  for (const pattern of PATTERNS) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export const isYouTubeShort = (url: string) => /youtube\.com\/shorts\//.test(url);

/** "Interviews: Philippines" in the sheet's Event column gives Philippines; anything else is not an interview. */
export function interviewCountry(item: MediaItem): LocalizedText | undefined {
  const en = item.event?.en.match(/^interviews:\s*(.+)$/i)?.[1];
  if (!en) return undefined;
  return { en, es: item.event!.es.replace(/^[^:]+:\s*/, "") };
}
