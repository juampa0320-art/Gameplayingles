import { describe, expect, it } from 'vitest';
import type { GameState } from '../types/game';
import { compareSpeech } from '../speech/compare';
import { buildDrill, drillReward, DRILL_SIZE, PASS_MARK } from './practice';
import { applyDrill, generateChallenges } from './challenges';
import { tokenize } from './text';
import { chatMessages, chatSystemPrompt, countsForReward, parseChatReply, PERSONAS, CHAT_DAILY_CAP } from '../ai/chat';
import { createInitialState } from '../store/initialState';
import { chatRewardedToday, chatWordId, gameReducer } from '../store/gameReducer';
import { sanitize } from '../store/storage';

const named = (): GameState => {
  const s = createInitialState();
  return { ...s, player: { ...s.player, name: 'Juan' } };
};

describe('compareSpeech (dictation & shadowing scoring)', () => {
  it('scores a perfect match as 100%', () => {
    const c = compareSpeech('Could you tell me where the milk is?', 'could you tell me where the milk is');
    expect(c.accuracy).toBe(1);
    expect(c.words.every((w) => w.status === 'ok')).toBe(true);
    expect(c.extra).toEqual([]);
  });

  it('marks missed words and keeps them in order', () => {
    const c = compareSpeech('I would like a cup of coffee', 'I like a cup coffee');
    expect(c.words.map((w) => w.status)).toEqual(['ok', 'missed', 'ok', 'ok', 'ok', 'missed', 'ok']);
    expect(c.accuracy).toBeCloseTo(5 / 7);
  });

  it('gives partial credit for small mis-hearings and typos', () => {
    const c = compareSpeech('The apartment is available tomorrow', 'the apartmen is availible tomorrow');
    expect(c.words.filter((w) => w.status === 'close').length).toBe(2);
    expect(c.accuracy).toBeGreaterThan(PASS_MARK.listening);
    expect(c.accuracy).toBeLessThan(1);
  });

  it('treats contractions and digits like their spelled-out forms', () => {
    expect(compareSpeech("I'm staying for two weeks", 'I am staying for 2 weeks').accuracy).toBe(1);
  });

  it('collects extra words the player added', () => {
    const c = compareSpeech('Thank you so much', 'thank you very so much');
    expect(c.accuracy).toBe(1);
    expect(c.extra).toEqual(['very']);
  });

  it('handles empty input safely', () => {
    expect(compareSpeech('Hello there', '').accuracy).toBe(0);
    expect(compareSpeech('', 'hello').accuracy).toBe(0);
  });
});

describe('Lab drills', () => {
  const codex = createInitialState().codex;

  it('builds a full, deterministic drill for each kind', () => {
    for (const kind of ['listening', 'speaking'] as const) {
      const a = buildDrill(kind, 'B1', codex, 'Juan', 12);
      const b = buildDrill(kind, 'B1', codex, 'Juan', 12);
      expect(a).toHaveLength(DRILL_SIZE[kind]);
      expect(a).toEqual(b);
      expect(new Set(a.map((i) => i.text)).size).toBe(a.length);
    }
  });

  it('has a full drill at every level for both kinds', () => {
    for (const tier of ['B1', 'B1+/B2', 'B2+', 'C1', 'C2'] as const) {
      for (const kind of ['listening', 'speaking'] as const) {
        for (let seed = 0; seed < 5; seed++) expect(buildDrill(kind, tier, codex, 'Juan', seed)).toHaveLength(DRILL_SIZE[kind]);
      }
    }
  });

  it('keeps sentences short at B1 and longer ones for advanced players', () => {
    const b1 = buildDrill('listening', 'B1', codex, 'Juan', 3);
    expect(Math.max(...b1.map((i) => tokenize(i.text).length))).toBeLessThanOrEqual(12);
    const c2 = Array.from({ length: 8 }, (_, s) => buildDrill('listening', 'C2', codex, 'Juan', s)).flat();
    expect(Math.max(...c2.map((i) => tokenize(i.text).length))).toBeGreaterThan(12);
  });

  it('fills in the player name and never leaks template tokens', () => {
    const all = Array.from({ length: 10 }, (_, s) => buildDrill('speaking', 'C1', codex, 'Juan', s)).flat();
    expect(all.some((i) => /\{|\}/.test(i.text))).toBe(false);
  });

  it('mixes Codex examples into the drill', () => {
    let state = named();
    state = gameReducer(state, {
      type: 'SAVE_WORD',
      word: { term: 'catch up', meaning: 'talk after time apart', meaningEs: 'ponerse al día', example: 'We should catch up over coffee soon.' },
    });
    const drill = buildDrill('listening', 'B1', state.codex, 'Juan', 5);
    expect(drill.some((i) => i.source === 'Your Codex')).toBe(true);
  });

  it('pays full rewards once a day and less for repeats', () => {
    expect(drillReward('listening', 6, 6, false)).toEqual({ coins: 34, xp: 46, perfect: true });
    expect(drillReward('speaking', 3, 5, false)).toEqual({ coins: 15, xp: 24, perfect: false });
    const repeat = drillReward('speaking', 3, 5, true);
    expect(repeat.coins).toBeLessThan(15);
    expect(repeat.xp).toBeLessThan(24);
  });
});

describe('Lab challenge', () => {
  it('appears in the rotation and completes at the accuracy bar', () => {
    const days = Array.from({ length: 40 }, (_, d) => generateChallenges(d + 1, 1, true));
    const lab = days.flat().find((c) => c.kind === 'lab');
    expect(lab).toBeDefined();
    expect(applyDrill([lab!], 0.79)[0].done).toBe(false);
    expect(applyDrill([lab!], 0.8)[0].done).toBe(true);
    const c1 = Array.from({ length: 40 }, (_, d) => generateChallenges(d + 1, 3, true)).flat().find((c) => c.kind === 'lab');
    expect(c1?.param).toBe(90);
  });
});

describe('store: drills, chat and saved words', () => {
  it('rewards a drill and only pays full rewards the first time each day', () => {
    let s = named();
    s = { ...s, daily: { day: 1, challenges: [] } };
    s = gameReducer(s, { type: 'COMPLETE_DRILL', drill: { kind: 'listening', passed: 6, total: 6, accuracy: 1 } });
    expect(s.player.coins).toBe(120 + 34);
    expect(s.player.xp).toBe(46);
    expect(s.practice.listeningDay).toBe(1);
    expect(s.stats.drillsCompleted).toBe(1);
    const before = s.player.coins;
    s = gameReducer(s, { type: 'COMPLETE_DRILL', drill: { kind: 'listening', passed: 6, total: 6, accuracy: 1 } });
    expect(s.player.coins - before).toBe(drillReward('listening', 6, 6, true).coins);
    // Speaking still pays in full the same day.
    const beforeSpeak = s.player.coins;
    s = gameReducer(s, { type: 'COMPLETE_DRILL', drill: { kind: 'speaking', passed: 1, total: 5, accuracy: 0.4 } });
    expect(s.player.coins - beforeSpeak).toBe(5);
  });

  it('completes the Lab challenge from a drill', () => {
    let s = named();
    const lab = { id: '1-lab', kind: 'lab' as const, label: 'lab', target: 1, progress: 0, param: 80, coins: 25, xp: 30, done: false };
    s = { ...s, daily: { day: 1, challenges: [lab] } };
    s = gameReducer(s, { type: 'COMPLETE_DRILL', drill: { kind: 'speaking', passed: 4, total: 5, accuracy: 0.86 } });
    expect(s.daily.challenges[0].done).toBe(true);
    expect(s.player.coins).toBe(120 + 20 + 25);
  });

  it('rewards real chat messages up to the daily cap', () => {
    let s = named();
    s = gameReducer(s, { type: 'CHAT_MESSAGE', text: 'ok' });
    expect(s.player.xp).toBe(0);
    expect(s.stats.chatMessages).toBe(1);
    for (let i = 0; i < CHAT_DAILY_CAP + 3; i++) {
      s = gameReducer(s, { type: 'CHAT_MESSAGE', text: 'I usually cook pasta on Sundays' });
    }
    expect(chatRewardedToday(s)).toBe(CHAT_DAILY_CAP);
    expect(s.player.xp).toBe(CHAT_DAILY_CAP * 6);
    s = gameReducer(s, { type: 'END_DAY' });
    expect(chatRewardedToday(s)).toBe(0);
  });

  it('saves chat words to the Codex once, due for review', () => {
    let s = named();
    const word = { term: 'Swamped', meaning: 'very busy', meaningEs: 'muy ocupado', example: "I'm swamped this week." };
    s = gameReducer(s, { type: 'SAVE_WORD', word });
    const entry = s.codex.vocabulary[chatWordId('Swamped')];
    expect(entry).toMatchObject({ term: 'Swamped', sourceScenarioId: 'free-chat', tier: 'B1', timesUsed: 0 });
    expect(entry.srs.due).toBe(1);
    const again = gameReducer(s, { type: 'SAVE_WORD', word: { ...word, term: 'swamped' } });
    expect(again).toBe(s);
  });

  it('migrates a v3 save to v4 with empty practice records', () => {
    const v3 = { ...named(), version: 3 } as Record<string, unknown>;
    delete v3.practice;
    const s = sanitize(v3);
    expect(s.practice).toEqual({ listeningDay: 0, speakingDay: 0, chatDay: 0, chatRewardedToday: 0 });
    expect(s.stats.drillsCompleted).toBe(0);
    expect(s.stats.chatMessages).toBe(0);
    const round = sanitize(JSON.parse(JSON.stringify(gameReducer(named(), { type: 'CHAT_MESSAGE', text: 'This is my first message' }))));
    expect(round.practice.chatRewardedToday).toBe(1);
  });
});

describe('free chat AI layer', () => {
  it('writes a level-aware, in-character system prompt', () => {
    const p = chatSystemPrompt(PERSONAS[3], 'Juan', 'B1', 'Public health');
    expect(p).toContain('You are Dr. Sam Okafor, a sports nutritionist in Toronto.');
    expect(p).toContain('Juan');
    expect(p).toContain('Public health');
    expect(p).toMatch(/short sentences/);
    expect(chatSystemPrompt(PERSONAS[0], 'Juan', 'C2', 'Food')).toMatch(/native-speaker friend/);
  });

  it('builds alternating messages starting with the opening instruction', () => {
    const msgs = chatMessages(
      [
        { from: 'partner', text: 'Hi! I am Maya.' },
        { from: 'player', text: 'Hello Maya' },
        { from: 'player', text: 'I love your café' },
      ],
      'Juan',
      'Food',
    );
    expect(msgs.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(msgs[0].content).toContain('Juan has just joined');
    expect(msgs[2].content).toBe('Hello Maya\nI love your café');
  });

  it('parses valid replies and rejects broken ones', () => {
    const ok = parseChatReply(
      JSON.stringify({
        reply: 'Oh nice! What do you usually cook?',
        correction: { original: 'I am agree', better: 'I agree', note: '"Agree" is a verb, so no "am".' },
        new_words: [
          { term: 'whip up', meaning: 'cook something quickly', meaning_es: 'preparar rápido', example: 'I can whip up a salad.' },
          { term: '', meaning: 'x', meaning_es: 'x', example: 'x' },
        ],
      }),
    );
    expect(ok?.reply).toMatch(/cook/);
    expect(ok?.correction?.better).toBe('I agree');
    expect(ok?.words).toEqual([{ term: 'whip up', meaning: 'cook something quickly', meaningEs: 'preparar rápido', example: 'I can whip up a salad.' }]);
    expect(parseChatReply(JSON.stringify({ reply: 'Hi', correction: null, new_words: [] }))?.correction).toBeNull();
    expect(parseChatReply('not json')).toBeNull();
    expect(parseChatReply(JSON.stringify({ reply: '  ', correction: null, new_words: [] }))).toBeNull();
  });

  it('counts only messages with real content', () => {
    expect(countsForReward('yes ok')).toBe(false);
    expect(countsForReward('I work in public health')).toBe(true);
  });
});
