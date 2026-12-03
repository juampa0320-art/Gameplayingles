import type { CefrTier, TierInfo } from '../types/game';

/**
 * Ordered from starting level to mastery. A tier unlocks when BOTH the XP
 * (practice) and the Quality of Life (the life you build) thresholds are met.
 */
export const TIERS: readonly TierInfo[] = [
  { id: 'B1', label: 'Intermediate', minXp: 0, minQol: 0, color: '#2563eb' },
  { id: 'B1+/B2', label: 'Upper-Intermediate', minXp: 600, minQol: 25, color: '#0f766e' },
  { id: 'B2+', label: 'Confident User', minXp: 1500, minQol: 40, color: '#15803d' },
  { id: 'C1', label: 'Advanced', minXp: 3000, minQol: 60, color: '#7c3aed' },
  { id: 'C2', label: 'Mastery', minXp: 5000, minQol: 80, color: '#b45309' },
];

export const tierIndex = (tier: CefrTier): number => TIERS.findIndex((t) => t.id === tier);

export const getTier = (tier: CefrTier): TierInfo => TIERS[Math.max(0, tierIndex(tier))];

/** Highest tier whose XP and QoL thresholds are both reached. */
export const tierFor = (xp: number, qol: number): CefrTier => {
  let current: CefrTier = TIERS[0].id;
  for (const t of TIERS) if (xp >= t.minXp && qol >= t.minQol) current = t.id;
  return current;
};

/** Tiers only go up: returns the better of the current and the earned tier. */
export const promote = (current: CefrTier, xp: number, qol: number): CefrTier => {
  const earned = tierFor(xp, qol);
  return tierIndex(earned) > tierIndex(current) ? earned : current;
};

/** What's still needed for the next tier. */
export const nextTierStatus = (xp: number, qol: number, tier: CefrTier) => {
  const i = tierIndex(tier);
  const current = TIERS[i];
  const next = TIERS[i + 1] ?? null;
  if (!next) return { next: null, xpRatio: 1, qolRatio: 1, xpMet: true, qolMet: true, xpRemaining: 0, qolRemaining: 0 };
  const span = next.minXp - current.minXp;
  const xpRatio = Math.min(1, Math.max(0, (xp - current.minXp) / span));
  return {
    next,
    xpRatio,
    qolRatio: Math.min(1, qol / next.minQol),
    xpMet: xp >= next.minXp,
    qolMet: qol >= next.minQol,
    xpRemaining: Math.max(0, next.minXp - xp),
    qolRemaining: Math.max(0, next.minQol - qol),
  };
};

const C2 = TIERS[TIERS.length - 1];

/** Overall progress toward the C2 mastery goal (0–100). */
export const masteryPercent = (xp: number, qol: number, tier: CefrTier): number =>
  tier === 'C2' ? 100 : Math.min(99, Math.round(100 * (0.7 * Math.min(1, xp / C2.minXp) + 0.3 * Math.min(1, qol / C2.minQol))));
