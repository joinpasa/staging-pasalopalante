import type { ReactNode } from "react";

/*
 * A dressmaker's measuring tape, pulled out of its roll from the left to `at` (0..1). Used twice: how far the world
 * has come towards a billion, and the slider that sets a pledge. Only the look; the slider's real control is a range
 * input laid over it (Pledge.tsx).
 */
export default function Tape({ at, marks, className = "", children }: { at: number; marks?: { at: number; label: string }[]; className?: string; children?: ReactNode }) {
  const pct = Math.min(1, Math.max(0, at)) * 100;
  return (
    <div className={`fk-tape ${className}`} style={{ ["--at" as string]: `${pct}%` }}>
      <div className="fk-tape__track" aria-hidden="true">
        <div className="fk-tape__out">
          <div className="fk-tape__face" />
        </div>
        <div className="fk-tape__tip"><span /></div>
      </div>
      {marks && (
        <div className="fk-tape__marks" aria-hidden="true">
          {marks.map((k) => (
            <span key={k.at} style={{ left: `${k.at * 100}%` }} data-edge={k.at < 0.04 ? "start" : k.at > 0.96 ? "end" : undefined}>
              {k.label}
            </span>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
