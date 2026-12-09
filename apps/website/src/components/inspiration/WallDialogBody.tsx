import { useState } from "react";
import { Heart, Loader2, ExternalLink } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { useActTranslation } from "@/hooks/useActTranslation";
import { SOCIAL_LINK_ICONS } from "@shared/components/share/SocialLinkChip";
import type { DetectedSocialLink } from "@shared/lib/socialLinks";

interface Props {
  id: string;
  description: string | null;
  firstName: string | null;
  language: string | null;
  reactionCount: number;
  reacted: boolean;
  anonymousLabel: string;
  onToggleReact: () => void;
  socialLink?: DetectedSocialLink | null;
}

export default function WallDialogBody({
  id,
  description,
  firstName,
  language,
  reactionCount,
  reacted,
  anonymousLabel,
  onToggleReact,
  socialLink,
}: Props) {
  const { t, lang } = useLanguage();
  const original = (description ?? "").trim();
  // Original first; translated only once the reader asks for it.
  const [requested, setRequested] = useState(false);
  const { translation, loading, needed, sourceLang } = useActTranslation(
    id,
    original,
    language,
    lang,
    requested,
  );
  const display = requested && translation ? translation : original;
  const toggleButton = (label: string) => (
    <button
      type="button"
      onClick={() => setRequested((v) => !v)}
      className="underline underline-offset-2 hover:opacity-70 transition-opacity font-semibold"
    >
      {label}
    </button>
  );

  const translatedLabel =
    sourceLang === "en"
      ? t.inspiration.translatedFromEn
      : sourceLang === "es"
      ? t.inspiration.translatedFromEs
      : "";

  return (
    <div className="overflow-y-auto p-7 text-pkf-navy md:p-9" data-lenis-prevent>
      {original && (
        <p className="whitespace-pre-wrap text-xl font-bold leading-snug tracking-[-0.01em] md:text-[1.35rem]">
          {`"${display}"`}
        </p>
      )}
      {needed && (
        <div className="mt-3 text-sm">
          {!requested ? (
            toggleButton(t.inspiration.seeTranslation)
          ) : loading && !translation ? (
            <span className="inline-flex items-center gap-1 italic">
              <Loader2 size={12} className="animate-spin" />
              {t.inspiration.translating}
            </span>
          ) : translation ? (
            <>
              {translatedLabel && <span className="italic">{translatedLabel} · </span>}
              {toggleButton(t.inspiration.seeOriginal)}
            </>
          ) : null}
        </div>
      )}
      {socialLink && (() => {
        const SocialIcon = SOCIAL_LINK_ICONS[socialLink.platform];
        return (
          <a
            href={socialLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-[4px] px-4 py-2.5 text-sm font-bold text-pkf-navy shadow-[inset_0_0_0_2px_#0e234b] transition-colors hover:bg-pkf-sky-wash"
          >
            <SocialIcon size={16} />
            View the original post on {socialLink.label}
            <ExternalLink size={14} />
          </a>
        );
      })()}
      <div className="mt-7 flex items-center justify-between border-t-2 border-pkf-sky-wash pt-4">
        <span className="text-base font-bold">
          {firstName || anonymousLabel}
        </span>
        <button
          onClick={onToggleReact}
          aria-label="Heart"
          aria-pressed={reacted}
          className={`inline-flex items-center gap-1.5 rounded-[3px] px-2 py-1 text-base font-bold transition-transform hover:scale-105 ${reacted ? "text-pkf-magenta" : "text-pkf-navy"}`}
        >
          <Heart size={18} className={reacted ? "fill-current" : ""} />
          {reactionCount}
        </button>
      </div>
    </div>
  );
}
