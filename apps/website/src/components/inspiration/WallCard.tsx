import { useState } from "react";
import { Heart, Play, Loader2, ExternalLink } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useActTranslation } from "@/hooks/useActTranslation";
import { splitKindnessTag } from "@shared/lib/splitKindnessTag";
import { FIELD } from "@/components/redesign/story/ui";
import { SOCIAL_LINK_ICONS } from "@shared/components/share/SocialLinkChip";
import type { DetectedSocialLink } from "@shared/lib/socialLinks";
import ActBadgeTags from "@shared/components/badges/ActBadgeTags";


export type WallMode = "performed" | "received" | "witnessed";

interface Props {
  id: string;
  description: string | null;
  firstName: string | null;
  mode: WallMode;
  /** The "What did you do?" chip, shown as a short tag; null on older acts. */
  actType: string | null;
  language: string | null;
  photoUrl: string | null;
  videoThumbUrl: string | null;
  socialLink?: DetectedSocialLink | null;
  socialPreviewImage?: string | null;
  reactionCount: number;
  reacted: boolean;
  onToggleReact: () => void;
  /** Opens the photo/video viewer (long text expands inside the card instead). */
  onOpen: () => void;
}

/*
 * Dec 2026 redesign: each card takes one brand colour from its id (always the same colour for the same story). Most
 * cards are white with that colour as the tag and a frame; about one text-only card in three is filled with it, so the
 * wall reads white with bright notes pinned among them. Montserrat throughout, no capitals, square-ish corners.
 */
const TONES = [
  { bg: FIELD.sky, ink: FIELD.navy },
  { bg: FIELD.gold, ink: FIELD.navy },
  { bg: FIELD.orange, ink: FIELD.navy },
  { bg: FIELD.magenta, ink: "#ffffff" },
  { bg: FIELD.green, ink: FIELD.navy },
  { bg: FIELD.coral, ink: FIELD.navy },
] as const;

function hashId(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The brand colour a story wears on the wall (also used by its dialog). */
export function wallTone(id: string | undefined | null) {
  return TONES[hashId(id ?? "") % TONES.length];
}

const TRUNCATE_AT = 140;
const TRUNCATE_AT_MEDIA = 90;

export default function WallCard({
  id,
  description,
  firstName,
  mode,
  actType,
  language,
  photoUrl,
  videoThumbUrl,
  socialLink,
  socialPreviewImage,
  reactionCount,
  reacted,
  onToggleReact,
  onOpen,
}: Props) {
  const { t, lang } = useLanguage();
  const original = (description ?? "").trim();
  const hasText = original.length > 0;

  // Original first; translated only once the reader asks for it.
  const [requested, setRequested] = useState(false);
  const { translation, loading, needed, sourceLang } = useActTranslation(
    id,
    original,
    language,
    lang,
    requested,
  );
  const displayText = requested && translation ? translation : original;
  // "Read more" expands the full text over the whole card (scrolling inside
  // it if it's still too long) instead of opening a popup.
  const [expanded, setExpanded] = useState(false);

  // If both photo and video, prefer photo for the polaroid frame.
  const showVideo = !photoUrl && !!videoThumbUrl;
  // A scraped Open Graph thumbnail for a non-YouTube social link only
  // counts as "media" when there's no real uploaded photo/video to prefer.
  const showSocialPreview = !photoUrl && !videoThumbUrl && !!socialPreviewImage;
  const mediaUrl = photoUrl ?? videoThumbUrl ?? (showSocialPreview ? socialPreviewImage : null) ?? null;
  // A social link with no scraped thumbnail (private post, or the platform
  // blocked the fetch) still earns the media slot — it's rendered as a
  // "view original post" tile instead of an image.
  const hasMedia = !!mediaUrl || !!socialLink;
  const SocialIcon = socialLink ? SOCIAL_LINK_ICONS[socialLink.platform] : null;

  const cutoff = hasMedia ? TRUNCATE_AT_MEDIA : TRUNCATE_AT;
  const isLong = hasText && displayText.length > cutoff;
  const truncated = isLong ? displayText.slice(0, cutoff).trimEnd() + "…" : displayText;

  const tone = wallTone(id);
  const n = hashId(id);
  // a filled card only when there is no picture, so photos always sit on white
  const filled = !(photoUrl || videoThumbUrl || socialPreviewImage || socialLink) && (n >> 4) % 3 === 0;
  const TEXT_COLOR = filled ? tone.ink : FIELD.navy;
  const MUTED_COLOR = TEXT_COLOR;
  const cardBg = filled ? tone.bg : "#ffffff";
  // a slight, fixed tilt per card, like notes pinned to a wall
  const tilt = ((n >> 8) % 5) * 0.35 - 0.7;
  const modeLabel =
    mode === "performed"
      ? t.inspiration.tagGiven
      : mode === "received"
      ? t.inspiration.tagReceived
      : t.inspiration.tagSeen;

  const translatedLabel =
    sourceLang === "en"
      ? t.inspiration.translatedFromEn
      : sourceLang === "es"
      ? t.inspiration.translatedFromEs
      : "";

  const toggleButton = (label: string) => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setRequested((v) => !v);
      }}
      className="inline-block py-2 font-bold underline underline-offset-2 hover:opacity-70 transition-opacity"
    >
      {label}
    </button>
  );

  const renderTranslationStrip = () => {
    if (!needed) return null;
    if (!requested) {
      return (
        <span className="text-sm" style={{ color: MUTED_COLOR }}>
          {toggleButton(t.inspiration.seeTranslation)}
        </span>
      );
    }
    if (loading && !translation) {
      return (
        <span
          className="inline-flex items-center gap-1 text-sm italic"
          style={{ color: MUTED_COLOR }}
        >
          <Loader2 size={10} className="animate-spin" />
          {t.inspiration.translating}
        </span>
      );
    }
    if (!translation) return null;
    return (
      <span className="text-sm" style={{ color: MUTED_COLOR }}>
        {translatedLabel && <span className="italic">{translatedLabel} · </span>}
        {toggleButton(t.inspiration.seeOriginal)}
      </span>
    );
  };

  return (
    <div
      className="group/card relative flex w-full flex-col overflow-hidden transition-transform duration-300 ease-out hover:!rotate-0"
      style={{
        background: cardBg,
        minHeight: 340,
        borderRadius: 6,
        transform: `rotate(${tilt}deg)`,
        boxShadow: filled ? "0 26px 40px -30px rgba(14,35,75,0.55)" : "0 0 0 1px #dcecf5, 0 26px 40px -30px rgba(14,35,75,0.45)",
      }}
    >
      {/* Mode tag: "Kindness given", the action word heavier */}
      <div className="flex items-center px-5 pb-2 pt-5">
        <span
          className="inline-block -rotate-1 px-2 py-0.5 text-[0.82rem] leading-snug"
          style={filled ? { background: "#ffffff", color: FIELD.navy, borderRadius: 2 } : { background: tone.bg, color: tone.ink, borderRadius: 2 }}
        >
          <span className="font-semibold">{splitKindnessTag(modeLabel).noun}</span>
          {splitKindnessTag(modeLabel).action && (
            <>
              {" "}
              <span className="font-extrabold">{splitKindnessTag(modeLabel).action}</span>
            </>
          )}
        </span>
      </div>

      {hasMedia ? (
        <>
          {/* Polaroid frame */}
          <div className="px-5 pb-4 pt-1">
            {mediaUrl ? (
              <button
                type="button"
                onClick={onOpen}
                className="group relative block w-full overflow-hidden"
                style={{ borderRadius: 4, boxShadow: `0 0 0 4px ${tone.bg}` }}
                aria-label={showVideo ? "Play video" : "View photo"}
              >
                <div className="aspect-[4/3] w-full overflow-hidden" style={{ background: FIELD.skyWash }}>
                  <img
                    src={mediaUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                {showVideo && (
                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="flex h-14 w-14 items-center justify-center text-white shadow-lg transition-transform group-hover:scale-105" style={{ background: FIELD.magenta, borderRadius: 4 }}>
                      <Play size={22} className="fill-current ms-0.5" />
                    </span>
                  </span>
                )}
                {showSocialPreview && SocialIcon && (
                  <span className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center bg-white shadow" style={{ borderRadius: 3 }}>
                    <SocialIcon size={14} style={{ color: FIELD.magenta }} />
                  </span>
                )}
              </button>
            ) : socialLink && SocialIcon ? (
              <a
                href={socialLink.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="group relative flex w-full flex-col items-center justify-center gap-2 transition-colors"
                style={{ aspectRatio: "4 / 3", borderRadius: 4, background: FIELD.skyWash, boxShadow: `0 0 0 4px ${tone.bg}` }}
              >
                <SocialIcon size={32} style={{ color: FIELD.magenta }} />
                <span className="px-2 text-center text-sm font-bold" style={{ color: FIELD.navy }}>
                  View on {socialLink.label}
                </span>
                <ExternalLink size={13} style={{ color: FIELD.navy }} />
              </a>
            ) : null}
          </div>

          {/* Description under media */}
          {hasText && (
            <div className="px-5 pb-3">
              <p
                className="m-0 text-[0.98rem] font-semibold leading-relaxed"
                style={{ color: TEXT_COLOR }}
              >
                {`"${truncated}"`}
                {isLong && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => setExpanded(true)}
                      className="font-semibold underline underline-offset-2 hover:opacity-70 transition-opacity"
                      style={{ color: MUTED_COLOR }}
                    >
                      {t.inspiration.readMore}
                    </button>
                  </>
                )}
              </p>
              <div className="mt-1.5">{renderTranslationStrip()}</div>
            </div>
          )}
        </>
      ) : (
        // No media → centered text layout
        <div className="flex flex-1 flex-col justify-center px-6 pb-6 pt-2">
          <span aria-hidden="true" className="block text-[4.2rem] font-black leading-[0.6]" style={{ color: filled ? tone.ink : tone.bg }}>
            &ldquo;
          </span>
          <p
            className="m-0 mt-3 text-[1.2rem] font-bold leading-snug tracking-[-0.01em]"
            style={{ color: TEXT_COLOR }}
          >
            {hasText ? truncated : t.inspiration.noDescription}
            {isLong && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="font-semibold underline underline-offset-2 hover:opacity-70 transition-opacity"
                  style={{ color: MUTED_COLOR }}
                >
                  {t.inspiration.readMore}
                </button>
              </>
            )}
          </p>
          {hasText && <div className="mt-2">{renderTranslationStrip()}</div>}
        </div>
      )}

      <ActBadgeTags
        mode={mode}
        actType={actType}
        className="px-5 pb-3"
        tagClassName={filled ? "rounded-[3px] bg-white text-sm text-pkf-navy" : "rounded-[3px] bg-pkf-sky-wash text-sm text-pkf-navy"}
      />

      {/* Footer chrome */}
      <div
        className="mt-auto flex items-center justify-between px-5 py-1.5"
        style={{ borderTop: `2px solid ${filled ? "rgba(255,255,255,0.45)" : "#eef6fb"}` }}
      >
        <span className="text-sm font-bold" style={{ color: TEXT_COLOR }}>
          {firstName || t.inspiration.anonymous}
        </span>
        <button
          onClick={onToggleReact}
          aria-label="Heart"
          aria-pressed={reacted}
          className="-me-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[3px] px-2 text-sm font-bold transition-transform hover:scale-105"
          style={{ color: reacted && !filled ? FIELD.magenta : TEXT_COLOR }}
        >
          <Heart size={17} className={reacted ? "fill-current" : ""} />
          {reactionCount}
        </button>
      </div>

      {expanded && (
        <div
          className="absolute inset-0 z-10 flex flex-col px-5 py-3"
          style={{ background: cardBg }}
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" data-lenis-prevent>
            <p
              className={`m-0 my-auto py-1 leading-relaxed whitespace-pre-wrap ${
                hasMedia ? "font-semibold text-[0.98rem]" : "font-bold text-[1.05rem]"
              }`}
              style={{ color: TEXT_COLOR }}
            >
              {hasMedia ? `"${displayText}"` : displayText}
            </p>
          </div>
          <div className="flex flex-col items-start gap-1.5 pt-2">
            {renderTranslationStrip()}
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="py-2 text-sm font-semibold underline underline-offset-2 hover:opacity-70 transition-opacity"
              style={{ color: MUTED_COLOR }}
            >
              {t.inspiration.showLess}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
