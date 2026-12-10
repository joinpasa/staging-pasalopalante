import { ExternalLink } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { volunteerDirectories } from "@/data/volunteerDirectories";
import { FIELD } from "@/components/redesign/story/ui";

// Dec 2026 redesign: the /ideas page's one full-bleed colour moment, a sky field with the directories as white cards.

export default function VolunteerDirectory() {
  const { t, lang } = useLanguage();

  return (
    <section className="py-20 text-pkf-navy md:py-28" style={{ background: FIELD.sky }}>
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        <div className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-7">
            <p className="tag-bar tag-bar--white inline-block -rotate-1 text-base font-extrabold">{t.inspiration.volunteerEyebrow}</p>
            <h2 className="display-lg hl-heavy mt-5">{t.inspiration.volunteerHeading}</h2>
          </div>
          <p className="max-w-[42ch] text-lg font-semibold leading-snug lg:col-span-5 lg:pb-2">{t.inspiration.volunteerBody}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {volunteerDirectories.map((s) => {
            const host = new URL(s.url).hostname;
            const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=64`;
            return (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-4 bg-white p-4 shadow-[0_26px_40px_-30px_rgba(14,35,75,0.55)] transition-transform duration-300 hover:-translate-y-1 sm:p-5"
                style={{ borderRadius: 6 }}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden bg-pkf-sky-wash sm:h-12 sm:w-12" style={{ borderRadius: 4 }}>
                  <img
                    src={favicon}
                    alt=""
                    className="w-7 h-7"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                      const sibling = e.currentTarget.nextElementSibling as HTMLElement | null;
                      if (sibling) sibling.style.display = "flex";
                    }}
                  />
                  <span
                    className="hidden h-full w-full items-center justify-center text-lg font-extrabold text-pkf-magenta"
                  >
                    {s.name.charAt(0)}
                  </span>
                </div>
                <div className="w-full min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="truncate text-[1.05rem] font-extrabold leading-tight text-pkf-navy transition-colors group-hover:text-pkf-magenta sm:text-lg">
                      {s.name}
                    </h3>
                    <ExternalLink size={15} className="shrink-0 text-pkf-navy group-hover:text-pkf-magenta" aria-hidden="true" />
                  </div>
                  <p className="line-clamp-2 text-base font-medium text-pkf-navy md:text-sm">
                    {lang === "es" ? s.blurb_es : s.blurb_en}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
