import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { cn } from "@shared/lib/utils";
import { useStoryCopy } from "@/components/redesign/story/copy";

interface SubNavItem {
  id: string;
  label: string;
}

const SubNav = () => {
  const { t } = useLanguage();
  const story = useStoryCopy();
  const location = useLocation();
  const [activeId, setActiveId] = useState<string>("");
  // Same normalization as Navbar's hasSubNav check — "/media/" must match
  // "/media" here too, or this picks no items while Navbar still reserves
  // the slot for them.
  const pathname = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, "") : location.pathname;

  let items: SubNavItem[] = [];
  if (pathname === "/") {
    items = [
      { id: "how-it-works", label: t.navbar.howItWorks },
      { id: "anthem", label: t.navbar.anthem },
      { id: "proof", label: t.navbar.proof },
      { id: "story", label: t.navbar.ourStory },
      { id: "join", label: t.navbar.joinMovement },
    ];
  } else if (pathname === "/ideas") {
    items = [
      { id: "ideas", label: t.inspiration.anchorIdeas },
      { id: "volunteer", label: t.inspiration.anchorVolunteer },
    ];
  } else if (pathname === "/media") {
    // in page order (9 Dec 2026: the coverage comes first, the fact sheet, kit and contacts further down)
    items = [
      // the whole coverage block (the sheet's Featured picks sit at its top when there are any; none on 9 Dec)
      { id: "coverage", label: story.media.jumpCoverage },
      // Articles and Digital Press are one event-grouped area now (2 Dec 2026).
      { id: "articles", label: t.navbar.mediaArticles },
      { id: "videos", label: t.navbar.mediaVideos },
      { id: "social", label: t.navbar.mediaSocial },
      { id: "fact-sheet", label: story.media.factTitle },
      { id: "kit", label: story.media.kitTitle },
      { id: "press-contacts", label: story.media.contactTitle },
    ];
  }

  useEffect(() => {
    if (items.length === 0) return;
    const onScroll = () => {
      const offset = 180; // navbar + subnav height buffer
      let current = items[0].id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top - offset <= 0) current = item.id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  if (items.length === 0) return null;

  const handleClick = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      const y = el.getBoundingClientRect().top + window.scrollY - 110;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  return (
    <div className="border-t border-pkf-hair bg-white shadow-[0_1px_0_#dcecf5]">
      <div className="mx-auto max-w-[1320px] px-5 md:px-10 lg:px-14">
        <nav className="-mx-1 flex h-11 items-stretch gap-6 overflow-x-auto px-1 [scrollbar-width:none] md:gap-8">
          {items.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleClick(e, item.id)}
                className={cn(
                  "relative flex items-center whitespace-nowrap text-sm font-bold text-pkf-navy transition-colors",
                  "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:bg-pkf-magenta after:transition-transform after:duration-300",
                  active ? "after:scale-x-100" : "text-pkf-navy/70 after:scale-x-0 hover:text-pkf-navy",
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default SubNav;
