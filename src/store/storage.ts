import type { CefrTier, Codex, GameState } from '../types/game';
import { isUpgradeId } from '../data/upgrades';
import { TIERS, tierForXp } from '../data/tiers';
import { createInitialState, SAVE_VERSION } from './initialState';
import { MAX_NAME_LENGTH } from './gameReducer';

const STORAGE_KEY = 'fluent-life:save';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const toCount = (v: unknown, fallback: number, min = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.round(v)) : fallback;

const isTier = (v: unknown): v is CefrTier => TIERS.some((t) => t.id === v);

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
      vocabulary: (isRecord(codex.vocabulary) ? codex.vocabulary : {}) as Codex['vocabulary'],
      questions: (isRecord(codex.questions) ? codex.questions : {}) as Codex['questions'],
    },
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
