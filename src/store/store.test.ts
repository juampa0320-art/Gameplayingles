import { describe, expect, it } from 'vitest';
import type { GameState } from '../types/game';
import { SCENARIOS_BY_ID } from '../data/scenarios';
import { codexUnlocks, summarizeEncounter } from '../engine/summary';
import { createInitialState, SAVE_VERSION } from './initialState';
import { gameReducer, type ScenarioCompletion } from './gameReducer';
import { sanitize } from './storage';

const scenario = SCENARIOS_BY_ID['corner-store'];

function completion(coins: number, xp: number, over: Partial<ScenarioCompletion> = {}): ScenarioCompletion {
  const summary = summarizeEncounter(scenario, [], 0, false, 'Juan');
  const unlocks = codexUnlocks(scenario, summary);
  return {
    scenarioId: scenario.id,
    stars: 2,
    score: 70,
    coins,
    xp,
    unlocks: { ...unlocks, usedVocabIds: ['aisle'] },
    metrics: { questions: 4, indirect: 1, firstTry: 3, codexReused: 0, hintsUsed: 1, stars: 2, levelGap: 0 },
    session: { ...summary.session, score: 70, questionAccuracy: 0.5 },
    ...over,
  };
}

const named = (over: Partial<GameState['player']> = {}, owned: GameState['inventory']['owned'] = []): GameState => {
  const s = createInitialState();
  return { ...s, player: { ...s.player, name: 'Juan', ...over }, inventory: { owned } };
};

describe('save migration', () => {
  it('upgrades a Phase 1 (v1) save without losing progress', () => {
    const v1 = {
      version: 1,
      player: { name: 'Juan', tier: 'B1', xp: 50, coins: 300, day: 2 },
      inventory: { owned: ['plants', 'bike'] },
      codex: { vocabulary: {}, questions: {} },
    };
    const s = sanitize(v1);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.player).toMatchObject({ name: 'Juan', coins: 300, day: 2 });
    expect(s.inventory.owned).toEqual(['plants', 'bike']);
    expect(s.progress.scenarios).toEqual({});
    expect(s.daily.day).toBe(2);
    expect(s.daily.challenges.length).toBeGreaterThan(0);
  });

  it('upgrades a Phase 2 (v2) Codex with spaced-review data', () => {
    const s = sanitize({
      version: 2,
      player: { name: 'Juan', day: 3 },
      codex: { vocabulary: { aisle: { term: 'aisle', meaning: 'a passage', addedOnDay: 2, timesUsed: 1 } }, questions: {} },
    });
    expect(s.codex.vocabulary.aisle.srs).toEqual({ box: 0, due: 2, reviews: 0, correct: 0 });
  });

  it('keeps a stored tier even if the new QoL gate would not grant it', () => {
    const s = sanitize({ player: { name: 'Juan', tier: 'B2+', xp: 1600 }, inventory: { owned: [] } });
    expect(s.player.tier).toBe('B2+');
  });

  it('drops malformed entries, sessions and unknown scenarios', () => {
    const s = sanitize({
      codex: {
        vocabulary: { ok: { term: 'aisle', meaning: 'a passage' }, bad: { term: 3 } },
        questions: { bad: { pattern: 'x', type: 'nope' } },
      },
      progress: { scenarios: { 'corner-store': { completions: 2, bestStars: 9 }, nope: { completions: 1 } } },
      stats: { sessions: [{ scenarioId: 'nope' }, { scenarioId: 'corner-store', score: 140, mode: 'weird' }] },
    });
    expect(Object.keys(s.codex.vocabulary)).toEqual(['ok']);
    expect(s.codex.questions).toEqual({});
    expect(s.progress.scenarios['corner-store']?.bestStars).toBe(3);
    expect(Object.keys(s.progress.scenarios)).toEqual(['corner-store']);
    expect(s.stats.sessions).toHaveLength(1);
    expect(s.stats.sessions[0]).toMatchObject({ score: 100, mode: 'standard' });
  });
});

describe('COMPLETE_SCENARIO', () => {
  it('awards coins/XP, records the session and fills the Codex', () => {
    const start = named();
    const s = gameReducer(start, { type: 'COMPLETE_SCENARIO', completion: completion(80, 100) });
    expect(s.player.coins).toBeGreaterThanOrEqual(start.player.coins + 80);
    expect(s.player.xp).toBeGreaterThanOrEqual(100);
    expect(Object.keys(s.codex.vocabulary)).toHaveLength(scenario.lexicon.length);
    expect(s.codex.vocabulary.aisle.timesUsed).toBe(1);
    expect(s.codex.vocabulary.aisle.srs.due).toBe(1);
    expect(s.progress.scenarios['corner-store']).toMatchObject({ completions: 1, bestStars: 2, lastPlayedDay: 1 });
    expect(s.stats.sessions).toHaveLength(1);
    expect(s.stats.scenariosCompleted).toBe(1);
  });

  it('only promotes the tier once Quality of Life is high enough', () => {
    const poor = gameReducer(named({ xp: 550 }), { type: 'COMPLETE_SCENARIO', completion: completion(0, 100) });
    expect(poor.player.tier).toBe('B1');
    // Buying upgrades raises QoL and unlocks the tier the XP already earned.
    let s = { ...poor, player: { ...poor.player, coins: 1000 } };
    for (const id of ['plants', 'bookshelf', 'sneakers'] as const) s = gameReducer(s, { type: 'BUY_UPGRADE', id });
    expect(s.player.tier).toBe('B1+/B2');
  });

  it('pays out daily challenges that the encounter completes', () => {
    const start = named();
    const challenges = start.daily.challenges.map((c) => ({ ...c, kind: 'questions' as const, target: 2, progress: 0, done: false, coins: 30, xp: 40 }));
    const s = gameReducer({ ...start, daily: { ...start.daily, challenges } }, { type: 'COMPLETE_SCENARIO', completion: completion(10, 10) });
    expect(s.daily.challenges.every((c) => c.done)).toBe(true);
    expect(s.player.coins).toBe(start.player.coins + 10 + 30 * challenges.length);
  });

  it('counts repeat usage but keeps the original unlock day', () => {
    let s = gameReducer(named(), { type: 'COMPLETE_SCENARIO', completion: completion(10, 10) });
    s = gameReducer(s, { type: 'END_DAY' });
    s = gameReducer(s, { type: 'COMPLETE_SCENARIO', completion: completion(10, 10) });
    expect(s.player.day).toBe(2);
    expect(s.daily.day).toBe(2);
    expect(s.codex.vocabulary.aisle).toMatchObject({ timesUsed: 2, addedOnDay: 1 });
    expect(s.progress.scenarios['corner-store']).toMatchObject({ completions: 2, lastPlayedDay: 2 });
  });
});

describe('COMPLETE_REVIEW', () => {
  it('moves reviewed items through the boxes and marks the day', () => {
    let s = gameReducer(named(), { type: 'COMPLETE_SCENARIO', completion: completion(0, 0) });
    s = gameReducer(s, {
      type: 'COMPLETE_REVIEW',
      review: {
        results: [
          { entryId: 'aisle', entryType: 'word', correct: true },
          { entryId: 'do-you-take', entryType: 'pattern', correct: false },
        ],
        coins: 4,
        xp: 6,
        extraPractice: false,
      },
    });
    expect(s.codex.vocabulary.aisle.srs).toMatchObject({ box: 1, due: 2, reviews: 1 });
    expect(s.codex.questions['do-you-take'].srs).toMatchObject({ box: 1, due: 2, correct: 0 });
    expect(s.review.lastDay).toBe(1);
    expect(s.stats.reviewsCompleted).toBe(1);
  });

  it('extra practice pays out but does not move items', () => {
    let s = gameReducer(named(), { type: 'COMPLETE_SCENARIO', completion: completion(0, 0) });
    const before = s.codex.vocabulary.aisle.srs;
    s = gameReducer(s, {
      type: 'COMPLETE_REVIEW',
      review: { results: [{ entryId: 'aisle', entryType: 'word', correct: true }], coins: 1, xp: 2, extraPractice: true },
    });
    expect(s.codex.vocabulary.aisle.srs).toEqual(before);
    expect(s.review.lastDay).toBe(0);
  });
});
