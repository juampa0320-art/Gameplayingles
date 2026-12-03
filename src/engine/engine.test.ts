import { describe, expect, it } from 'vitest';
import { cornerStore } from '../data/scenarios/cornerStore';
import { analyzeQuestions } from './questions';
import { detectLanguage } from './language';
import { polish } from './polish';
import { hasPhrase, normalize, tokenize } from './text';
import { evaluateTurn } from './evaluate';
import { ATTEMPTS_BEFORE_EXAMPLE, createSession, sessionReducer, type Session } from './session';
import { computeReward, FREE_HINTS, summarizeEncounter } from './summary';

describe('text', () => {
  it('normalizes contractions, accents and punctuation', () => {
    expect(normalize("I'm sure it's fine!")).toBe('i am sure it is fine');
    expect(normalize("The heating's been off")).toBe('the heating has been off');
    expect(normalize('Café — please?')).toBe('cafe please');
  });

  it('matches phrases forgivingly', () => {
    expect(hasPhrase(tokenize('Would you mind double-checking?'), 'double check')).toBe(true);
    expect(hasPhrase(tokenize('a medical conferense'), 'conference')).toBe(true);
    expect(hasPhrase(tokenize('a warm cardigan'), 'card')).toBe(false);
    expect(hasPhrase(tokenize('it was restocked'), 'restock')).toBe(true);
  });
});

describe('question analysis', () => {
  const types = (s: string) => analyzeQuestions(s).types;

  it('detects indirect questions and polite requests', () => {
    expect(types('Excuse me, could you tell me where the oat milk is?')).toEqual(
      expect.arrayContaining(['indirect', 'polite-request']),
    );
    expect(types('I was wondering if you could help me')).toContain('indirect');
    expect(types('Any idea which aisle it is in?')).toContain('indirect');
  });

  it('detects questions without a question mark', () => {
    expect(analyzeQuestions('Where is the oat milk').isQuestion).toBe(true);
    expect(types('Do you take card.')).toContain('yesno');
  });

  it('does not treat statements as questions', () => {
    expect(analyzeQuestions('When I arrived, I was tired.').isQuestion).toBe(false);
    expect(analyzeQuestions("That's fine, as long as I get a heater.").isQuestion).toBe(false);
  });

  it('recognizes clarifying, follow-up and tag questions', () => {
    expect(types('Just to confirm, could you put it in writing?')).toContain('clarifying');
    expect(types('What drew you to partnerships?')).toContain('follow-up');
    expect(types("It's lovely, isn't it?")).toContain('tag');
  });
});

describe('language detection', () => {
  it('spots Spanish replies', () => {
    expect(detectLanguage('¿Dónde está la leche de avena?')).toBe('es');
    expect(detectLanguage('Donde esta la leche por favor')).toBe('es');
    expect(detectLanguage('Gracias')).toBe('es');
  });

  it('keeps English replies with a Spanish word or two', () => {
    expect(detectLanguage('Where is the oat milk?')).toBe('en');
    expect(detectLanguage("I'd like a coffee, por favor")).toBe('en');
  });
});

describe('polish', () => {
  const fix = (s: string, register: 'casual' | 'neutral' | 'formal' = 'neutral') => polish(s, register).text;

  it('fixes common Spanish → English transfer errors', () => {
    expect(fix('The heating is broken since three days.')).toBe('The heating has been broken for three days.');
    expect(fix('When you have more?')).toBe('When do you have more?');
    expect(fix('How I go to downtown?')).toBe('How do I go downtown?');
    expect(fix('I am nutritionist')).toBe("I'm a nutritionist.");
    expect(fix('Is possible to pay by card?')).toBe('Is it possible to pay by card?');
    expect(fix('I have a doubt about the price')).toBe('I have a question about the price.');
    expect(fix("I didn't went to the meeting")).toBe("I didn't go to the meeting.");
    expect(fix('I have ticket in my phone.')).toBe('I have ticket on my phone.');
    expect(fix('I have 30 years.')).toBe("I'm 30.");
  });

  it('improves style and register', () => {
    expect(fix('I want 200 grams turkey')).toContain("I'd like");
    expect(fix('Can you call other technician?')).toBe('Could you call another technician?');
    expect(fix('yeah thanks', 'formal')).toBe('Yes thank you.');
  });

  it('leaves correct English alone', () => {
    for (const s of [
      'Could you ask the other technician?',
      'I have 3 years of experience in nutrition.',
      "I've been working on this project since Monday.",
      'When you have time, could you call me?',
    ]) {
      expect(polish(s, 'neutral').changes).toEqual([]);
    }
  });
});

describe('evaluateTurn', () => {
  const step = cornerStore.steps[0];

  it('rewards a strong indirect question', () => {
    const e = evaluateTurn({ scenario: cornerStore, step, input: 'Excuse me, could you tell me which aisle the oat milk is in?' });
    expect(e.passed).toBe(true);
    expect(e.rating).toBe('great');
    expect(e.lexiconUsed).toContain('aisle');
  });

  it('asks to retry when the reply misses the point', () => {
    const e = evaluateTurn({ scenario: cornerStore, step, input: 'Hello, nice weather today.' });
    expect(e.passed).toBe(false);
    expect(e.missed[0].tip).toBeTruthy();
  });

  it('flags Spanish', () => {
    const e = evaluateTurn({ scenario: cornerStore, step, input: '¿Dónde está la leche de avena?' });
    expect(e.language).toBe('es');
    expect(e.passed).toBe(false);
  });
});

describe('session', () => {
  const evaluateAndApply = (s: Session, text: string) => {
    const submitted = sessionReducer(s, { type: 'SUBMIT', text });
    const evaluation = evaluateTurn({ scenario: cornerStore, step: cornerStore.steps[s.stepIndex], input: text });
    return sessionReducer(submitted, { type: 'EVALUATED', text, evaluation });
  };

  it('advances on a good reply and retries on a bad one', () => {
    let s = createSession(cornerStore, 'Juan');
    s = evaluateAndApply(s, 'Nice weather.');
    expect(s.stepIndex).toBe(0);
    expect(s.attempts).toBe(1);
    s = evaluateAndApply(s, 'Could you tell me where the oat milk is?');
    expect(s.stepIndex).toBe(1);
    expect(s.turns).toHaveLength(1);
  });

  it('offers the example after repeated misses', () => {
    let s = createSession(cornerStore, 'Juan');
    for (let i = 0; i < ATTEMPTS_BEFORE_EXAMPLE; i++) s = evaluateAndApply(s, 'Hello there, milk.');
    // "milk" is relevant but it is not a question, so the step is not passed.
    expect(s.attempts).toBe(ATTEMPTS_BEFORE_EXAMPLE);
    s = sessionReducer(s, { type: 'SKIP_WITH_EXAMPLE' });
    expect(s.stepIndex).toBe(1);
    expect(s.turns[0].skipped).toBe(true);
    expect(s.turns[0].evaluation.score).toBeLessThanOrEqual(40);
  });

  it('counts hints, capped per step', () => {
    let s = createSession(cornerStore, 'Juan');
    for (let i = 0; i < 4; i++) s = sessionReducer(s, { type: 'REVEAL_HINT' });
    expect(s.hintLevel).toBe(2);
    expect(s.hintsUsed).toBe(2);
  });
});

describe('rewards', () => {
  it('only penalizes hints beyond the free ones, and only the bonus', () => {
    const full = computeReward(cornerStore, 1, FREE_HINTS, false);
    const extra = computeReward(cornerStore, 1, FREE_HINTS + 2, false);
    expect(full.hintPenalty).toBe(0);
    expect(extra.hintPenalty).toBeGreaterThan(0);
    expect(extra.coins).toBeGreaterThanOrEqual(cornerStore.reward.coins);
    expect(extra.xp).toBe(full.xp);
  });

  it('pays reduced rewards for same-day practice', () => {
    const normal = computeReward(cornerStore, 1, 0, false);
    const practice = computeReward(cornerStore, 1, 0, true);
    expect(practice.coins).toBeLessThan(normal.coins);
    expect(practice.xp).toBeLessThan(normal.xp);
  });

  it('summarizes an empty run safely', () => {
    const summary = summarizeEncounter(cornerStore, [], 0, false, 'Juan');
    expect(summary.stars).toBe(1);
    expect(summary.strengths.length).toBeGreaterThan(0);
  });
});
