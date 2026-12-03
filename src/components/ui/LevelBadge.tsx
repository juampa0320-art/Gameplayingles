import type { CefrTier } from '../../types/game';
import { getTier } from '../../data/tiers';

/** Scenario difficulty, e.g. "B2+/C1", colored by its CEFR tier. */
export function LevelBadge({ tier, label }: { tier: CefrTier; label: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-black tracking-wide text-white"
      style={{ background: getTier(tier).color }}
    >
      {label}
    </span>
  );
}
