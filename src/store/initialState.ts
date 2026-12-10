import type { GameState } from '../types/game';
import { generateChallenges } from '../engine/challenges';

/** v1: Phase 1 · v2: scenarios + Codex · v3: adaptive stats, daily challenges, spaced review · v4: Lab + free chat. */
export const SAVE_VERSION = 4;
export const STARTING_COINS = 120;
/** Recent sessions kept for the adaptive skill profile. */
export const MAX_SESSIONS = 30;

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
  progress: { scenarios: {} },
  stats: { sessions: [], scenariosCompleted: 0, reviewsCompleted: 0, itemsReviewed: 0, drillsCompleted: 0, chatMessages: 0 },
  daily: { day: 1, challenges: generateChallenges(1, 0, false) },
  review: { lastDay: 0 },
  practice: { listeningDay: 0, speakingDay: 0, chatDay: 0, chatRewardedToday: 0 },
});
