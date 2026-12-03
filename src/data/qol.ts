import type { UpgradeId } from '../types/game';
import { UPGRADES_BY_ID } from './upgrades';

/** Everyone starts in a small, humble studio. */
export const BASE_QOL = 10;
export const MAX_QOL = 100;

export const QOL_LEVELS = [
  { min: 0, label: 'Getting by', home: 'Tiny Studio', mood: 'Every journey starts somewhere.' },
  { min: 25, label: 'Settling in', home: 'Cozy Studio', mood: 'This place is starting to feel like home.' },
  { min: 50, label: 'Comfortable', home: 'Stylish Flat', mood: 'Life is good — and getting better.' },
  { min: 75, label: 'Thriving', home: 'City Apartment', mood: 'You wake up excited about the day.' },
  { min: 95, label: 'Living the dream', home: 'Dream Loft', mood: 'Fluent, confident and right where you want to be.' },
] as const;

export const computeQol = (owned: readonly UpgradeId[]): number =>
  Math.min(
    MAX_QOL,
    owned.reduce((sum, id) => sum + (UPGRADES_BY_ID[id]?.qol ?? 0), BASE_QOL),
  );

export const qolLevel = (qol: number) => {
  let level: (typeof QOL_LEVELS)[number] = QOL_LEVELS[0];
  for (const l of QOL_LEVELS) if (qol >= l.min) level = l;
  return level;
};
