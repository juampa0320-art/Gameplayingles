import type { Codex, GameState, PlayerStats, UpgradeId } from '../types/game';
import type { ScenarioId } from '../types/scenario';
import type { CodexUnlocks } from '../engine/summary';
import { UPGRADES_BY_ID } from '../data/upgrades';
import { tierForXp, tierIndex } from '../data/tiers';
import { createInitialState } from './initialState';
import { getPurchaseStatus } from './rules';

export interface ScenarioCompletion {
  scenarioId: ScenarioId;
  stars: number;
  score: number;
  coins: number;
  xp: number;
  unlocks: CodexUnlocks;
}

export type GameAction =
  | { type: 'SET_NAME'; name: string }
  | { type: 'BUY_UPGRADE'; id: UpgradeId }
  | { type: 'ADD_COINS'; amount: number }
  | { type: 'ADD_XP'; amount: number }
  | { type: 'COMPLETE_SCENARIO'; completion: ScenarioCompletion }
  | { type: 'END_DAY' }
  | { type: 'RESET' };

export const MAX_NAME_LENGTH = 20;

/** Adds XP and promotes the CEFR tier when a threshold is crossed (never demotes). */
function withXp(player: PlayerStats, amount: number): PlayerStats {
  const xp = Math.round(player.xp + amount);
  const earned = tierForXp(xp);
  const tier = tierIndex(earned) > tierIndex(player.tier) ? earned : player.tier;
  return { ...player, xp, tier };
}

/** Adds new Codex entries and counts how often known ones were used. */
function mergeCodex(codex: Codex, unlocks: CodexUnlocks, day: number): Codex {
  const vocabulary = { ...codex.vocabulary };
  for (const entry of unlocks.vocabulary) {
    const existing = vocabulary[entry.id];
    const used = unlocks.usedVocabIds.includes(entry.id) ? 1 : 0;
    vocabulary[entry.id] = {
      ...entry,
      addedOnDay: existing?.addedOnDay ?? day,
      timesUsed: (existing?.timesUsed ?? 0) + used,
    };
  }
  const questions = { ...codex.questions };
  for (const entry of unlocks.questions) {
    const existing = questions[entry.id];
    const used = unlocks.usedQuestionIds.includes(entry.id) ? 1 : 0;
    questions[entry.id] = {
      ...entry,
      addedOnDay: existing?.addedOnDay ?? day,
      timesUsed: (existing?.timesUsed ?? 0) + used,
    };
  }
  return { vocabulary, questions };
}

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
      return { ...state, player: withXp(state.player, action.amount) };
    }

    case 'COMPLETE_SCENARIO': {
      const { scenarioId, stars, score, coins, xp, unlocks } = action.completion;
      const { day } = state.player;
      const prev = state.progress.scenarios[scenarioId];
      const player = withXp(
        { ...state.player, coins: Math.max(0, state.player.coins + Math.max(0, Math.round(coins))) },
        Math.max(0, xp),
      );
      return {
        ...state,
        player,
        codex: mergeCodex(state.codex, unlocks, day),
        progress: {
          ...state.progress,
          scenarios: {
            ...state.progress.scenarios,
            [scenarioId]: {
              completions: (prev?.completions ?? 0) + 1,
              bestStars: Math.max(prev?.bestStars ?? 0, stars),
              bestScore: Math.max(prev?.bestScore ?? 0, score),
              lastPlayedDay: day,
            },
          },
        },
      };
    }

    case 'END_DAY': {
      return { ...state, player: { ...state.player, day: state.player.day + 1 } };
    }

    case 'RESET': {
      return createInitialState();
    }
  }
}
