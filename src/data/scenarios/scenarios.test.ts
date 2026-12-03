// Content integrity: every scenario must be completable, and its own model
// answers must be recognised as strong by the offline coach.
import { describe, expect, it } from 'vitest';
import { SCENARIOS } from './index';
import { evaluateTurn } from '../../engine/evaluate';
import { createSession, sessionReducer } from '../../engine/session';
import { summarizeEncounter } from '../../engine/summary';
import { findPhrase, interpolate, normalize, tokenize } from '../../engine/text';

const NAME = 'Juan';

describe.each(SCENARIOS.map((s) => [s.id, s] as const))('%s', (_id, scenario) => {
  it('has consistent ids and references', () => {
    const lexiconIds = new Set(scenario.lexicon.map((l) => l.id));
    expect(lexiconIds.size).toBe(scenario.lexicon.length);
    expect(new Set(scenario.patterns.map((p) => p.id)).size).toBe(scenario.patterns.length);
    expect(new Set(scenario.steps.map((s) => s.id)).size).toBe(scenario.steps.length);
    for (const step of scenario.steps) for (const t of step.targets) expect(lexiconIds, `${step.id} → ${t}`).toContain(t);
  });

  it('detects every lexicon item and pattern in its own example', () => {
    for (const l of scenario.lexicon) expect(findPhrase(tokenize(l.example), l.forms), l.id).not.toBeNull();
    for (const p of scenario.patterns) {
      const hit = p.detect?.test(normalize(p.example)) || (p.forms && findPhrase(tokenize(p.example), p.forms));
      expect(hit, p.id).toBeTruthy();
    }
  });

  describe.each(scenario.steps.map((s) => [s.id, s] as const))('step %s', (_stepId, step) => {
    const run = (input: string) => evaluateTurn({ scenario, step, input: interpolate(input, NAME) });

    it('accepts the B2 model answer', () => {
      const e = run(step.ladder.b2);
      expect(e.passed, JSON.stringify(e.missed)).toBe(true);
      expect(e.score).toBeGreaterThanOrEqual(60);
    });

    it('rates the C2 model answer highly', () => {
      const e = run(step.ladder.c2);
      expect(e.passed, JSON.stringify(e.missed)).toBe(true);
      expect(e.score, JSON.stringify(e.missed)).toBeGreaterThanOrEqual(80);
    });

    it('finds no grammar errors in the model answers', () => {
      for (const answer of [step.ladder.b2, step.ladder.c2]) {
        const grammar = run(answer).polish.changes.filter((c) => c.kind === 'grammar');
        expect(grammar, answer).toEqual([]);
      }
    });
  });

  it('earns 3 stars and every objective with C2-level replies', () => {
    let s = createSession(scenario, NAME);
    for (const step of scenario.steps) {
      const text = interpolate(step.ladder.c2, NAME);
      s = sessionReducer(s, { type: 'SUBMIT', text });
      s = sessionReducer(s, { type: 'EVALUATED', text, evaluation: evaluateTurn({ scenario, step, input: text }) });
    }
    expect(s.status).toBe('done');
    const summary = summarizeEncounter(scenario, s.turns, 0, false, NAME);
    const missing = summary.objectives.filter((o) => !o.done).map((o) => `${o.objective.label} (${o.progress})`);
    expect(missing).toEqual([]);
    expect(summary.stars).toBe(3);
  });
});
