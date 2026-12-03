import type { CefrTier, TierInfo } from '../types/game';

/** Ordered from starting level to mastery. */
export const TIERS: readonly TierInfo[] = [
  { id: 'B1', label: 'Intermediate', minXp: 0, color: '#3b82f6' },
  { id: 'B1+/B2', label: 'Upper-Intermediate', minXp: 600, color: '#0ea5a4' },
  { id: 'B2+', label: 'Confident User', minXp: 1500, color: '#22a35a' },
  { id: 'C1', label: 'Advanced', minXp: 3000, color: '#8b5cf6' },
  { id: 'C2', label: 'Mastery', minXp: 5000, color: '#e0a100' },
];

export const tierIndex = (tier: CefrTier): number => TIERS.findIndex((t) => t.id === tier);

export const getTier = (tier: CefrTier): TierInfo => TIERS[Math.max(0, tierIndex(tier))];

/** Highest tier whose XP threshold has been reached. */
export const tierForXp = (xp: number): CefrTier => {
  let current: CefrTier = TIERS[0].id;
  for (const t of TIERS) if (xp >= t.minXp) current = t.id;
  return current;
};

/** Progress (0–1) through the current tier toward the next one. */
export const tierProgress = (xp: number, tier: CefrTier) => {
  const i = tierIndex(tier);
  const current = TIERS[i];
  const next = TIERS[i + 1];
  if (!next) return { next: null, ratio: 1, remaining: 0 };
  const span = next.minXp - current.minXp;
  const done = Math.min(Math.max(xp - current.minXp, 0), span);
  return { next, ratio: done / span, remaining: next.minXp - xp };
};
