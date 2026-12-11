import { PILLAR_PATHS } from "./label";

/** One pillar's symbol, as it is sewn on the care label. */
export function PillarIcon({ i, size = 34 }: { i: number; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" className="fk-pillar-icon">
      <path d={PILLAR_PATHS[i]} />
    </svg>
  );
}
