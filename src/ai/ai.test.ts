import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENARIOS_BY_ID } from '../data/scenarios';
import { evaluateTurn, type TurnRequest } from '../engine/evaluate';
import { buildTurnPrompt, mergeAiTurn, parseAiReply } from './prompt';

const mocks = vi.hoisted(() => ({ requestTurn: vi.fn(), classify: vi.fn() }));

vi.mock('./claude', () => {
  class UnusableReplyError extends Error {
    constructor(readonly kind: 'refusal' | 'invalid') {
      super(kind);
    }
  }
  return {
    UnusableReplyError,
    requestTurn: mocks.requestTurn,
    classifyError: (err: unknown) => (err instanceof UnusableReplyError ? err.kind : mocks.classify(err)),
    isAbort: () => false,
  };
});

const { createAiEngine, createEngine, offlineCoach } = await import('../engine');

const scenario = SCENARIOS_BY_ID['corner-store'];
const request = (input: string): TurnRequest => ({
  scenario,
  step: scenario.steps[0],
  input,
  context: {
    playerName: 'Juan',
    playerTier: 'B1',
    mode: 'standard',
    npcStyle: 'base',
    codexIds: [],
    history: [{ from: 'npc', text: scenario.steps[0].npc }],
    nextLine: scenario.steps[1].npc,
  },
});

const aiJson = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    understood: true,
    npc_reply: "Sure — it's in aisle four, right by the cereal.",
    better: 'Could you tell me where the oat milk is?',
    native: 'Any idea where you keep the oat milk?',
    note: 'Nice! An indirect question sounds even more polite.',
    ...over,
  });

describe('prompt', () => {
  it('includes the task, history, reply and next scripted line', () => {
    const req = request('Where is oat milk?');
    const prompt = buildTurnPrompt(req, evaluateTurn(req));
    expect(prompt).toContain(scenario.steps[0].task.en);
    expect(prompt).toContain('<reply>\nWhere is oat milk?\n</reply>');
    expect(prompt).toContain(scenario.steps[1].npc);
    expect(prompt).toContain('Sam: Hi there!');
  });
});

describe('parseAiReply', () => {
  it('accepts valid JSON and rejects junk', () => {
    expect(parseAiReply(aiJson())?.understood).toBe(true);
    expect(parseAiReply('not json')).toBeNull();
    expect(parseAiReply(JSON.stringify({ understood: 'yes', npc_reply: 'hi' }))).toBeNull();
    expect(parseAiReply(aiJson({ npc_reply: '' }))).toBeNull();
  });
});

describe('mergeAiTurn', () => {
  it('lets the AI accept a correct answer the rules missed', () => {
    const offline = evaluateTurn(request('I am searching the drink made from oats, you have it?'));
    expect(offline.passed).toBe(false);
    const merged = mergeAiTurn(offline, parseAiReply(aiJson())!);
    expect(merged.passed).toBe(true);
    expect(merged.score).toBeGreaterThanOrEqual(60);
    expect(merged.source).toBe('ai');
    expect(merged.npcReply).toContain('aisle four');
  });

  it('lets the AI reject keyword-stuffed nonsense', () => {
    const offline = evaluateTurn(request('oat milk oat milk?'));
    expect(offline.passed).toBe(true);
    const merged = mergeAiTurn(offline, parseAiReply(aiJson({ understood: false, npc_reply: 'Sorry, what do you need?' }))!);
    expect(merged.passed).toBe(false);
    expect(merged.missed[0].kind).toBe('ai');
  });
});

describe('AI engine', () => {
  beforeEach(() => {
    mocks.requestTurn.mockReset();
    mocks.classify.mockReset();
  });

  it('uses the offline coach without a key', () => {
    expect(createEngine({ enabled: true, model: 'claude-opus-5-5' }, '')).toBe(offlineCoach);
    expect(createEngine({ enabled: false, model: 'claude-opus-5-5' }, 'sk-test')).toBe(offlineCoach);
  });

  it('merges a successful AI reply', async () => {
    mocks.requestTurn.mockResolvedValue(aiJson());
    const engine = createAiEngine('sk-test', 'claude-opus-5-5');
    const e = await engine.evaluateTurn(request('Excuse me, could you tell me where the oat milk is?'));
    expect(e.source).toBe('ai');
    expect(e.ai?.native).toContain('Any idea');
    expect(mocks.requestTurn).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'sk-test', model: 'claude-opus-5-5' }));
  });

  it('falls back to the offline coach and stops after an auth error', async () => {
    mocks.requestTurn.mockRejectedValue(new Error('401'));
    mocks.classify.mockReturnValue('auth');
    const engine = createAiEngine('sk-bad', 'claude-haiku-5-5');
    const first = await engine.evaluateTurn(request('Could you tell me where the oat milk is?'));
    expect(first.source).toBe('offline');
    expect(first.aiError).toBe('auth');
    expect(first.passed).toBe(true);
    const second = await engine.evaluateTurn(request('Could you tell me where the oat milk is?'));
    expect(second.aiError).toBeUndefined();
    expect(mocks.requestTurn).toHaveBeenCalledTimes(1);
  });

  it('treats an unusable reply as a soft failure', async () => {
    mocks.requestTurn.mockResolvedValue('{"oops": true}');
    const engine = createAiEngine('sk-test', 'claude-sonnet-5-5');
    const e = await engine.evaluateTurn(request('Could you tell me where the oat milk is?'));
    expect(e.aiError).toBe('invalid');
    expect(e.source).toBe('offline');
  });

  it('returns the offline result silently once the encounter is closed', async () => {
    const engine = createAiEngine('sk-test', 'claude-opus-5-5');
    const controller = new AbortController();
    controller.abort();
    const e = await engine.evaluateTurn(request('Could you tell me where the oat milk is?'), controller.signal);
    expect(e.aiError).toBeUndefined();
    expect(mocks.requestTurn).not.toHaveBeenCalled();
  });
});
