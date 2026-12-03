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
 * Reduced motion: the global rule cuts the transition, so the number simply appears.
 */
export default function RollingNumber({ value, locale = "en-US", decimals = 0, placeholder = "0", suffix = "", className = "" }: RollingNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);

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
      { threshold: 0.4 },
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

  return (
    <span ref={ref} className={`roll tabular-nums ${className}`}>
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
                transitionDelay: `${(digitsTotal - order) * 45}ms`,
              }}
            />
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}
