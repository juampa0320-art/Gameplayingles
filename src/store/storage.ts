import type { CefrTier, Codex, GameState, QuestionPatternEntry, ScenarioProgress, VocabEntry } from '../types/game';
import type { QuestionType, ScenarioId } from '../types/scenario';
import { isUpgradeId } from '../data/upgrades';
import { isScenarioId } from '../data/scenarios';
import { TIERS, tierForXp } from '../data/tiers';
import { QUESTION_TYPE_LABELS } from '../engine/questions';
import { createInitialState, SAVE_VERSION } from './initialState';
import { MAX_NAME_LENGTH } from './gameReducer';

const STORAGE_KEY = 'fluent-life:save';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const toCount = (v: unknown, fallback: number, min = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.round(v)) : fallback;

const isTier = (v: unknown): v is CefrTier => TIERS.some((t) => t.id === v);

const isQuestionType = (v: unknown): v is QuestionType => typeof v === 'string' && v in QUESTION_TYPE_LABELS;

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

/** Keeps only well-formed entries of a Codex section. */
function sanitizeEntries<T>(raw: unknown, build: (id: string, e: Record<string, unknown>) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isRecord(raw)) return out;
  for (const [id, e] of Object.entries(raw)) {
    const entry = isRecord(e) ? build(id, e) : null;
    if (entry) out[id] = entry;
  }
  return out;
}

const sanitizeVocab = (raw: unknown) =>
  sanitizeEntries<VocabEntry>(raw, (id, e) =>
    typeof e.term === 'string' && typeof e.meaning === 'string'
      ? {
          id,
          term: e.term,
          meaning: e.meaning,
          meaningEs: str(e.meaningEs),
          example: str(e.example),
          tier: isTier(e.tier) ? e.tier : 'B1',
          sourceScenarioId: str(e.sourceScenarioId),
          addedOnDay: toCount(e.addedOnDay, 1, 1),
          timesUsed: toCount(e.timesUsed, 0),
        }
      : null,
  );

const sanitizePatterns = (raw: unknown) =>
  sanitizeEntries<QuestionPatternEntry>(raw, (id, e) =>
    typeof e.pattern === 'string' && isQuestionType(e.type)
      ? {
          id,
          pattern: e.pattern,
          type: e.type,
          use: str(e.use),
          useEs: str(e.useEs),
          example: str(e.example),
          tier: isTier(e.tier) ? e.tier : 'B1',
          sourceScenarioId: str(e.sourceScenarioId),
          addedOnDay: toCount(e.addedOnDay, 1, 1),
          timesUsed: toCount(e.timesUsed, 0),
        }
      : null,
  );

function sanitizeProgress(raw: unknown): Partial<Record<ScenarioId, ScenarioProgress>> {
  const out: Partial<Record<ScenarioId, ScenarioProgress>> = {};
  if (!isRecord(raw)) return out;
  for (const [id, p] of Object.entries(raw)) {
    if (!isScenarioId(id) || !isRecord(p)) continue;
    out[id] = {
      completions: toCount(p.completions, 0),
      bestStars: Math.min(3, toCount(p.bestStars, 0)),
      bestScore: Math.min(100, toCount(p.bestScore, 0)),
      lastPlayedDay: toCount(p.lastPlayedDay, 0),
    };
  }
  return out;
}

/**
 * Turns whatever is in storage into a valid GameState.
 * Unknown or corrupt fields fall back to defaults, so a bad
 * save can never crash the app. Future phases add migrations here.
 */
export function sanitize(raw: unknown): GameState {
  const base = createInitialState();
  if (!isRecord(raw)) return base;

  const p = isRecord(raw.player) ? raw.player : {};
  const xp = toCount(p.xp, base.player.xp);
  const name =
    typeof p.name === 'string' ? p.name.trim().slice(0, MAX_NAME_LENGTH) : base.player.name;

  const inv = isRecord(raw.inventory) ? raw.inventory : {};
  const owned = Array.isArray(inv.owned) ? [...new Set(inv.owned.filter(isUpgradeId))] : [];

  const codex = isRecord(raw.codex) ? raw.codex : {};
  const progress = isRecord(raw.progress) ? raw.progress : {};

  return {
    version: SAVE_VERSION,
    player: {
      name,
      xp,
      tier: isTier(p.tier) ? p.tier : tierForXp(xp),
      coins: toCount(p.coins, base.player.coins),
      day: toCount(p.day, base.player.day, 1),
    },
    inventory: { owned },
    codex: {
      vocabulary: sanitizeVocab(codex.vocabulary),
      questions: sanitizePatterns(codex.questions),
    } satisfies Codex,
    progress: { scenarios: sanitizeProgress(progress.scenarios) },
  };
}

export function loadGame(): GameState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? sanitize(JSON.parse(stored)) : createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked (private mode) — the game keeps working in memory.
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: nothing we can do if storage is unavailable.
  }
}
