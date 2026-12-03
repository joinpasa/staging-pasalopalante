import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUp, ChevronDown, Mail } from "lucide-react";
import { useLanguage } from "@shared/contexts/LanguageContext";
import { EASE } from "@/lib/motion";
import { pt, type RibbonTone } from "@/lib/ribbon";
import SectionRibbon from "@/components/brand/SectionRibbon";
import { useActCopy } from "./copy";
import "./act.css";

const TONES = {
  sky: { bg: "var(--pkf-sky)", ink: "#fff", accent: "var(--pkf-sky)", ribbon: "sun" as RibbonTone },
  magenta: { bg: "var(--pkf-magenta)", ink: "#fff", accent: "var(--pkf-magenta)", ribbon: "sun" as RibbonTone },
  gold: { bg: "var(--pkf-gold)", ink: "var(--pkf-navy)", accent: "var(--pkf-orange)", ribbon: "sky" as RibbonTone },
};

type TocItem = { id: string; text: string };

function slug(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * The editorial template for the plain pages (terms, privacy, community guidelines), on white: a bright colour block
 * as the header with the title and the page's dates, a ribbon crossing it, then the text in a readable measure
 * beside a sticky list of contents that follows the reading position (a folding list on phones). The contents are
 * read from the page's own h2 headings, which get an id if they have none (existing ids such as #sms are kept).
 */
export default function LegalLayout({
  title,
  meta,
  intro,
  tone = "sky",
  children,
}: {
  title: string;
  /** dates or version, shown small under the title */
  meta: ReactNode;
  /** anything else for the header (links, the operating organisation) */
  intro?: ReactNode;
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  const { lang } = useLanguage();
  const ac = useActCopy();
  const reduce = useReducedMotion();
  const look = TONES[tone];
  const bodyRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<TocItem[]>([]);
  const [active, setActive] = useState<string | null>(null);

  // build the contents from the headings in the text
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const seen = new Set<string>();
    const list: TocItem[] = [];
    el.querySelectorAll("h2").forEach((h) => {
      const text = (h.textContent || "").trim();
      if (!text) return;
      let id = h.id || slug(text) || "section";
      while (seen.has(id)) id += "-2";
      seen.add(id);
      if (!h.id) h.id = id;
      list.push({ id: h.id, text });
    });
    setItems(list);
  }, [lang, children]);

  // which section is being read
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || !items.length) return;
    const heads = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive((hit.target as HTMLElement).id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [items]);

  const tocList = (onPick?: () => void) => (
    <ol className="space-y-1">
      {items.map((i) => (
        <li key={i.id}>
          <a href={`#${i.id}`} onClick={onPick} className={active === i.id ? "is-active" : ""} aria-current={active === i.id ? "location" : undefined}>
            {i.text}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <main id="top" className="bg-white pt-[72px]" style={{ ["--legal-accent" as string]: look.accent } as CSSProperties}>
      <header className="mx-auto max-w-[1320px] px-4 pt-6 md:px-10 md:pt-10 lg:px-14">
        <motion.div
          className="act-legal-head"
          style={{ background: look.bg, color: look.ink }}
          {...(reduce ? {} : { initial: { clipPath: "inset(0% 0% 100% 0% round 6px)" }, animate: { clipPath: "inset(0% 0% 0% 0% round 6px)" }, transition: { duration: 0.9, ease: EASE } })}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="absolute inset-0 hidden md:block">
              <SectionRibbon anchors={[pt(0.5, 1.12), pt(0.78, 0.55), pt(1.06, 0.3)]} tone={look.ribbon} wmin={56} wmax={66} tip={180} base={1200} minScale={0.6} px={60} pxSmall={38} capStart capEnd duration={1.6} delay={0.5} />
            </div>
            <div className="absolute inset-0 md:hidden">
              <SectionRibbon anchors={[pt(-0.1, 1.04), pt(0.5, 0.9), pt(1.1, 0.96)]} tone={look.ribbon} wmin={34} wmax={40} tip={90} base={390} minScale={1} px={40} pxSmall={36} capStart capEnd duration={1.6} delay={0.5} />
            </div>
          </div>
          <div className="relative">
            <h1 className="act-h1 hl-heavy max-w-[15ch]">{title}</h1>
            <p className="mt-5 text-[0.98rem] font-semibold opacity-90">{meta}</p>
            {intro && <div className="act-legal-head__intro mt-4 max-w-[60ch] text-[0.98rem] font-medium">{intro}</div>}
          </div>
        </motion.div>
      </header>

      <div className="mx-auto grid max-w-[1320px] gap-8 px-5 pb-20 pt-10 md:px-10 md:pb-28 md:pt-16 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-20 lg:px-14">
        <nav aria-label={ac.legal.contents} className="act-legal-toc hidden lg:block">
          <div className="sticky top-28 max-h-[calc(100vh-140px)] overflow-y-auto pb-4 pr-2">
            <p className="mb-4 text-[0.82rem] font-extrabold text-pkf-navy">{ac.legal.contents}</p>
            {tocList()}
            <a href="#top" className="mt-6 !flex items-center gap-2 !border-l-0 !pl-0 text-[0.88rem] font-bold">
              <ArrowUp size={16} aria-hidden="true" />
              {ac.legal.top}
            </a>
          </div>
        </nav>

        <div className="min-w-0">
          {items.length > 0 && (
            <details className="act-details act-legal-fold lg:hidden">
              <summary>
                <span>{ac.legal.contents}</span>
                <ChevronDown size={20} aria-hidden="true" className="act-legal-fold__icon" />
              </summary>
              <nav aria-label={ac.legal.contents} className="act-legal-toc mt-3">
                {tocList()}
              </nav>
            </details>
          )}

          <div ref={bodyRef} className="act-legal-body max-w-[70ch]">
            {children}
          </div>

          <aside className="act-legal-ask mt-16 max-w-[70ch]">
            <span className="act-legal-ask__icon" aria-hidden="true">
              <Mail size={22} strokeWidth={2.4} />
            </span>
            <div>
              <p className="text-[1.15rem] font-extrabold">{ac.legal.questions}</p>
              <p className="mt-1 font-medium">
                {ac.legal.write}{" "}
                <a href="mailto:info@passkindnessforward.com" className="act-link">
                  info@passkindnessforward.com
                </a>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
