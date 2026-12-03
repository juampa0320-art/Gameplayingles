# Fluent Life

An English-learning life RPG for Spanish speakers. Grow from **B1 to C2** through everyday conversations, earn coins, and turn a tiny studio into the life you want.

**Status: Phase 2 of 3.**
- Phase 1: the visual world and upgrade shop.
- Phase 2: playable daily scenarios, an offline coach, and the Lexicon & Question Codex.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine + content tests (vitest)
npm run build      # type-check + production build
```

Requires Node 20.19+ or 22.12+. No API keys needed.

## The gameplay loop

1. **Daily Quests**: pick a scenario and chat with the character by typing in English.
2. **Coach**: every reply is scored live. You get "Try again" plus a tip if the character didn't understand, and a corrected "Better:" version of your own sentence when it spots a mistake.
3. **Hints**: each step has a nudge and then a sentence frame. The first 2 hints per scenario are free; each extra hint removes 15% of your bonus coins. The **Español** toggle adds Spanish to tasks, hints and meanings.
4. **Results**: stars, coins and XP, what worked well, what to focus on next, and **B1 → C2 upgrade examples** for every reply.
5. **Codex**: vocabulary and question patterns are saved automatically, with a count of how often you've used each one.
6. **Shop**: spend the coins on visual upgrades (Phase 1).
7. **🌙 End day**: starts the next day. Replaying a scenario on the same day is a "practice run" that pays 30% of the coins and 50% of the XP.

| Scenario | Level | Focus |
|---|---|---|
| 🛒 The Corner Store | B1 | Indirect questions, quantities, polite problem-solving |
| 🛂 Airport Immigration & Customs | B2 | Travel purpose, follow-ups, staying calm under pressure |
| 📞 The Broken Heating | B2+/C1 | Tactful disagreement, conditionals, negotiating terms |
| 🥂 The Summit Reception | C1/C2 | Hedging, idioms, register control, a curveball question |

### Dev tools

The **DEV** dock in the bottom-left corner has **+200 🪙**, **+100 XP** and **Reset progress** (tap twice to confirm).

## Project structure

```
src/
  types/            game.ts (saved state) · scenario.ts (content model)
  data/
    scenarios/      One file per scenario + index.ts (add new scenarios here)
    upgrades.ts, tiers.ts, qol.ts
  engine/           The offline coach (pure TypeScript, no React)
    text.ts           Normalization, contractions, typo-tolerant phrase matching
    questions.ts      Question-type detection (indirect, wh-, yes/no, clarifying, follow-up…)
    language.ts       Spanish detection
    polish.ts         Rewrite rules with explanations (many target Spanish → English errors)
    evaluate.ts       Scores one reply against a scenario step
    session.ts        Encounter state machine (retries, hints, "show example", completion)
    summary.ts        Stars, objectives, rewards, coaching, Codex unlocks
    index.ts          EvaluationEngine interface + the active engine
  store/            useReducer + Context, autosave, save migration (v1 → v2)
  components/
    encounter/      EncounterModal, ChatBubble, Composer (task + hints), ResultsView
    codex/          CodexPanel
    quests/ shop/ scene/ layout/ ui/
```

### How evaluation works

Each scenario step defines **checks** in data:
- `question` (optionally of specific types)
- `phrases` (fuzzy matched)
- `pattern` (a regular expression)
- `polite`, `formal`, `length`
- `avoid` (penalties for words or phrases to avoid)

Some checks are `required`: if one fails, the character asks you to rephrase. Others are weighted into a 0–100 score. Using target vocabulary adds a bonus; grammar slips found by `polish.ts` cost a few points.

Overall performance is 70% average reply score plus 30% objectives. Stars and bonus rewards follow from it.

The engine sits behind an async `EvaluationEngine` interface (`engine/index.ts`). That lets an AI-backed engine replace the offline coach later without touching the UI.

### Content guarantees (tests)

`npm test` runs 119 tests. Among other things, they check that:
- every scenario's own B2 and C2 model answers pass and score well, with no grammar flags;
- a full run with C2-level replies completes every objective with 3 stars;
- realistic B1-style replies pass, and the coach corrects their typical mistakes;
- old Phase 1 saves migrate safely and corrupt saves fall back to defaults.
