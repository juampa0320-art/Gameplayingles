// The offline coach: scores one player reply against a scenario step.
import type { CefrTier, DifficultyMode } from '../types/game';
import type { Check, QuestionType, Scenario, ScenarioStep } from '../types/scenario';
import { LEXICON_INDEX } from '../data/scenarios';
import { analyzeQuestions } from './questions';
import { detectLanguage, type Language } from './language';
import { polish, type PolishResult } from './polish';
import { findPhrase, normalize, tokenize } from './text';

export type Rating = 'great' | 'good' | 'okay';

export interface FeedbackItem {
  label: string;
  tip?: string;
  /** Weight of the check (met items only); higher = more of a language skill. */
  weight?: number;
  /** Baseline requirement for being understood, not a skill on its own. */
  required?: boolean;
  kind?: Check['kind'] | 'challenge' | 'ai';
}

/** Personalised phrasing feedback from the optional AI coach. */
export interface AiFeedback {
  better: string;
  native: string;
  note: string;
}

export type AiErrorKind = 'auth' | 'permission' | 'rate' | 'network' | 'timeout' | 'refusal' | 'invalid' | 'other';

export interface TurnEvaluation {
  language: Language;
  /** Required checks met: the NPC understood and the story moves on. */
  passed: boolean;
  /** 0–100 */
  score: number;
  rating: Rating;
  isQuestion: boolean;
  questionTypes: QuestionType[];
  met: FeedbackItem[];
  missed: FeedbackItem[];
  lexiconUsed: string[];
  patternsUsed: string[];
  polite: boolean;
  slang: string[];
  polish: PolishResult;
  /** Codex words from OTHER scenarios used in this reply. */
  codexReused: string[];
  source: 'offline' | 'ai';
  /** In-character line written by the AI engine (replaces the scripted reaction). */
  npcReply?: string;
  ai?: AiFeedback;
  /** Set when the AI engine failed and the offline coach answered instead. */
  aiError?: AiErrorKind;
}

/** Extra context for adaptive and AI-backed evaluation. */
export interface TurnContext {
  playerName: string;
  playerTier: CefrTier;
  mode: DifficultyMode;
  npcStyle: 'base' | 'advanced';
  /** Vocabulary ids the player has in the Codex from other scenarios. */
  codexIds: readonly string[];
  history: readonly { from: 'npc' | 'player'; text: string }[];
  /** The scripted NPC line that follows a successful reply (null on the final step). */
  nextLine: string | null;
}

export interface TurnRequest {
  scenario: Scenario;
  step: ScenarioStep;
  input: string;
  context?: TurnContext;
}

export const POLITE_MARKERS = [
  'please', 'thank', 'thank you', 'excuse me', 'sorry', 'could you', 'would you', 'could i', 'may i',
  'would you mind', 'i was wondering', 'if you do not mind', 'appreciate', 'i am afraid', 'kindly',
  'if possible', 'would it be possible', 'cheers', 'no worries', 'i would like', 'i would love',
  'lovely', 'pleasure', 'i understand',
];

const SLANG = new Set([
  'gonna', 'wanna', 'gotta', 'yeah', 'yep', 'nope', 'dude', 'bro', 'kinda', 'sorta', 'lol', 'u', 'ur',
  'pls', 'plz', 'thx', 'ya', 'hey', 'sup', 'cuz',
]);

const DEFAULT_WEIGHT: Record<Check['kind'], number> = {
  question: 2,
  phrases: 2,
  pattern: 2,
  polite: 1,
  formal: 1,
  length: 1,
  avoid: 0,
};

const LEXICON_BONUS = 6;
const LEXICON_BONUS_MAX = 18;
const GRAMMAR_PENALTY = 3;
const GRAMMAR_PENALTY_MAX = 9;

export const ratingFor = (score: number): Rating => (score >= 85 ? 'great' : score >= 65 ? 'good' : 'okay');

export function evaluateTurn({ scenario, step, input, context }: TurnRequest): TurnEvaluation {
  const raw = input.trim();
  const tokens = tokenize(raw);
  const norm = normalize(raw);
  const questions = analyzeQuestions(raw);
  const language = detectLanguage(raw);
  const polite = findPhrase(tokens, POLITE_MARKERS) !== null;
  const slang = [...new Set(tokens.filter((t) => SLANG.has(t)))];
  const polished = polish(raw, scenario.register);

  const lexiconUsed = scenario.lexicon.filter((l) => findPhrase(tokens, l.forms)).map((l) => l.id);
  const patternsUsed = scenario.patterns
    .filter((p) => p.detect?.test(norm) || (p.forms && findPhrase(tokens, p.forms)))
    .map((p) => p.id);
  const codexReused = (context?.codexIds ?? []).filter((id) => {
    const entry = LEXICON_INDEX[id];
    return entry && entry.scenarioId !== scenario.id && findPhrase(tokens, entry.seed.forms) !== null;
  });

  const base = {
    language,
    isQuestion: questions.isQuestion,
    questionTypes: questions.types,
    lexiconUsed,
    patternsUsed,
    polite,
    slang,
    polish: polished,
    codexReused,
    source: 'offline' as const,
  };

  if (language === 'es') {
    return {
      ...base,
      passed: false,
      score: 0,
      rating: 'okay',
      met: [],
      missed: [{ label: 'Reply in English', tip: "Try it in English — open a hint if you're stuck." }],
    };
  }

  const met: (FeedbackItem & { weight: number; required: boolean })[] = [];
  const missed: (FeedbackItem & { required: boolean })[] = [];
  let totalWeight = 0;
  let penalties = 0;
  let requiredOk = tokens.length >= 2;

  for (const check of step.checks) {
    const weight = 'weight' in check && check.weight !== undefined ? check.weight : DEFAULT_WEIGHT[check.kind];
    let ok: boolean;
    let label: string;
    let tip: string;

    switch (check.kind) {
      case 'question':
        ok = check.types ? check.types.some((t) => questions.types.includes(t)) : questions.isQuestion;
        ({ label, tip } = check);
        break;
      case 'phrases':
        ok = findPhrase(tokens, check.any) !== null;
        ({ label, tip } = check);
        break;
      case 'pattern':
        ok = check.regex.test(norm);
        ({ label, tip } = check);
        break;
      case 'polite':
        ok = polite;
        label = 'Polite tone';
        tip = "Add a softener: 'please', 'could you…', 'excuse me'.";
        break;
      case 'formal':
        ok = slang.length === 0;
        label = 'Professional register';
        tip = slang.length
          ? `Swap '${slang[0]}' for something more formal — this situation calls for it.`
          : 'Keep a professional register.';
        break;
      case 'length':
        ok = tokens.length >= check.min;
        label = check.label ?? 'Full, detailed answer';
        tip = check.tip ?? `Add a little more detail — aim for at least ${check.min} words.`;
        break;
      case 'avoid': {
        const hit = findPhrase(tokens, check.any);
        ok = hit === null;
        ({ label, tip } = check);
        if (!ok) penalties += check.penalty ?? 15;
        break;
      }
    }

    const required = 'required' in check && check.required === true;
    totalWeight += weight;
    if (ok) met.push({ label, weight, required, kind: check.kind });
    else {
      missed.push({ label, tip, required, kind: check.kind });
      if (required) requiredOk = false;
    }
  }

  const metWeight = met.reduce((sum, m) => sum + m.weight, 0);
  const grammarSlips = polished.changes.filter((c) => c.kind === 'grammar').length;
  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (totalWeight ? (metWeight / totalWeight) * 100 : 100) +
          Math.min(LEXICON_BONUS_MAX, (lexiconUsed.length + codexReused.length) * LEXICON_BONUS) -
          penalties -
          Math.min(GRAMMAR_PENALTY_MAX, grammarSlips * GRAMMAR_PENALTY),
      ),
    ),
  );

  return {
    ...base,
    passed: requiredOk,
    score,
    rating: ratingFor(score),
    met: met.sort((a, b) => b.weight - a.weight),
    missed: missed.sort((a, b) => Number(b.required) - Number(a.required)),
  };
}
