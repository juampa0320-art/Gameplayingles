import type { CefrTier } from '../../types/game';
import { getTier } from '../../data/tiers';

export function TierBadge({ tier, className = '' }: { tier: CefrTier; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-black tracking-wide text-white ${className}`}
      style={{ background: getTier(tier).color }}
    >
      {tier}
    </span>
  );
}
