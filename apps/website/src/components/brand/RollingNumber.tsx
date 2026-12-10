import { useEffect, useRef, useState } from "react";

export interface RollingNumberProps {
  /** the number to show; 0 or undefined shows the placeholder */
  value: number | undefined;
  /** "en-US" or "es-PR" etc., for the thousands separator */
  locale?: string;
  decimals?: number;
  /** shown while the value is loading */
  placeholder?: string;
  suffix?: string;
  className?: string;
}

/**
 * A counter whose digits roll into place like an odometer (each digit is a 0 to 9 strip that slides), starting when
 * it scrolls into view and rolling again whenever the live value changes. Screen readers (and page text) get the plain
 * number from a visually hidden copy; the digit strips are hidden from them.
 * Once the roll has finished the strips drop their compositor layer (roll--settled), so the digits re-render crisp
 * instead of staying a resampled bitmap. The roll is short (about a second) and starts as soon as a sliver of the
 * number is visible, so a fast scroll never lands on a half-rolled number.
 * Reduced motion: the global rule cuts the transition, so the number simply appears.
 */

// keep in step with .roll-s in styles/brand.css
const ROLL_MS = 1100;
const STAGGER_MS = 28;
export default function RollingNumber({ value, locale = "en-US", decimals = 0, placeholder = "0", suffix = "", className = "" }: RollingNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // one frame at zero first, so the digits have somewhere to roll from
          requestAnimationFrame(() => requestAnimationFrame(() => setSeen(true)));
          io.disconnect();
        }
      },
      // start just before it enters, so the number has settled by the time it is properly in view
      { threshold: 0, rootMargin: "0px 0px 12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const has = typeof value === "number" && value > 0;
  const text = has
    ? value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : placeholder;
  const chars = Array.from(text);
  const digitsTotal = chars.filter((ch) => ch >= "0" && ch <= "9").length;
  let d = 0;

  // settle: once the last digit has stopped, let the strips render as plain text again
  useEffect(() => {
    if (!seen) return;
    setSettled(false);
    const id = window.setTimeout(() => setSettled(true), ROLL_MS + digitsTotal * STAGGER_MS + 120);
    return () => window.clearTimeout(id);
  }, [seen, text, digitsTotal]);

  return (
    <span ref={ref} className={`roll tabular-nums ${settled ? "roll--settled" : ""} ${className}`}>
      <span className="sr-only">{`${text}${suffix}`}</span>
      {chars.map((ch, i) => {
        const isDigit = has && ch >= "0" && ch <= "9";
        if (!isDigit) {
          return (
            <span key={`c${chars.length - i}`} aria-hidden="true">
              {ch}
            </span>
          );
        }
        const n = Number(ch);
        const order = d++;
        return (
          <span key={`d${chars.length - i}`} className="roll-d" aria-hidden="true">
            <span
              className="roll-s"
              style={{
                transform: `translateY(-${(seen ? n : 0) * 10}%)`,
                // left to right, so the leading digits (the ones people read first) settle first
                transitionDelay: `${order * STAGGER_MS}ms`,
              }}
            />
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}
