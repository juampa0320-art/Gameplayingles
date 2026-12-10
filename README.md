# Fluent Life

An English-learning life RPG for Spanish speakers. Grow from **B1 to C2** through everyday conversations, earn coins, and turn a tiny studio into the life you want.

**Status: Phase 3 of 3 (complete) + Listening, Speaking & Free conversation.**
- Phase 1: the visual world and upgrade shop.
- Phase 2: playable scenarios, the offline coach, and the Codex.
- Phase 3: adaptive difficulty, Daily Review, an optional Claude AI layer, and polish.
- Update: 🎧 listening and 🎙️ speaking practice everywhere, and 💬 free conversation with AI partners.
- Update: 📱 installable on your phone and playable offline.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 180 engine, speech-scoring, AI-layer, content, store and saving tests (vitest)
npm run build      # type-check + production build (+ offline service worker)
npm run preview    # serve the production build (offline mode works here)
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
7. **🎧 Listening & Speaking Lab**: two short drills built from your scenarios and your own Codex, sized to your level.
   - *Dictation*: hear a line (🔊 normal or 🐢 slow) and type what you hear. Every word is scored; small typos count as "almost".
   - *Shadowing*: listen to a natural answer, then say it out loud. The mic shows which words landed, which were close and which were missed. 3 tries per sentence.
   - Full rewards once a day per drill; a daily challenge can ask for 80%+ (90%+ from C1).
8. **💬 Free conversation**: chat about anything with an AI partner (a Brooklyn café owner, an Australian travel photographer, a London product manager, or a Toronto sports nutritionist), or pick your own topic.
   - They talk like a real person, adapt to your CEFR level, and ask follow-up questions.
   - A quiet "✎ More natural" suggestion appears under your message when it helps, and useful expressions can be saved to your Codex (they enter the Daily Review).
   - 📞 *Voice call* mode: they speak, the mic opens by itself, and what you say is sent. Hands-free, like a phone call.
   - +6 XP and +2 coins per message of 4+ words, up to 15 a day. Needs a Claude API key.
9. **🌙 End day**: new challenges, full rewards again, and review items come due.

| Level | XP | QoL |
|---|---|---|
| B1 → B1+/B2 | 600 | 25 |
| → B2+ | 1,500 | 40 |
| → C1 | 3,000 | 60 |
| → C2 | 5,000 | 80 |

### 📱 Play on your phone, offline

Fluent Life is an installable web app (PWA). Open the published link on your phone once, then:
- **Android (Chrome):** tap **Install the app** in the banner, or open the menu **⋮ → Install app**.
- **iPhone (Safari):** tap **Share (□↑) → Add to Home Screen**.

It opens full screen from your home screen. After the first visit, the whole game is saved on the device and plays with no connection:

| Works offline | Needs internet |
|---|---|
| Daily Quests with the built-in coach, Daily Review, Codex, shop, Road to C2 | 💬 Free conversation and AI characters |
| 🎧 Listening Lab and character voices (your phone's own voices) | 🎙️ Microphone on Android (Chrome's speech service). On iPhone it may work offline. |

Notes:
- **Offline status:** an **📴 Offline** badge appears without a connection. AI turns switch to the built-in coach automatically.
- **Updates:** when a new version is published, a **✨ New version ready → Update** banner appears.
- **Saving:** progress lives on the device, and is saved to **two places**: localStorage, and a backup in IndexedDB, the durable store Apple recommends for home-screen apps.
  - On startup the newer copy wins, so losing one (as iOS can when it closes an app) doesn't lose your game.
  - The game also saves when it goes to the background, asks the browser to protect its data, and shows **✓ Saved** after each save.
  - If the phone blocks storage (e.g. Safari's *Block All Cookies* or Private Browsing), a warning explains how to fix it.
- **Backup code:** **Settings → Your progress → Copy backup code** puts your whole game on the clipboard (keep it in Notes or WhatsApp). Paste it with **Restore from code**, or on the welcome screen with *Already played? Restore with a backup code*. Use it to move progress between Safari, the installed app and other devices.

### Publishing (GitHub Pages)

`.github/workflows/deploy-pages.yml` tests, builds and publishes the game on every push to the default branch (or by hand: **Actions → Deploy to GitHub Pages → Run workflow**). One-time setup in the repository:
1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Pages needs a public repository on GitHub Free (or a paid plan for a private one).

The game is then at `https://<user>.github.io/<repo>/`. Paths are relative, so it also works from any other static host.

### Voice: listening and speaking

Uses the browser's built-in Web Speech API, so it is free and needs no key.
- **🔊 Hear every line**: tap 🔊 on any character line, or turn on *Read character lines aloud*. In encounters the 🔊 Voice button in the header toggles it.
- **Listen first**: new lines stay blurred until you choose to read them, so you train your ear before your eyes.
- **🎙️ Answer out loud**: the mic next to *Send* turns your speech into text you can check before sending.
- **Settings → Voice & listening**: speed (slow / relaxed / natural), voice, and US or UK English for the mic.
- **Browser support**: speech output works in all modern browsers. Speech input needs Chrome, Edge or Safari (not Firefox), and a secure page (https or `localhost`). Where the mic isn't available, its buttons are hidden and typing still works.

### Optional: AI characters with Claude

Open **⚙️ Settings**, paste a Claude API key from the Claude Console (platform.claude.com), and turn on **Use AI characters & feedback**. Each reply then gets:
- a live, in-character NPC response that reacts to what you actually said;
- a personalised rewrite of *your own sentence* at B2 and at C2, plus one coaching note.

With a key you can also open **💬 Free conversation** from the Quests board.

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
    practice.ts     Listening/speaking drill builder and rewards
    review.ts       Leitner SRS, review builder and grading
    index.ts        EvaluationEngine interface: offline coach + AI engine with fallback
  ai/
    prompt.ts       System prompt, JSON schema, parsing and merge rules (unit-tested)
    chat.ts         Free-conversation personas, prompt, schema and parsing (unit-tested)
    claude.ts       Anthropic SDK calls, typed error mapping (lazy-loaded)
    models.ts       Selectable Claude models
  pwa/              pwa.ts: service-worker registration, updates, install prompt, online status
  speech/           tts.ts (speech synthesis) · stt.ts (speech recognition) · compare.ts (word-by-word scoring)
  store/            Game reducer + autosave + save migration (v1 → v4); persistence.ts (dual save, backup codes); prefs.ts (device settings, voice & key)
  components/
    encounter/ practice/ chat/ speech/ pwa/ review/ settings/ progress/ codex/ quests/ shop/ scene/ layout/ ui/
pwa/sw.template.js  Service worker; vite.config.ts fills in the precache list and version at build time
public/             manifest.webmanifest, app icons
```

### Quality checks

- **`npm test` (180 tests) covers:**
  - every scenario's model answers;
  - realistic learner replies;
  - adaptive mode selection;
  - challenge generation and progress;
  - spaced-review scheduling and grading;
  - the AI prompt, parser and merge rules;
  - AI fallback behaviour, with the SDK mocked;
  - save migration from Phase 1, 2 and 3;
  - dictation/shadowing scoring (typos, contractions, numbers), drill building at every level, Lab rewards and challenges;
  - free-chat prompt, message history, reply parsing, daily XP cap and saving words to the Codex.
- **End-to-end (Playwright):** desktop and mobile playthroughs, including a mocked Anthropic API (success, misunderstanding and 401 fallback), with the speech APIs stubbed: dictation, shadowing with retries, auto-played and listen-first lines, spoken replies in encounters, a text chat, a hands-free voice call, and a browser without speech input. No console errors.
- **Offline (Playwright, production build served from a subfolder like GitHub Pages):**
  - on a Pixel 7 profile: the service worker caches all 29 files and Chrome reports no installability errors;
  - the app reloads with no connection, and a full scenario, the Lab, the Review and Settings work offline;
  - the chat explains that it needs internet, and publishing a new version shows the Update banner, which switches versions;
  - on an iPhone 13 profile: the install steps show, and no text field is under 16px (no zoom on tap).
- **Saving (Playwright, iPhone 13 profile, storage changed while the game is closed):**
  - the main copy deleted → restored from the backup, with a notice;
  - a stale main copy → the newer backup wins;
  - the game saves when it goes to the background;
  - everything wiped → a backup code restores it, and a bad code is rejected;
  - blocked storage → a clear warning.
- **Leaks:** opening and closing the encounter, settings, Lab and chat modals 20 times leaves DOM nodes and event listeners unchanged.
