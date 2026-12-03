// Turns a finished encounter into stars, rewards and coaching feedback.
import type { CefrTier, DifficultyMode, QuestionPatternEntry, SessionStat, VocabEntry } from '../types/game';
import type { LexiconSeed, Objective, PatternSeed, Scenario } from '../types/scenario';
import type { PolishResult } from './polish';
import type { AiFeedback } from './evaluate';
import type { EncounterMetrics } from './challenges';
import { tierIndex } from '../data/tiers';
import { QUESTION_TYPE_LABELS } from './questions';
import type { TurnRecord } from './session';
import { findPhrase, interpolate, tokenize } from './text';

export const FREE_HINTS = 2;
/** Each hint beyond the free ones removes this share of the bonus coins. */
export const HINT_PENALTY_STEP = 0.15;
/** Replaying a scenario on the same in-game day pays reduced rewards. */
export const PRACTICE_COINS = 0.3;
export const PRACTICE_XP = 0.5;

export interface ObjectiveProgress {
  objective: Objective;
  progress: number;
  done: boolean;
}

export function objectiveProgress(
  scenario: Scenario,
  turns: readonly TurnRecord[],
  extra: readonly Objective[] = [],
): ObjectiveProgress[] {
  return [...scenario.objectives, ...extra].map((objective) => {
    let progress = 0;
    switch (objective.kind) {
      case 'questionType':
        progress = turns.filter((t) => t.evaluation.questionTypes.includes(objective.type)).length;
        break;
      case 'questions':
        progress = turns.filter((t) => t.evaluation.isQuestion).length;
        break;
      case 'lexicon': {
        const used = new Set(turns.flatMap((t) => t.evaluation.lexiconUsed));
        progress = (objective.ids ? objective.ids.filter((id) => used.has(id)) : [...used]).length;
        break;
      }
      case 'marker':
        progress = turns.filter((t) => findPhrase(tokenize(t.input), objective.any)).length;
        break;
      case 'polite':
        progress = turns.filter((t) => t.evaluation.polite).length;
        break;
      case 'formal':
        progress = turns.filter((t) => !t.skipped && t.evaluation.slang.length === 0).length;
        break;
      case 'codex':
        progress = new Set(turns.flatMap((t) => t.evaluation.codexReused)).size;
        break;
    }
    return { objective, progress, done: progress >= objective.count };
  });
}

export interface RewardBreakdown {
  baseCoins: number;
  bonusCoins: number;
  hintPenalty: number;
  baseXp: number;
  bonusXp: number;
  practice: boolean;
  /** Adaptive difficulty multiplier (0.9 support · 1 standard · 1.25 challenge). */
  multiplier: number;
  coins: number;
  xp: number;
}

export interface RewardOptions {
  freeHints?: number;
  multiplier?: number;
}

export function computeReward(
  scenario: Scenario,
  performance: number,
  hintsUsed: number,
  practice: boolean,
  { freeHints = FREE_HINTS, multiplier = 1 }: RewardOptions = {},
): RewardBreakdown {
  const { coins: baseCoins, xp: baseXp } = scenario.reward;
  const bonusCoins = Math.round(scenario.reward.bonusCoins * performance);
  const bonusXp = Math.round(scenario.reward.bonusXp * performance);
  const extraHints = Math.max(0, hintsUsed - freeHints);
  const hintPenalty = Math.min(bonusCoins, Math.round(bonusCoins * HINT_PENALTY_STEP * extraHints));
  const coins = Math.round((baseCoins + bonusCoins - hintPenalty) * multiplier);
  const xp = Math.round((baseXp + bonusXp) * multiplier);
  return {
    baseCoins,
    bonusCoins,
    hintPenalty,
    baseXp,
    bonusXp,
    practice,
    multiplier,
    coins: practice ? Math.round(coins * PRACTICE_COINS) : coins,
    xp: practice ? Math.round(xp * PRACTICE_XP) : xp,
  };
}

export interface UpgradeExample {
  stepId: string;
  task: string;
  said: string;
  skipped: boolean;
  /** Only present when the coach changed something meaningful. */
  polished: PolishResult | null;
  b1: string;
  b2: string;
  c2: string;
  why: string;
  /** Personalised rewrites of the player's own sentence (AI engine only). */
  ai: AiFeedback | null;
}

export interface EncounterSummary {
  scenarioId: Scenario['id'];
  stars: 1 | 2 | 3;
  /** 0–1 blend of reply quality and objectives. */
  performance: number;
  avgScore: number;
  objectives: ObjectiveProgress[];
  reward: RewardBreakdown;
  hintsUsed: number;
  strengths: string[];
  focus: string[];
  upgrades: UpgradeExample[];
  lexicon: { seed: LexiconSeed; used: boolean }[];
  patterns: { seed: PatternSeed; used: boolean }[];
  /** Codex words from other scenarios that the player reused. */
  codexReused: string[];
  metrics: EncounterMetrics;
  /** Feeds the player's skill profile (adaptive difficulty). */
  session: Omit<SessionStat, 'day'>;
}

export interface SummaryOptions {
  playerTier?: CefrTier;
  mode?: DifficultyMode;
  freeHints?: number;
  rewardMultiplier?: number;
  extraObjectives?: readonly Objective[];
}

const starsFor = (performance: number): 1 | 2 | 3 => (performance >= 0.85 ? 3 : performance >= 0.6 ? 2 : 1);

const quote = (s: string) => `“${s}”`;

function buildStrengths(scenario: Scenario, turns: readonly TurnRecord[]): string[] {
  const out: string[] = [];
  const answered = turns.filter((t) => !t.skipped);

  // Most frequent language skills that were met (not the bare requirements).
  const counts = new Map<string, number>();
  for (const t of answered) {
    for (const m of t.evaluation.met) {
      if (!m.required && (m.weight ?? 0) >= 2) counts.set(m.label, (counts.get(m.label) ?? 0) + 1);
    }
  }
  const skills = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([label]) => label);
  if (skills.length) out.push(`Strong moves: ${skills.join(' · ')}.`);

  const types = [...new Set(answered.flatMap((t) => t.evaluation.questionTypes))].filter((t) => t !== 'wh' && t !== 'yesno');
  if (types.length >= 2) {
    out.push(`You asked varied questions: ${types.map((t) => QUESTION_TYPE_LABELS[t]).join(', ')}.`);
  }

  const lexicon = [...new Set(answered.flatMap((t) => t.evaluation.lexiconUsed))];
  if (lexicon.length) {
    const terms = lexicon.map((id) => scenario.lexicon.find((l) => l.id === id)?.term).filter(Boolean) as string[];
    out.push(`You used ${terms.length} target phrase${terms.length > 1 ? 's' : ''} naturally: ${terms.slice(0, 4).map(quote).join(', ')}.`);
  }

  if (answered.length && answered.every((t) => t.evaluation.slang.length === 0) && scenario.register === 'formal') {
    out.push('You kept a professional register the whole time — no slang.');
  } else if (answered.length && answered.filter((t) => t.evaluation.polite).length >= Math.ceil(answered.length * 0.6)) {
    out.push('Your tone stayed polite and friendly throughout.');
  }

  if (turns.length && turns.every((t) => t.attempts === 1 && !t.skipped)) out.push('Every reply landed on the first try.');
  if (answered.length && answered.every((t) => !t.evaluation.polish.changes.some((c) => c.kind === 'grammar'))) {
    out.push('No grammar slips spotted — great accuracy.');
  }

  return out.length ? out.slice(0, 5) : ["You made it through the whole conversation in English — that's how fluency is built!"];
}

function buildFocus(scenario: Scenario, turns: readonly TurnRecord[], hintsUsed: number, freeHints: number): string[] {
  const out: string[] = [];
  const tips = new Map<string, number>();
  for (const t of turns) for (const m of t.evaluation.missed) if (m.tip) tips.set(m.tip, (tips.get(m.tip) ?? 0) + 1);
  out.push(...[...tips.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([tip]) => tip));

  const grammar = [...new Set(turns.flatMap((t) => t.evaluation.polish.changes.filter((c) => c.kind === 'grammar').map((c) => c.why)))];
  if (grammar.length) out.push(`Grammar: ${grammar[0]}`);

  const used = new Set(turns.flatMap((t) => t.evaluation.lexiconUsed));
  const unused = scenario.lexicon.filter((l) => !used.has(l.id)).slice(0, 3);
  if (unused.length) out.push(`Try next time: ${unused.map((l) => quote(l.term)).join(', ')}.`);

  if (hintsUsed > freeHints) out.push(`You opened ${hintsUsed} hints — try stopping at the first nudge to keep your full bonus.`);
  return out.slice(0, 4);
}

export function summarizeEncounter(
  scenario: Scenario,
  turns: readonly TurnRecord[],
  hintsUsed: number,
  practice: boolean,
  playerName: string,
  options: SummaryOptions = {},
): EncounterSummary {
  const { playerTier = scenario.tier, mode = 'standard', freeHints = FREE_HINTS, rewardMultiplier = 1 } = options;
  const avgScore = turns.length ? turns.reduce((sum, t) => sum + t.evaluation.score, 0) / turns.length : 0;
  const objectives = objectiveProgress(scenario, turns, options.extraObjectives);
  const objectiveRatio = objectives.length
    ? objectives.reduce((sum, o) => sum + Math.min(1, o.progress / o.objective.count), 0) / objectives.length
    : 1;
  const performance = Math.round((0.7 * (avgScore / 100) + 0.3 * objectiveRatio) * 100) / 100;

  const used = new Set(turns.flatMap((t) => t.evaluation.lexiconUsed));
  const usedPatterns = new Set(turns.flatMap((t) => t.evaluation.patternsUsed));
  const codexReused = [...new Set(turns.flatMap((t) => t.evaluation.codexReused))];
  const stars = starsFor(performance);

  // Question accuracy: of the question forms the steps asked for, how many landed.
  const questionChecks = turns.flatMap((t) => [
    ...t.evaluation.met.filter((m) => m.kind === 'question').map(() => true),
    ...t.evaluation.missed.filter((m) => m.kind === 'question').map(() => false),
  ]);
  const questionAccuracy = questionChecks.length ? questionChecks.filter(Boolean).length / questionChecks.length : null;

  const metrics: EncounterMetrics = {
    questions: turns.filter((t) => t.evaluation.isQuestion).length,
    indirect: turns.filter((t) => t.evaluation.questionTypes.includes('indirect')).length,
    firstTry: turns.filter((t) => t.attempts === 1 && !t.skipped).length,
    codexReused: codexReused.length,
    hintsUsed,
    stars,
    levelGap: tierIndex(scenario.tier) - tierIndex(playerTier),
  };

  const strengths = buildStrengths(scenario, turns);
  if (codexReused.length) {
    strengths.splice(Math.min(2, strengths.length), 0, `You reused ${codexReused.length} word${codexReused.length > 1 ? 's' : ''} from your Codex — that's how vocabulary sticks.`);
  }

  return {
    scenarioId: scenario.id,
    stars,
    performance,
    avgScore: Math.round(avgScore),
    objectives,
    reward: computeReward(scenario, performance, hintsUsed, practice, { freeHints, multiplier: rewardMultiplier }),
    hintsUsed,
    strengths: strengths.slice(0, 5),
    focus: buildFocus(scenario, turns, hintsUsed, freeHints),
    codexReused,
    metrics,
    session: {
      scenarioId: scenario.id,
      score: Math.round(avgScore),
      questionAccuracy: questionAccuracy === null ? null : Math.round(questionAccuracy * 100) / 100,
      codexReused: codexReused.length,
      hintsPerStep: turns.length ? Math.round((hintsUsed / scenario.steps.length) * 100) / 100 : 0,
      stars,
      mode,
      ai: turns.some((t) => t.evaluation.source === 'ai'),
    },
    upgrades: turns.map((t) => {
      const step = scenario.steps.find((s) => s.id === t.stepId)!;
      const { polish } = t.evaluation;
      return {
        stepId: t.stepId,
        task: step.task.en,
        said: t.input,
        skipped: t.skipped,
        polished: polish.changes.length ? polish : null,
        b1: interpolate(step.ladder.b1, playerName),
        b2: interpolate(step.ladder.b2, playerName),
        c2: interpolate(step.ladder.c2, playerName),
        why: step.ladder.why,
        ai: t.evaluation.ai ?? null,
      };
    }),
    lexicon: scenario.lexicon.map((seed) => ({ seed, used: used.has(seed.id) })),
    patterns: scenario.patterns.map((seed) => ({ seed, used: usedPatterns.has(seed.id) })),
  };
}

/** Codex snapshots for everything this scenario unlocks. */
export function codexUnlocks(scenario: Scenario, summary: EncounterSummary) {
  const vocabulary: Omit<VocabEntry, 'addedOnDay' | 'timesUsed' | 'srs'>[] = summary.lexicon.map(({ seed }) => ({
    id: seed.id,
    term: seed.term,
    meaning: seed.meaning,
    meaningEs: seed.meaningEs,
    example: seed.example,
    tier: scenario.tier,
    sourceScenarioId: scenario.id,
  }));
  const questions: Omit<QuestionPatternEntry, 'addedOnDay' | 'timesUsed' | 'srs'>[] = summary.patterns.map(({ seed }) => ({
    id: seed.id,
    pattern: seed.pattern,
    type: seed.type,
    use: seed.use,
    useEs: seed.useEs,
    example: seed.example,
    tier: scenario.tier,
    sourceScenarioId: scenario.id,
  }));
  return {
    vocabulary,
    questions,
    usedVocabIds: [...summary.lexicon.filter((l) => l.used).map((l) => l.seed.id), ...summary.codexReused],
    usedQuestionIds: summary.patterns.filter((p) => p.used).map((p) => p.seed.id),
  };
}

export type CodexUnlocks = ReturnType<typeof codexUnlocks>;
