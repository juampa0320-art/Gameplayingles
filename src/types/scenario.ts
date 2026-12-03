// ─────────────────────────────────────────────────────────────
// Scenario content model. Scenarios are pure data (see data/scenarios),
// so new ones can be added without touching the engine or the UI.
// ─────────────────────────────────────────────────────────────
import type { CefrTier } from './game';

export type ScenarioId =
  | 'corner-store'
  | 'airport-immigration'
  | 'apartment-negotiation'
  | 'networking-curveball';

export type QuestionType =
  | 'wh'
  | 'yesno'
  | 'indirect'
  | 'polite-request'
  | 'clarifying'
  | 'conditional'
  | 'follow-up'
  | 'hypothetical'
  | 'tag';

export type Register = 'casual' | 'neutral' | 'formal';

/** English text with a Spanish translation for the optional ES toggle. */
export interface Bilingual {
  en: string;
  es: string;
}

export interface Speaker {
  name: string;
  role: string;
  avatar: string;
}

/**
 * A rule the offline coach checks in the player's reply.
 * `required` checks must pass for the NPC to understand and move on.
 */
export type Check =
  | { kind: 'question'; types?: QuestionType[]; label: string; tip: string; required?: boolean; weight?: number }
  | { kind: 'phrases'; any: string[]; label: string; tip: string; required?: boolean; weight?: number }
  | { kind: 'pattern'; regex: RegExp; label: string; tip: string; required?: boolean; weight?: number }
  | { kind: 'polite'; weight?: number }
  | { kind: 'formal'; weight?: number }
  | { kind: 'length'; min: number; label?: string; tip?: string; required?: boolean; weight?: number }
  | { kind: 'avoid'; any: string[]; label: string; tip: string; penalty?: number };

export interface ScenarioStep {
  id: string;
  /** Overrides the scenario NPC for this step (e.g. a second officer). */
  speaker?: Speaker;
  /** What the NPC says to open this step. `{name}` is replaced with the player's name. */
  npc: string;
  /** A faster, more idiomatic version used when the adaptive engine raises NPC complexity. */
  npcAdvanced: string;
  task: Bilingual;
  /** Lexicon ids highlighted as "target phrases" for this step. */
  targets: string[];
  checks: Check[];
  /** Level 1: a nudge. Level 2: a sentence frame. */
  hints: [Bilingual, Bilingual];
  /** Content-aware NPC reactions; the first match wins. */
  branches?: { any: string[]; reply: string }[];
  replies: { great: string; good: string; okay: string };
  /** What the NPC says when the reply misses the point. */
  retry: string;
  /** The same idea at three levels, used for coaching. */
  ladder: { b1: string; b2: string; c2: string; why: string };
}

export interface LexiconSeed {
  id: string;
  term: string;
  meaning: string;
  meaningEs: string;
  example: string;
  /** Phrases that count as "using" this item (fuzzy-matched). */
  forms: string[];
}

export interface PatternSeed {
  id: string;
  pattern: string;
  type: QuestionType;
  use: string;
  useEs: string;
  example: string;
  forms?: string[];
  detect?: RegExp;
}

export type Objective =
  | { id: string; kind: 'questionType'; type: QuestionType; count: number; label: string }
  | { id: string; kind: 'questions'; count: number; label: string }
  | { id: string; kind: 'lexicon'; count: number; label: string; ids?: string[] }
  | { id: string; kind: 'marker'; any: string[]; count: number; label: string }
  | { id: string; kind: 'polite'; count: number; label: string }
  | { id: string; kind: 'formal'; count: number; label: string }
  /** Added by the adaptive engine in Challenge mode: reuse words from other scenarios. */
  | { id: string; kind: 'codex'; count: number; label: string };

export interface Scenario {
  id: ScenarioId;
  title: string;
  location: string;
  icon: string;
  tier: CefrTier;
  /** Display label, e.g. "B2+/C1". */
  levelLabel: string;
  register: Register;
  premise: Bilingual;
  focus: string[];
  npc: Speaker;
  objectives: Objective[];
  steps: ScenarioStep[];
  lexicon: LexiconSeed[];
  patterns: PatternSeed[];
  reward: { coins: number; bonusCoins: number; xp: number; bonusXp: number };
}
