import type { GameState, UpgradeId } from '../types/game';
import { UPGRADES_BY_ID } from '../data/upgrades';
import { tierForXp, tierIndex } from '../data/tiers';
import { createInitialState } from './initialState';
import { getPurchaseStatus } from './rules';

export type GameAction =
  | { type: 'SET_NAME'; name: string }
  | { type: 'BUY_UPGRADE'; id: UpgradeId }
  | { type: 'ADD_COINS'; amount: number }
  | { type: 'ADD_XP'; amount: number }
  | { type: 'RESET' };

export const MAX_NAME_LENGTH = 20;

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_NAME': {
      const name = action.name.trim().slice(0, MAX_NAME_LENGTH);
      if (!name || name === state.player.name) return state;
      return { ...state, player: { ...state.player, name } };
    }

    case 'BUY_UPGRADE': {
      const upgrade = UPGRADES_BY_ID[action.id];
      if (!upgrade || getPurchaseStatus(state, upgrade) !== 'available') return state;
      return {
        ...state,
        player: { ...state.player, coins: state.player.coins - upgrade.price },
        inventory: { ...state.inventory, owned: [...state.inventory.owned, upgrade.id] },
      };
    }

    case 'ADD_COINS': {
      if (!Number.isFinite(action.amount) || action.amount === 0) return state;
      const coins = Math.max(0, Math.round(state.player.coins + action.amount));
      return { ...state, player: { ...state.player, coins } };
    }

    case 'ADD_XP': {
      if (!Number.isFinite(action.amount) || action.amount <= 0) return state;
      const xp = Math.round(state.player.xp + action.amount);
      // Tiers only ever go up.
      const earned = tierForXp(xp);
      const tier = tierIndex(earned) > tierIndex(state.player.tier) ? earned : state.player.tier;
      return { ...state, player: { ...state.player, xp, tier } };
    }

    case 'RESET': {
      return createInitialState();
    }
  }
}
