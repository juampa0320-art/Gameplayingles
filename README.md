# Fluent Life

An English-learning life RPG for Spanish speakers. Grow from **B1 to C2** through everyday scenarios, earn coins, and turn a tiny studio into the life you want.

**Status: Phase 1 of 3.** Core architecture, global state and the visual quality-of-life world.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npm run typecheck  # type-check only
```

Requires Node 20.19+ or 22.12+.

## Testing the upgrade loop

Use the **DEV** dock in the bottom-left corner:

- **+200 🪙**: add coins, then buy upgrades and watch the scene change.
- **DEV ▴ → +100 Fluency XP**: preview CEFR tier promotions (600 XP reaches B1+/B2).
- **DEV ▴ → Reset progress**: tap twice to wipe the save and return to the welcome screen.

Progress saves automatically to `localStorage` under the key `fluent-life:save`.

## Project structure

```
src/
  types/game.ts        Domain types: GameState, Upgrade, CEFR tiers, Codex, quests
  data/                Static content: tiers.ts, upgrades.ts, qol.ts, quests.ts
  store/               useReducer + Context
    gameReducer.ts       All state transitions (SET_NAME, BUY_UPGRADE, ADD_COINS, ADD_XP, RESET)
    rules.ts             getPurchaseStatus(), shared by the UI and the reducer
    storage.ts           Load/save/sanitize; a corrupt save falls back to defaults
    GameProvider.tsx     Provider with autosave; QoL is derived, never stored
  hooks/useToasts.ts   Toast queue
  components/
    layout/            Header (stats bar), Welcome, DevDock
    scene/             Layered SVG world: Room, WindowView, Kitchen, Furniture, Decor, Character, Sparkles
    shop/              UpgradeShop + UpgradeCard
    quests/            QuestBoard (preview only until Phase 2)
    ui/                Icons, ProgressBar, TierBadge, Toasts
```

### How the scene works

Each upgrade maps to one SVG layer. Most layers swap a humble starter version for the upgraded one, for example the mattress on the floor becomes the cozy bed and the brick-wall window becomes the balcony. When an upgrade is bought, `Scene` detects it during render, so the new layer pops in with a sparkle burst and the character hops. The overall QoL score also drives ambient details: wall cracks below 25, a pendant lamp from 50, fairy lights from 75, warmer light and a happier face as QoL rises.

### Ready for Phase 2

- `GameState.codex` (`vocabulary`, `questions`) is typed and persisted, but empty.
- `QuestPreview` data and the Quest Board UI are in place; the "Start" buttons are locked.
- `GameState.version` and `sanitize()` in `storage.ts` are where save migrations go.
