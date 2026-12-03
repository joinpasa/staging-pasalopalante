import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { LANGUAGES } from "@shared/i18n/translations";

/**
 * A light language picker for the redesigned navbar (white panel, navy type, square corners). Same behaviour as
 * the shared LanguageSwitcher's inline variant, without its dark panel.
 */
export default function LanguageMenu({ align = "right", className = "" }: { align?: "left" | "right"; className?: string }) {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`} dir="ltr">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change language"
        className="flex items-center gap-1.5 rounded-[4px] px-2 py-2 text-sm font-semibold text-pkf-navy transition-colors hover:bg-pkf-sky-wash"
      >
        <Globe size={15} aria-hidden="true" />
        {current.label}
        <ChevronDown size={13} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label="Select language"
          data-lenis-prevent
          className={`absolute ${align === "left" ? "left-0" : "right-0"} top-[calc(100%+10px)] z-50 max-h-[60vh] w-48 overflow-y-auto rounded-[6px] bg-white py-1.5 shadow-[0_0_0_1px_#dcecf5,0_24px_48px_-24px_rgba(14,35,75,0.45)]`}
        >
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="option"
              aria-selected={l.code === lang}
              onClick={() => {
                setLang(l.code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 px-4 py-2 text-sm transition-colors hover:bg-pkf-sky-wash ${
                l.code === lang ? "font-bold text-pkf-navy" : "text-pkf-navy/80"
              }`}
            >
              <span>{l.native}</span>
              {l.code === lang && <Check size={14} className="text-pkf-sky" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
