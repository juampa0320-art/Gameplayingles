import type { Codex, DailyChallenge, GameState, PlayerStats, SessionStat, UpgradeId, VocabEntry } from '../types/game';
import type { ScenarioId } from '../types/scenario';
import type { CodexUnlocks } from '../engine/summary';
import type { EncounterMetrics } from '../engine/challenges';
import type { ReviewResult } from '../engine/review';
import { applyDrill, applyEncounter, applyReview, generateChallenges } from '../engine/challenges';
import { drillReward, type DrillKind } from '../engine/practice';
import { CHAT_COINS_PER_MESSAGE, CHAT_DAILY_CAP, CHAT_XP_PER_MESSAGE, countsForReward, type ChatWord } from '../ai/chat';
import { normalize } from '../engine/text';
import { newSrs, nextSrs } from '../engine/review';
import { UPGRADES_BY_ID } from '../data/upgrades';
import { computeQol } from '../data/qol';
import { promote, tierIndex } from '../data/tiers';
import { createInitialState, MAX_SESSIONS } from './initialState';
import { getPurchaseStatus } from './rules';

export interface ScenarioCompletion {
  scenarioId: ScenarioId;
  stars: number;
  score: number;
  coins: number;
  xp: number;
  unlocks: CodexUnlocks;
  metrics: EncounterMetrics;
  session: Omit<SessionStat, 'day'>;
}

export interface ReviewCompletion {
  results: ReviewResult[];
  coins: number;
  xp: number;
  /** Extra practice when nothing was due: boxes don't move. */
  extraPractice: boolean;
}

export interface DrillCompletion {
  kind: DrillKind;
  passed: number;
  total: number;
  /** 0–1 average word accuracy over the drill. */
  accuracy: number;
}

export type GameAction =
  | { type: 'SET_NAME'; name: string }
  | { type: 'BUY_UPGRADE'; id: UpgradeId }
  | { type: 'ADD_COINS'; amount: number }
  | { type: 'ADD_XP'; amount: number }
  | { type: 'COMPLETE_SCENARIO'; completion: ScenarioCompletion }
  | { type: 'COMPLETE_REVIEW'; review: ReviewCompletion }
  | { type: 'COMPLETE_DRILL'; drill: DrillCompletion }
  | { type: 'CHAT_MESSAGE'; text: string }
  | { type: 'SAVE_WORD'; word: ChatWord }
  | { type: 'END_DAY' }
  | { type: 'IMPORT_SAVE'; state: GameState }
  | { type: 'RESET' };

export const MAX_NAME_LENGTH = 20;

/** Adds coins/XP and promotes the CEFR tier when both XP and QoL thresholds are met. */
function reward(state: GameState, coins: number, xp: number): PlayerStats {
  const p = state.player;
  const nextXp = Math.round(p.xp + Math.max(0, xp));
  return {
    ...p,
    coins: Math.max(0, Math.round(p.coins + coins)),
    xp: nextXp,
    tier: promote(p.tier, nextXp, computeQol(state.inventory.owned)),
  };
}

/** Rewards for challenges that were just completed. */
function challengePayout(before: readonly DailyChallenge[], after: readonly DailyChallenge[]) {
  const newlyDone = after.filter((c, i) => c.done && !before[i]?.done);
  return {
    coins: newlyDone.reduce((sum, c) => sum + c.coins, 0),
    xp: newlyDone.reduce((sum, c) => sum + c.xp, 0),
  };
}

/** Adds new Codex entries and counts how often known ones were used. */
function mergeCodex(codex: Codex, unlocks: CodexUnlocks, day: number): Codex {
  const vocabulary = { ...codex.vocabulary };
  for (const entry of unlocks.vocabulary) {
    const existing = vocabulary[entry.id];
    vocabulary[entry.id] = {
      ...entry,
      addedOnDay: existing?.addedOnDay ?? day,
      timesUsed: existing?.timesUsed ?? 0,
      srs: existing?.srs ?? newSrs(day),
    };
  }
  for (const id of new Set(unlocks.usedVocabIds)) {
    if (vocabulary[id]) vocabulary[id] = { ...vocabulary[id], timesUsed: vocabulary[id].timesUsed + 1 };
  }
  const questions = { ...codex.questions };
  for (const entry of unlocks.questions) {
    const existing = questions[entry.id];
    const used = unlocks.usedQuestionIds.includes(entry.id) ? 1 : 0;
    questions[entry.id] = {
      ...entry,
      addedOnDay: existing?.addedOnDay ?? day,
      timesUsed: (existing?.timesUsed ?? 0) + used,
      srs: existing?.srs ?? newSrs(day),
    };
  }
  return { vocabulary, questions };
}

function applyReviewResults(codex: Codex, results: readonly ReviewResult[], day: number): Codex {
  const vocabulary = { ...codex.vocabulary };
  const questions = { ...codex.questions };
  for (const r of results) {
    if (r.entryType === 'word' && vocabulary[r.entryId]) {
      vocabulary[r.entryId] = { ...vocabulary[r.entryId], srs: nextSrs(vocabulary[r.entryId].srs, r.correct, day) };
    } else if (r.entryType === 'pattern' && questions[r.entryId]) {
      questions[r.entryId] = { ...questions[r.entryId], srs: nextSrs(questions[r.entryId].srs, r.correct, day) };
    }
  }
  return { vocabulary, questions };
}

/** Full drill rewards once per kind per in-game day. */
export const drillDayKey = (kind: DrillKind): 'listeningDay' | 'speakingDay' =>
  kind === 'listening' ? 'listeningDay' : 'speakingDay';

/** Rewarded free-chat messages so far today. */
export const chatRewardedToday = (state: GameState) =>
  state.practice.chatDay === state.player.day ? state.practice.chatRewardedToday : 0;

/** Codex id for a word saved from free chat. */
export const chatWordId = (term: string) => `chat:${normalize(term).replace(/\s+/g, '-')}`;

/** True when the Codex already has this word (from any source). */
export const codexHasTerm = (codex: Codex, term: string) => {
  const key = normalize(term);
  return Object.values(codex.vocabulary).some((v) => normalize(v.term) === key);
};

const hasCodex = (codex: Codex) =>
  Object.keys(codex.vocabulary).length + Object.keys(codex.questions).length > 0;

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
      const owned = [...state.inventory.owned, upgrade.id];
      const p = state.player;
      return {
        ...state,
        // A better life can unlock the next tier when the XP is already there.
        player: { ...p, coins: p.coins - upgrade.price, tier: promote(p.tier, p.xp, computeQol(owned)) },
        inventory: { ...state.inventory, owned },
      };
    }

    case 'ADD_COINS': {
      if (!Number.isFinite(action.amount) || action.amount === 0) return state;
      const coins = Math.max(0, Math.round(state.player.coins + action.amount));
      return { ...state, player: { ...state.player, coins } };
    }

    case 'ADD_XP': {
      if (!Number.isFinite(action.amount) || action.amount <= 0) return state;
      return { ...state, player: reward(state, 0, action.amount) };
    }

    case 'COMPLETE_SCENARIO': {
      const { scenarioId, stars, score, coins, xp, unlocks, metrics, session } = action.completion;
      const { day } = state.player;
      const prev = state.progress.scenarios[scenarioId];
      const challenges = applyEncounter(state.daily.challenges, metrics);
      const bonus = challengePayout(state.daily.challenges, challenges);
      return {
        ...state,
        player: reward(state, Math.max(0, coins) + bonus.coins, Math.max(0, xp) + bonus.xp),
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
        stats: {
          ...state.stats,
          sessions: [...state.stats.sessions, { ...session, day }].slice(-MAX_SESSIONS),
          scenariosCompleted: state.stats.scenariosCompleted + 1,
        },
        daily: { ...state.daily, challenges },
      };
    }

    case 'COMPLETE_REVIEW': {
      const { results, coins, xp, extraPractice } = action.review;
      if (!results.length) return state;
      const { day } = state.player;
      const accuracy = results.filter((r) => r.correct).length / results.length;
      const challenges = extraPractice ? state.daily.challenges : applyReview(state.daily.challenges, accuracy);
      const bonus = challengePayout(state.daily.challenges, challenges);
      return {
        ...state,
        player: reward(state, Math.max(0, coins) + bonus.coins, Math.max(0, xp) + bonus.xp),
        codex: extraPractice ? state.codex : applyReviewResults(state.codex, results, day),
        stats: {
          ...state.stats,
          reviewsCompleted: state.stats.reviewsCompleted + 1,
          itemsReviewed: state.stats.itemsReviewed + results.length,
        },
        daily: { ...state.daily, challenges },
        review: { lastDay: extraPractice ? state.review.lastDay : day },
      };
    }

    case 'COMPLETE_DRILL': {
      const { kind, passed, total, accuracy } = action.drill;
      if (total <= 0) return state;
      const { day } = state.player;
      const dayKey = drillDayKey(kind);
      const repeat = state.practice[dayKey] === day;
      const earned = drillReward(kind, Math.min(passed, total), total, repeat);
      const challenges = applyDrill(state.daily.challenges, accuracy);
      const bonus = challengePayout(state.daily.challenges, challenges);
      return {
        ...state,
        player: reward(state, earned.coins + bonus.coins, earned.xp + bonus.xp),
        stats: { ...state.stats, drillsCompleted: state.stats.drillsCompleted + 1 },
        daily: { ...state.daily, challenges },
        practice: { ...state.practice, [dayKey]: day },
      };
    }

    case 'CHAT_MESSAGE': {
      const { day } = state.player;
      const today = chatRewardedToday(state);
      const rewarded = countsForReward(action.text) && today < CHAT_DAILY_CAP;
      return {
        ...state,
        player: rewarded ? reward(state, CHAT_COINS_PER_MESSAGE, CHAT_XP_PER_MESSAGE) : state.player,
        stats: { ...state.stats, chatMessages: state.stats.chatMessages + 1 },
        practice: { ...state.practice, chatDay: day, chatRewardedToday: today + (rewarded ? 1 : 0) },
      };
    }

    case 'SAVE_WORD': {
      const { term, meaning, meaningEs, example } = action.word;
      if (!term.trim() || !meaning.trim() || codexHasTerm(state.codex, term)) return state;
      const { day, tier } = state.player;
      const entry: VocabEntry = {
        id: chatWordId(term),
        term: term.trim(),
        meaning: meaning.trim(),
        meaningEs: meaningEs.trim(),
        example: example.trim(),
        tier,
        sourceScenarioId: 'free-chat',
        addedOnDay: day,
        timesUsed: 0,
        srs: newSrs(day),
      };
      return { ...state, codex: { ...state.codex, vocabulary: { ...state.codex.vocabulary, [entry.id]: entry } } };
    }

    case 'END_DAY': {
      const day = state.player.day + 1;
      return {
        ...state,
        player: { ...state.player, day },
        daily: { day, challenges: generateChallenges(day, tierIndex(state.player.tier), hasCodex(state.codex)) },
      };
    }

    case 'IMPORT_SAVE': {
      return action.state;
    }

    case 'RESET': {
      return createInitialState();
    }
  }
}
