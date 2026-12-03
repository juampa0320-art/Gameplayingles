// Adaptive difficulty: reads the player's recent sessions and tunes the
// next encounter (NPC complexity, hint budget, pass bar, rewards, objectives).
import type { CefrTier, DifficultyMode, DifficultyPreference, SessionStat } from '../types/game';
import type { Objective, Scenario } from '../types/scenario';
import { tierIndex } from '../data/tiers';
import type { TurnEvaluation } from './evaluate';

/** How many recent scenario sessions shape the profile. */
const WINDOW = 6;
/** Codex words reused per session that count as "full" reuse. */
const REUSE_TARGET = 2;
/** Hints per step that count as "full" reliance. */
const HINT_FULL = 1;

export interface SkillProfile {
  sessions: number;
  /** 0–1: requested question forms produced correctly. */
  questionAccuracy: number;
  /** 0–1: Codex words reused from other scenarios. */
  codexReuse: number;
  /** 0–1: share of steps that needed hints. */
  hintReliance: number;
  /** 0–100 average reply score. */
  recentScore: number;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function skillProfile(sessions: readonly SessionStat[]): SkillProfile {
  const recent = sessions.slice(-WINDOW);
  const accuracies = recent.map((s) => s.questionAccuracy).filter((a): a is number => a !== null);
  return {
    sessions: recent.length,
    questionAccuracy: accuracies.length ? mean(accuracies) : 0,
    codexReuse: clamp01(mean(recent.map((s) => s.codexReused)) / REUSE_TARGET),
    hintReliance: clamp01(mean(recent.map((s) => s.hintsPerStep)) / HINT_FULL),
    recentScore: Math.round(mean(recent.map((s) => s.score))),
  };
}

export interface Difficulty {
  mode: DifficultyMode;
  /** Chosen automatically (true) or set by the player in Settings. */
  auto: boolean;
  npcStyle: 'base' | 'advanced';
  freeHints: number;
  /** Minimum reply score to move on (0 = only the required checks matter). */
  passScore: number;
  rewardMultiplier: number;
  /** Extra objectives added by the engine (e.g. Codex reuse in Challenge mode). */
  extraObjectives: Objective[];
  reasons: string[];
}

export const MODE_INFO: Record<DifficultyMode, { label: string; icon: string; summary: string }> = {
  support: { label: 'Support', icon: '🌱', summary: '3 free hints, gentler pass bar, slightly lower rewards.' },
  standard: { label: 'Standard', icon: '🎯', summary: '2 free hints and the normal pass bar.' },
  challenge: {
    label: 'Challenge',
    icon: '🔥',
    summary: 'Native-speed NPCs, 1 free hint, a higher pass bar and a Codex-reuse goal — for 25% more rewards.',
  },
};

/** Picks a mode from the skill profile (used when the preference is "auto"). */
export function chooseMode(
  profile: SkillProfile,
  playerTier: CefrTier,
  scenarioTier: CefrTier,
): { mode: DifficultyMode; reasons: string[] } {
  if (profile.sessions < 2) {
    return { mode: 'standard', reasons: ['Play a couple of scenarios so the coach can learn your strengths.'] };
  }
  const gap = tierIndex(scenarioTier) - tierIndex(playerTier);
  const pct = (x: number) => `${Math.round(x * 100)}%`;

  const struggling = profile.recentScore < 60 || profile.hintReliance >= 0.6 || profile.questionAccuracy < 0.4;
  if (struggling) {
    const reasons = [];
    if (profile.recentScore < 60) reasons.push(`Recent replies average ${profile.recentScore}/100.`);
    if (profile.hintReliance >= 0.6) reasons.push(`Hints were needed on ${pct(profile.hintReliance)} of steps.`);
    if (profile.questionAccuracy < 0.4) reasons.push(`Question forms landed ${pct(profile.questionAccuracy)} of the time.`);
    return { mode: 'support', reasons };
  }

  const strong = profile.questionAccuracy >= 0.75 && profile.hintReliance <= 0.25 && profile.recentScore >= 80;
  if (strong && gap < 2) {
    return {
      mode: 'challenge',
      reasons: [
        `Question accuracy ${pct(profile.questionAccuracy)}, average score ${profile.recentScore}/100.`,
        `You rarely need hints (${pct(profile.hintReliance)} of steps).`,
      ],
    };
  }
  return {
    mode: 'standard',
    reasons:
      strong && gap >= 2
        ? ['This scenario is well above your level, so it stays at Standard.']
        : ['Solid progress — keep raising question accuracy and Codex reuse to unlock Challenge mode.'],
  };
}

export function difficultyFor(args: {
  profile: SkillProfile;
  preference: DifficultyPreference;
  playerTier: CefrTier;
  scenario: Scenario;
  /** Codex words the player owns from OTHER scenarios. */
  otherCodexWords: number;
}): Difficulty {
  const { profile, preference, playerTier, scenario, otherCodexWords } = args;
  const auto = preference === 'auto';
  const { mode, reasons } = auto
    ? chooseMode(profile, playerTier, scenario.tier)
    : { mode: preference, reasons: ['Set manually in Settings.'] };

  const aboveScenario = tierIndex(playerTier) > tierIndex(scenario.tier);
  const extraObjectives: Objective[] =
    mode === 'challenge' && otherCodexWords >= 2
      ? [{ id: 'codex-reuse', kind: 'codex', count: 2, label: 'Reuse 2 words from your Codex' }]
      : [];

  return {
    mode,
    auto,
    npcStyle: mode === 'challenge' || aboveScenario ? 'advanced' : 'base',
    freeHints: mode === 'support' ? 3 : mode === 'challenge' ? 1 : 2,
    passScore: mode === 'challenge' ? 45 : 0,
    rewardMultiplier: mode === 'support' ? 0.9 : mode === 'challenge' ? 1.25 : 1,
    extraObjectives,
    reasons: aboveScenario ? [...reasons, 'You are above this level, so the NPC speaks faster and more idiomatically.'] : reasons,
  };
}

/** Challenge mode: a reply that is understood but very thin doesn't pass yet. */
export function applyPassBar(evaluation: TurnEvaluation, difficulty: Pick<Difficulty, 'passScore'>): TurnEvaluation {
  if (!evaluation.passed || evaluation.score >= difficulty.passScore) return evaluation;
  return {
    ...evaluation,
    passed: false,
    missed: [
      {
        label: 'Challenge bar',
        tip: `Challenge mode: aim for ${difficulty.passScore}+ — use the requested question form or a target phrase.`,
        kind: 'challenge',
        required: true,
      },
      ...evaluation.missed,
    ],
  };
}
