import { describe, expect, it } from 'vitest';
import { SCENARIOS_BY_ID } from '../data/scenarios';
import { codexUnlocks, summarizeEncounter } from '../engine/summary';
import { createInitialState } from './initialState';
import { gameReducer, type ScenarioCompletion } from './gameReducer';
import { sanitize } from './storage';

const scenario = SCENARIOS_BY_ID['corner-store'];

function completion(coins: number, xp: number): ScenarioCompletion {
  const summary = summarizeEncounter(scenario, [], 0, false, 'Juan');
  const unlocks = codexUnlocks(scenario, summary);
  return { scenarioId: scenario.id, stars: 2, score: 70, coins, xp, unlocks: { ...unlocks, usedVocabIds: ['aisle'] } };
}

describe('save migration', () => {
  it('upgrades a Phase 1 (v1) save without losing progress', () => {
    const v1 = {
      version: 1,
      player: { name: 'Juan', tier: 'B1', xp: 50, coins: 300, day: 2 },
      inventory: { owned: ['plants', 'bike'] },
      codex: { vocabulary: {}, questions: {} },
    };
    const s = sanitize(v1);
    expect(s.version).toBe(2);
    expect(s.player).toMatchObject({ name: 'Juan', coins: 300, day: 2 });
    expect(s.inventory.owned).toEqual(['plants', 'bike']);
    expect(s.progress.scenarios).toEqual({});
  });

  it('drops malformed Codex entries and unknown scenarios', () => {
    const s = sanitize({
      codex: {
        vocabulary: { ok: { term: 'aisle', meaning: 'a passage' }, bad: { term: 3 } },
        questions: { bad: { pattern: 'x', type: 'nope' } },
      },
      progress: { scenarios: { 'corner-store': { completions: 2, bestStars: 9 }, nope: { completions: 1 } } },
    });
    expect(Object.keys(s.codex.vocabulary)).toEqual(['ok']);
    expect(s.codex.questions).toEqual({});
    expect(s.progress.scenarios['corner-store']?.bestStars).toBe(3);
    expect(Object.keys(s.progress.scenarios)).toEqual(['corner-store']);
  });
});

describe('COMPLETE_SCENARIO', () => {
  it('awards coins and XP, promotes the tier and fills the Codex', () => {
    const start = { ...createInitialState(), player: { ...createInitialState().player, name: 'Juan', xp: 550 } };
    const s = gameReducer(start, { type: 'COMPLETE_SCENARIO', completion: completion(80, 100) });
    expect(s.player.coins).toBe(start.player.coins + 80);
    expect(s.player.xp).toBe(650);
    expect(s.player.tier).toBe('B1+/B2');
    expect(Object.keys(s.codex.vocabulary)).toHaveLength(scenario.lexicon.length);
    expect(s.codex.vocabulary.aisle.timesUsed).toBe(1);
    expect(s.progress.scenarios['corner-store']).toMatchObject({ completions: 1, bestStars: 2, lastPlayedDay: 1 });
  });

  it('counts repeat usage but keeps the original unlock day', () => {
    let s = gameReducer(createInitialState(), { type: 'COMPLETE_SCENARIO', completion: completion(10, 10) });
    s = gameReducer(s, { type: 'END_DAY' });
    s = gameReducer(s, { type: 'COMPLETE_SCENARIO', completion: completion(10, 10) });
    expect(s.player.day).toBe(2);
    expect(s.codex.vocabulary.aisle).toMatchObject({ timesUsed: 2, addedOnDay: 1 });
    expect(s.progress.scenarios['corner-store']).toMatchObject({ completions: 2, lastPlayedDay: 2 });
  });
});
