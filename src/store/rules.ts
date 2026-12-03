import type { GameState, Upgrade } from '../types/game';

export type PurchaseStatus = 'owned' | 'locked' | 'insufficient' | 'available';

/** Single source of truth for "can the player buy this?" — used by UI and reducer. */
export const getPurchaseStatus = (state: GameState, upgrade: Upgrade): PurchaseStatus => {
  const { owned } = state.inventory;
  if (owned.includes(upgrade.id)) return 'owned';
  if (upgrade.requires && !owned.includes(upgrade.requires)) return 'locked';
  if (state.player.coins < upgrade.price) return 'insufficient';
  return 'available';
};
