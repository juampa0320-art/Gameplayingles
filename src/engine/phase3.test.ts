import { describe, expect, it } from 'vitest';
import type { Codex, SessionStat } from '../types/game';
import { SCENARIOS_BY_ID } from '../data/scenarios';
import { masteryPercent, nextTierStatus, promote, tierFor } from '../data/tiers';
import { applyPassBar, difficultyFor, skillProfile } from './adaptive';
import { applyEncounter, applyReview, generateChallenges, type EncounterMetrics } from './challenges';
import { buildReview, dueEntries, gradeProduce, gradeTyped, newSrs, nextSrs, reviewReward } from './review';
import { evaluateTurn } from './evaluate';
import { createSession, sessionReducer } from './session';
import { summarizeEncounter } from './summary';

const store = SCENARIOS_BY_ID['corner-store'];
const summit = SCENARIOS_BY_ID['networking-curveball'];

const session = (over: Partial<SessionStat> = {}): SessionStat => ({
  day: 1,
  scenarioId: 'corner-store',
  score: 70,
  questionAccuracy: 0.6,
  codexReused: 0,
  hintsPerStep: 0.4,
  stars: 2,
  mode: 'standard',
  ai: false,
  ...over,
});

describe('tiers need XP and Quality of Life', () => {
  it('holds a promotion until QoL catches up', () => {
    expect(tierFor(700, 10)).toBe('B1');
    expect(tierFor(700, 25)).toBe('B1+/B2');
    expect(tierFor(5200, 79)).toBe('C1');
    expect(tierFor(5200, 80)).toBe('C2');
  });

  it('never demotes', () => {
    expect(promote('B2+', 0, 0)).toBe('B2+');
  });

  it('reports what is missing for the next tier', () => {
    const s = nextTierStatus(700, 18, 'B1');
    expect(s.next?.id).toBe('B1+/B2');
    expect(s.xpMet).toBe(true);
    expect(s.qolMet).toBe(false);
    expect(s.qolRemaining).toBe(7);
  });

  it('tracks overall mastery toward C2', () => {
    expect(masteryPercent(0, 10, 'B1')).toBeLessThan(10);
    expect(masteryPercent(2500, 40, 'B2+')).toBeGreaterThan(40);
    expect(masteryPercent(9999, 100, 'C2')).toBe(100);
  });
});

describe('adaptive difficulty', () => {
  it('stays Standard until there is data', () => {
    const d = difficultyFor({ profile: skillProfile([]), preference: 'auto', playerTier: 'B1', scenario: store, otherCodexWords: 0 });
    expect(d.mode).toBe('standard');
    expect(d.freeHints).toBe(2);
  });

  it('offers Support to a struggling player', () => {
    const profile = skillProfile([session({ score: 45, hintsPerStep: 1 }), session({ score: 50, hintsPerStep: 0.8 })]);
    const d = difficultyFor({ profile, preference: 'auto', playerTier: 'B1', scenario: store, otherCodexWords: 0 });
    expect(d.mode).toBe('support');
    expect(d.freeHints).toBe(3);
    expect(d.reasons.length).toBeGreaterThan(0);
  });

  it('raises a strong player to Challenge with native-speed NPCs and a Codex goal', () => {
    const strong = session({ score: 92, questionAccuracy: 1, hintsPerStep: 0, codexReused: 2 });
    const profile = skillProfile([strong, strong, strong]);
    const d = difficultyFor({ profile, preference: 'auto', playerTier: 'B1', scenario: store, otherCodexWords: 5 });
    expect(d.mode).toBe('challenge');
    expect(d.npcStyle).toBe('advanced');
    expect(d.rewardMultiplier).toBeGreaterThan(1);
    expect(d.extraObjectives.map((o) => o.kind)).toContain('codex');
  });

  it('does not push Challenge on scenarios far above the player', () => {
    const strong = session({ score: 92, questionAccuracy: 1, hintsPerStep: 0 });
    const d = difficultyFor({ profile: skillProfile([strong, strong]), preference: 'auto', playerTier: 'B1', scenario: summit, otherCodexWords: 0 });
    expect(d.mode).toBe('standard');
  });

  it('respects a manual preference', () => {
    const d = difficultyFor({ profile: skillProfile([]), preference: 'challenge', playerTier: 'B1', scenario: store, otherCodexWords: 0 });
    expect(d.mode).toBe('challenge');
    expect(d.auto).toBe(false);
  });

  it('applies the Challenge pass bar to thin replies', () => {
    const thin = evaluateTurn({ scenario: store, step: store.steps[0], input: 'Hi, oat milk?' });
    expect(thin.passed).toBe(true);
    const barred = applyPassBar(thin, { passScore: 45 });
    expect(barred.passed).toBe(thin.score >= 45);
    if (!barred.passed) expect(barred.missed[0].kind).toBe('challenge');
  });

  it('uses the advanced NPC lines when asked', () => {
    const s = createSession(store, 'Juan', 'advanced');
    expect(s.messages[0].text).toBe(store.steps[0].npcAdvanced);
  });

  it('detects Codex words reused from other scenarios', () => {
    const step = SCENARIOS_BY_ID['airport-immigration'].steps[2];
    const e = evaluateTurn({
      scenario: SCENARIOS_BY_ID['airport-immigration'],
      step,
      input: 'Of course — could you double-check the booking confirmation on my phone?',
      context: {
        playerName: 'Juan',
        playerTier: 'B1',
        mode: 'standard',
        npcStyle: 'base',
        codexIds: ['double-check', 'aisle'],
        history: [],
        nextLine: null,
      },
    });
    expect(e.codexReused).toEqual(['double-check']);
  });
});

describe('daily challenges', () => {
  it('are stable for a day and scale with the tier', () => {
    expect(generateChallenges(3, 0, false)).toEqual(generateChallenges(3, 0, false));
    expect(generateChallenges(3, 0, true)).toHaveLength(2);
    expect(generateChallenges(3, 3, true)).toHaveLength(3);
    expect(generateChallenges(3, 3, true)[0].coins).toBeGreaterThan(generateChallenges(3, 0, true)[0].coins);
  });

  it('never offers Codex challenges before the Codex has anything', () => {
    for (let day = 1; day < 40; day++) {
      const kinds = generateChallenges(day, 1, false).map((c) => c.kind);
      expect(kinds).not.toContain('codex-reuse');
      expect(kinds).not.toContain('review');
    }
  });

  it('progress from encounters and reviews', () => {
    const metrics: EncounterMetrics = { questions: 5, indirect: 3, firstTry: 5, codexReused: 2, hintsUsed: 0, stars: 3, levelGap: 1 };
    let found = false;
    for (let day = 1; day < 30 && !found; day++) {
      const challenges = generateChallenges(day, 2, true);
      const after = applyEncounter(challenges, metrics);
      const review = applyReview(after, 0.9);
      found = review.every((c) => c.done || c.kind === 'review');
      for (const c of review) expect(c.progress).toBeLessThanOrEqual(c.target);
    }
    expect(found).toBe(true);
  });
});

function codexWith(day: number): Codex {
  const summary = summarizeEncounter(store, [], 0, false, 'Juan');
  const vocabulary = Object.fromEntries(
    summary.lexicon.map(({ seed }) => [
      seed.id,
      { id: seed.id, term: seed.term, meaning: seed.meaning, meaningEs: seed.meaningEs, example: seed.example, tier: 'B1' as const, sourceScenarioId: 'corner-store', addedOnDay: day, timesUsed: 0, srs: newSrs(day) },
    ]),
  );
  const questions = Object.fromEntries(
    summary.patterns.map(({ seed }) => [
      seed.id,
      { id: seed.id, pattern: seed.pattern, type: seed.type, use: seed.use, useEs: seed.useEs, example: seed.example, tier: 'B1' as const, sourceScenarioId: 'corner-store', addedOnDay: day, timesUsed: 0, srs: newSrs(day) },
    ]),
  );
  return { vocabulary, questions };
}

describe('spaced review', () => {
  it('moves items through Leitner boxes', () => {
    let srs = newSrs(1);
    srs = nextSrs(srs, true, 1);
    expect(srs).toMatchObject({ box: 1, due: 2 });
    srs = nextSrs(srs, true, 2);
    expect(srs).toMatchObject({ box: 2, due: 4 });
    srs = nextSrs(srs, false, 4);
    expect(srs).toMatchObject({ box: 1, due: 5, reviews: 3, correct: 2 });
  });

  it('builds a review from due items, with valid exercises', () => {
    const codex = codexWith(1);
    expect(dueEntries(codex, 1).length).toBe(15);
    const plan = buildReview(codex, 1);
    expect(plan.extraPractice).toBe(false);
    expect(plan.exercises).toHaveLength(8);
    for (const ex of plan.exercises) {
      if (ex.kind === 'choice') {
        expect(new Set(ex.options).size).toBe(ex.options.length);
        expect(ex.options[ex.answer]).toBeTruthy();
      }
    }
  });

  it('falls back to extra practice when nothing is due', () => {
    const codex = codexWith(1);
    for (const v of Object.values(codex.vocabulary)) v.srs = { ...v.srs, due: 99 };
    for (const q of Object.values(codex.questions)) q.srs = { ...q.srs, due: 99 };
    const plan = buildReview(codex, 2);
    expect(plan.extraPractice).toBe(true);
    expect(plan.exercises.length).toBe(5);
  });

  it('uses gap-fill, Spanish recall and pattern production for known items', () => {
    const codex = codexWith(1);
    codex.vocabulary['double-check'].srs = { box: 2, due: 1, reviews: 2, correct: 2 };
    codex.vocabulary.aisle.srs = { box: 3, due: 1, reviews: 3, correct: 3 };
    codex.questions['do-you-take'].srs = { box: 2, due: 1, reviews: 2, correct: 2 };
    const only: Codex = {
      vocabulary: { 'double-check': codex.vocabulary['double-check'], aisle: codex.vocabulary.aisle },
      questions: { 'do-you-take': codex.questions['do-you-take'] },
    };
    const plan = buildReview(only, 1);
    const gap = plan.exercises.find((e) => e.entryId === 'double-check');
    const recall = plan.exercises.find((e) => e.entryId === 'aisle');
    const produce = plan.exercises.find((e) => e.entryId === 'do-you-take');
    expect(gap?.kind).toBe('type');
    if (gap?.kind === 'type') {
      expect(gap.sentence).toContain('_____');
      expect(gradeTyped(gap, 'double-checking')).toBe(true);
      expect(gradeTyped(gap, 'banana')).toBe(false);
    }
    expect(recall?.kind).toBe('type');
    if (recall?.kind === 'type') expect(gradeTyped(recall, 'Aisle')).toBe(true);
    expect(produce?.kind).toBe('produce');
    if (produce?.kind === 'produce') {
      expect(gradeProduce(produce, 'Do you take credit cards here?').ok).toBe(true);
      expect(gradeProduce(produce, 'I like credit cards a lot.').ok).toBe(false);
    }
  });

  it('pays full rewards once per day', () => {
    const results = [true, true, false].map((correct, i) => ({ entryId: String(i), entryType: 'word' as const, correct }));
    const first = reviewReward(results, false);
    const again = reviewReward(results, true);
    expect(first.coins).toBe(8);
    expect(again.coins).toBeLessThan(first.coins);
  });
});

describe('encounter metrics', () => {
  it('measure question accuracy, Codex reuse and hints for the skill profile', () => {
    let s = createSession(store, 'Juan');
    for (const step of store.steps) {
      const text = step.ladder.c2;
      s = sessionReducer(s, { type: 'SUBMIT', text });
      s = sessionReducer(s, { type: 'EVALUATED', text, evaluation: evaluateTurn({ scenario: store, step, input: text }) });
    }
    const summary = summarizeEncounter(store, s.turns, 1, false, 'Juan', { mode: 'challenge', rewardMultiplier: 1.25 });
    expect(summary.session.questionAccuracy).toBeGreaterThan(0.6);
    expect(summary.session.hintsPerStep).toBeCloseTo(0.2);
    expect(summary.session.mode).toBe('challenge');
    expect(summary.metrics.firstTry).toBe(store.steps.length);
    expect(summary.reward.multiplier).toBe(1.25);
  });
});
