// ─────────────────────────────────────────────────────────────
// Core domain types for Fluent Life.
// Everything persisted to localStorage is described here.
// ─────────────────────────────────────────────────────────────
import type { QuestionType, ScenarioId } from './scenario';

/** CEFR progression tiers, from the starting level to mastery. */
export type CefrTier = 'B1' | 'B1+/B2' | 'B2+' | 'C1' | 'C2';

export interface TierInfo {
  id: CefrTier;
  /** Friendly label shown next to the badge. */
  label: string;
  /** Total XP needed to reach this tier. */
  minXp: number;
  /** Tailwind-ready accent color (hex) for badges. */
  color: string;
}

// ── Upgrades ──────────────────────────────────────────────────

export type UpgradeCategory = 'style' | 'space' | 'lifestyle';

/** 1 = Basic, 2 = Comfort, 3 = Premium */
export type UpgradeTier = 1 | 2 | 3;

export type UpgradeId =
  // Character Style
  | 'sneakers'
  | 'headphones'
  | 'smartCasual'
  | 'blazer'
  // Living Space
  | 'plants'
  | 'bookshelf'
  | 'espresso'
  | 'cozyBed'
  | 'balcony'
  // Lifestyle & Mobility
  | 'bike'
  | 'workstation'
  | 'travelKit';

export interface Upgrade {
  id: UpgradeId;
  category: UpgradeCategory;
  tier: UpgradeTier;
  name: string;
  /** One-line flavour text shown in the shop. */
  description: string;
  icon: string;
  price: number;
  /** Quality-of-Life points added when owned. */
  qol: number;
  /** Another upgrade that must be owned first. */
  requires?: UpgradeId;
}

// ── Codex ─────────────────────────────────────────────────
// Entries are stored as full snapshots so the Codex stays readable
// even if scenario content changes later.

export interface VocabEntry {
  id: string;
  term: string;
  meaning: string;
  meaningEs: string;
  example: string;
  tier: CefrTier;
  sourceScenarioId: string;
  addedOnDay: number;
  /** How many encounters the player actually used it in. */
  timesUsed: number;
}

export interface QuestionPatternEntry {
  id: string;
  pattern: string;
  type: QuestionType;
  use: string;
  useEs: string;
  example: string;
  tier: CefrTier;
  sourceScenarioId: string;
  addedOnDay: number;
  timesUsed: number;
}

export interface Codex {
  vocabulary: Record<string, VocabEntry>;
  questions: Record<string, QuestionPatternEntry>;
}

// ── Scenario progress ────────────────────────────────────────

export interface ScenarioProgress {
  completions: number;
  bestStars: number;
  bestScore: number;
  lastPlayedDay: number;
}

// ── Global state ─────────────────────────────────────────────

export interface PlayerStats {
  name: string;
  tier: CefrTier;
  /** Fluency Points. */
  xp: number;
  coins: number;
  day: number;
}

export interface GameState {
  /** Schema version for safe migrations between phases. */
  version: number;
  player: PlayerStats;
  inventory: {
    owned: UpgradeId[];
  };
  codex: Codex;
  progress: {
    scenarios: Partial<Record<ScenarioId, ScenarioProgress>>;
  };
}
