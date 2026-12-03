# Fluent Life

An English-learning life RPG for Spanish speakers. Grow from **B1 to C2** through everyday conversations, earn coins, and turn a tiny studio into the life you want.

**Status: Phase 3 of 3 (complete).**
- Phase 1: the visual world and upgrade shop.
- Phase 2: playable scenarios, the offline coach, and the Codex.
- Phase 3: adaptive difficulty, Daily Review, an optional Claude AI layer, and polish.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 155 engine, AI-layer, content and store tests (vitest)
npm run build      # type-check + production build
```

Requires Node 20.19+ or 22.12+. No API key is needed: AI is optional.

## The gameplay loop

1. **Daily Quests**: chat with characters by typing in English. The coach scores every reply, corrects your own sentence, and the story moves on when you're understood.
2. **Adaptive difficulty**: your recent *question accuracy*, *Codex reuse* and *hint reliance* pick the mode for each encounter.
   - 🌱 Support: 3 free hints, rewards ×0.9.
   - 🎯 Standard: 2 free hints.
   - 🔥 Challenge: native-speed NPC lines, 1 free hint, a higher pass bar and a "reuse 2 Codex words" goal, rewards ×1.25.

   You can override the mode in Settings.
3. **Daily challenges**: 2–3 goals per in-game day (e.g. "Ask 3 indirect questions"). They scale with your CEFR level and pay out automatically.
4. **Daily Review**: spaced repetition over your Codex, using Leitner boxes on in-game days.
   - New items come up as multiple choice.
   - Learned items become gap-fills and Spanish-to-English recall.
   - Question patterns become "write your own question".
5. **Codex**: every word and pattern you unlock, with usage counts and review strength.
6. **Shop and Road to C2**: each CEFR level needs both **XP** (practice) and **Quality of Life** (upgrades you buy). The 📈 tab shows the track, what's missing, your skill profile and recent sessions.
7. **🌙 End day**: new challenges, full rewards again, and review items come due.

| Level | XP | QoL |
|---|---|---|
| B1 → B1+/B2 | 600 | 25 |
| → B2+ | 1,500 | 40 |
| → C1 | 3,000 | 60 |
| → C2 | 5,000 | 80 |

### Optional: AI characters with Claude

Open **⚙️ Settings**, paste a Claude API key from the Claude Console (platform.claude.com), and turn on **Use AI characters & feedback**. Each reply then gets:
- a live, in-character NPC response that reacts to what you actually said;
- a personalised rewrite of *your own sentence* at B2 and at C2, plus one coaching note.

How it works:
- **Models:** Claude Opus 5.5 by default; Sonnet 5.5 and Haiku 5.5 are selectable for speed or cost.
- **Request:** the official `@anthropic-ai/sdk` with structured JSON output (`output_config.format`) and `effort: "low"` for snappy chat.
- **Refusals:** on Opus and Sonnet, a declined request is re-run server-side on Anthropic's recommended fallback model (`fallbacks: "default"`).
- **Fallback:** if anything fails (invalid key, network, rate limit, timeout, refusal), that turn is answered by the built-in coach and a one-line notice explains why. The game never stalls.
- **Privacy:** the key is stored only in this browser (or only for the session) and is sent only to `api.anthropic.com`. Use a key with a spending limit.
- **Size:** the SDK is code-split and downloads only when AI is turned on.

### Dev tools

The **DEV** dock (bottom-left) has **+200 🪙**, **+100 XP** and **Reset**. Settings also has **Export / Import progress** (JSON), which is useful for moving between devices.

## Project structure

```
src/
  types/            game.ts (saved state, v3) · scenario.ts (content model)
  data/
    scenarios/      One file per scenario (with advanced NPC lines) + index.ts (lexicon/pattern indexes)
    tiers.ts        CEFR tiers gated by XP + QoL, mastery %
  engine/           Pure TypeScript, no React
    text.ts, questions.ts, language.ts, polish.ts   Offline language analysis
    evaluate.ts     Scores one reply (incl. Codex reuse detection)
    session.ts      Encounter state machine (NPC style, AI replies, fallback notices)
    summary.ts      Stars, rewards, coaching, session metrics
    adaptive.ts     Skill profile → Support / Standard / Challenge
    challenges.ts   Tier-scaled daily challenges (seeded per day)
    review.ts       Leitner SRS, review builder and grading
    index.ts        EvaluationEngine interface: offline coach + AI engine with fallback
  ai/
    prompt.ts       System prompt, JSON schema, parsing and merge rules (unit-tested)
    claude.ts       Anthropic SDK calls, typed error mapping (lazy-loaded)
    models.ts       Selectable Claude models
  store/            Game reducer + autosave + save migration (v1 → v3); prefs.ts (device settings & key)
  components/
    encounter/ review/ settings/ progress/ codex/ quests/ shop/ scene/ layout/ ui/
```

### Quality checks

- **`npm test` (155 tests) covers:**
  - every scenario's model answers;
  - realistic learner replies;
  - adaptive mode selection;
  - challenge generation and progress;
  - spaced-review scheduling and grading;
  - the AI prompt, parser and merge rules;
  - AI fallback behaviour, with the SDK mocked;
  - save migration from Phase 1 and 2.
- **End-to-end (Playwright):** desktop and mobile playthroughs, including a mocked Anthropic API (success, misunderstanding and 401 fallback). No console errors.
- **Leaks:** opening and closing the encounter and settings modals 20 times leaves DOM nodes and event listeners unchanged.
