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
  /** Quality of Life needed too: fluency grows with the life you build. */
  minQol: number;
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

/** Leitner spaced-repetition state (in-game days). */
export interface SrsState {
  /** 0 = new … 5 = mastered */
  box: number;
  /** In-game day the item is next due for review. */
  due: number;
  reviews: number;
  correct: number;
}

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
  srs: SrsState;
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
  srs: SrsState;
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

// ── Adaptive difficulty & stats ──────────────────────────────

export type DifficultyMode = 'support' | 'standard' | 'challenge';
export type DifficultyPreference = 'auto' | DifficultyMode;

/** One finished scenario, used to build the player's skill profile. */
export interface SessionStat {
  day: number;
  scenarioId: ScenarioId;
  /** 0–100 average reply score. */
  score: number;
  /** 0–1 share of requested question forms produced correctly (null: none requested). */
  questionAccuracy: number | null;
  /** Distinct Codex words from other scenarios reused. */
  codexReused: number;
  /** Hints opened per step (0–2). */
  hintsPerStep: number;
  stars: number;
  mode: DifficultyMode;
  ai: boolean;
}

export type ChallengeKind =
  | 'indirect'
  | 'questions'
  | 'codex-reuse'
  | 'low-hints'
  | 'three-stars'
  | 'first-try'
  | 'review'
  | 'stretch'
  | 'lab';

export interface DailyChallenge {
  id: string;
  kind: ChallengeKind;
  label: string;
  target: number;
  progress: number;
  /** Extra parameter, e.g. the maximum hints for 'low-hints'. */
  param: number;
  coins: number;
  xp: number;
  done: boolean;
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
  stats: {
    /** Most recent finished scenarios (capped). */
    sessions: SessionStat[];
    scenariosCompleted: number;
    reviewsCompleted: number;
    itemsReviewed: number;
    /** Listening + speaking drills finished. */
    drillsCompleted: number;
    /** Messages sent in free conversation. */
    chatMessages: number;
  };
  daily: {
    day: number;
    challenges: DailyChallenge[];
  };
  review: {
    /** Last in-game day a Daily Review was completed (full rewards once per day). */
    lastDay: number;
  };
  practice: {
    /** Last in-game day each Lab drill paid full rewards. */
    listeningDay: number;
    speakingDay: number;
    /** Free-chat messages rewarded on chatDay (capped per day). */
    chatDay: number;
    chatRewardedToday: number;
  };
}
