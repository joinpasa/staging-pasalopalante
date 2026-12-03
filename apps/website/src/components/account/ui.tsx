import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { useAccountDemo } from "./data/demoContext";
import { useAccountCopy } from "./copy";

/** Initials for an avatar: first and last word. */
export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1].replace(/[^\p{L}\p{N}]/gu, "")[0] ?? "") : "";
  return (first + last).toUpperCase() || "·";
}

// full-strength brand colours, never tints
const TONES = [
  { bg: "#00a3e0", fg: "#0e234b" },
  { bg: "#f37023", fg: "#0e234b" },
  { bg: "#d81b60", fg: "#ffffff" },
  { bg: "#fdb813", fg: "#0e234b" },
];

function toneFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

/** A square avatar, as in the Partners Hub: the photo, or initials on a solid brand colour. */
export function AccountAvatar({ name, url, size = 40, className = "" }: { name: string; url?: string | null; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (url) {
    return (
      <span className={`flex shrink-0 overflow-hidden rounded-sm border-[1.5px] border-[#dcecf5] bg-white ${className}`} style={style}>
        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
      </span>
    );
  }
  const tone = toneFor(name || "?");
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-sm font-extrabold ${className}`}
      style={{ ...style, background: tone.bg, color: tone.fg, fontSize: Math.max(11, size * 0.36) }}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

export type Accent = "sky" | "orange" | "gold" | "magenta";

/** A white card with a hairline (or a thick colour edge on top), an optional heading row and an action on the right. */
export function Card({
  title,
  eyebrow,
  action,
  children,
  className = "",
  bodyClassName = "p-5 md:p-6",
  id,
  accent,
}: {
  title?: ReactNode;
  eyebrow?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
  accent?: Accent;
}) {
  return (
    <section className={`acc-card ${className}`} id={id} data-accent={accent}>
      <div className={bodyClassName}>
        {(title || eyebrow || action) && (
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              {eyebrow && <p className="acc-eyebrow mb-1">{eyebrow}</p>}
              {title && <h2 className="acc-h-section">{title}</h2>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-sm bg-[#e6f6fc] ${className}`} aria-hidden="true" />;
}

/**
 * In the demo every save is a no-op: returns true (and says so) when the caller should stop.
 */
export function useDemoGuard() {
  const demo = useAccountDemo();
  const { c } = useAccountCopy();
  return () => {
    if (!demo) return false;
    toast(c.demoNothingSaved);
    return true;
  };
}

export function formatDate(iso: string | null | undefined, lang: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString(lang, opts);
  } catch {
    return new Date(iso).toLocaleDateString("en", opts);
  }
}

/**
 * A number whose digits roll into place, like an odometer, once it comes into view. Each digit is a strip of 0 to 9
 * that slides up to its value, a little after the one before it. Reduced motion shows the number straight away.
 */
/**
 * True once the element is on screen, or a moment after it mounts, whichever comes first. Animations inside a tab
 * start as soon as the tab opens, even where a scroll-into-view never fires (a hidden window, a tall screen).
 */
export function useStartSoon(ref: RefObject<Element>, ms = 200) {
  const inView = useInView(ref, { once: true, amount: 0.1 });
  const [timer, setTimer] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setTimer(true), ms);
    return () => window.clearTimeout(t);
  }, [ms]);
  return inView || timer;
}

export function RollNumber({ value, locale, duration = 1.5, className = "" }: { value: number; locale: string; duration?: number; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useStartSoon(ref);
  const [rolled, setRolled] = useState(false);
  useEffect(() => {
    if (!seen) return;
    // one frame at zero first, so the strips have somewhere to roll from
    const t = window.setTimeout(() => setRolled(true), 30);
    return () => window.clearTimeout(t);
  }, [seen]);
  const text = new Intl.NumberFormat(locale).format(value);
  const show = !!reduce || rolled;
  let digitIndex = 0;
  return (
    <span ref={ref} className={`acc-roll ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="acc-roll-row">
        {text.split("").map((ch, i) => {
          if (!/\d/.test(ch)) return <span key={i}>{ch}</span>;
          const k = digitIndex++;
          return (
            <span key={i} className="acc-roll-digit">
              <span
                className="acc-roll-strip"
                style={{
                  transform: `translateY(${show ? -Number(ch) * 10 : 0}%)`,
                  transitionDuration: reduce ? "0s" : `${duration}s`,
                  transitionDelay: reduce ? "0s" : `${k * 0.12}s`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
