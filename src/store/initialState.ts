import type { GameState } from '../types/game';

export const SAVE_VERSION = 1;
export const STARTING_COINS = 120;

export const createInitialState = (): GameState => ({
  version: SAVE_VERSION,
  player: {
    name: '',
    tier: 'B1',
    xp: 0,
    coins: STARTING_COINS,
    day: 1,
  },
  inventory: { owned: [] },
  codex: { vocabulary: {}, questions: {} },
});
