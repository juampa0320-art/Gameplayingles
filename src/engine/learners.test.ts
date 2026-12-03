// Realistic B1-style replies: the coach should be forgiving about passing,
// but still spot (and explain) the typical mistakes.
import { describe, expect, it } from 'vitest';
import { SCENARIOS_BY_ID } from '../data/scenarios';
import type { ScenarioId } from '../types/scenario';
import { evaluateTurn } from './evaluate';

type Case = [ScenarioId, number, string, boolean, string?];

const CASES: Case[] = [
  ['corner-store', 0, 'Hi, where can I find oat milk?', true],
  ['corner-store', 0, 'Do you know where is the oat milk?', true, 'Do you know where the oat milk is?'],
  ['corner-store', 0, 'Excuse me, where I can find the oat milk?', true, 'Excuse me, where can I find the oat milk?'],
  ['corner-store', 1, 'When you will have more?', true, 'When will you have more?'],
  ['corner-store', 2, 'Give me 200 grams of turkey and one bread please', true, 'Could I have 200 grams of turkey and a loaf of bread please?'],
  ['corner-store', 3, 'Excuse me, the milk is on offer but the price is different', true],
  ['corner-store', 4, 'No thank you. Can I pay with card?', true],
  ['airport-immigration', 0, 'I am here for a conference of nutrition', true],
  ['airport-immigration', 1, 'I will stay two weeks in a hotel', true],
  ['airport-immigration', 2, 'Yes I have it in my phone, do you want to see it?', true],
  ['airport-immigration', 3, 'Yes, I have coffee and chocolates for my family. I need to declare it?', true, 'Yes, I have coffee and chocolates for my family. Do I need to declare it?'],
  ['airport-immigration', 4, 'Yes it is my first time. How can I go to the city center?', true],
  ['apartment-negotiation', 0, "Hello, the heating is not working since Monday and it's very cold", true, "Hello, the heating has not been working since Monday and it's freezing."],
  ['apartment-negotiation', 1, 'I understand but two weeks is too much time', true],
  ['apartment-negotiation', 1, 'No way, that is ridiculous', false],
  ['apartment-negotiation', 2, 'Is possible to call another technician more fast?', true, 'Is it possible to call another technician faster?'],
  ['apartment-negotiation', 3, 'OK, but you give me a heater while the heating is broken?', false],
  ['apartment-negotiation', 4, 'Deal! Can you send me an email to confirm?', true],
  ['networking-curveball', 0, 'Nice to meet you, I am Juan and I work in nutrition. What projects are you working on now?', true],
  ['networking-curveball', 1, 'We have a project in schools to improve kids nutrition, so far the results are good but it is early days.', true],
  ['networking-curveball', 2, 'You are right, but our project is different because we work with the families', true],
  ['networking-curveball', 3, 'We need funding and partners. What do you look for in a partner?', true],
  ['networking-curveball', 4, 'Thank you, can I have your email to talk next week?', true],
];

describe('learner replies', () => {
  it.each(CASES)('%s #%i: %s', (id, stepIndex, input, passes, polished) => {
    const scenario = SCENARIOS_BY_ID[id];
    const e = evaluateTurn({ scenario, step: scenario.steps[stepIndex], input });
    expect(e.passed, JSON.stringify(e.missed)).toBe(passes);
    if (polished) expect(e.polish.text).toBe(polished);
  });
});
