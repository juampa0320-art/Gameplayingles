// Daily challenges: a small, tier-scaled set of goals for each in-game day.
import type { ChallengeKind, DailyChallenge } from '../types/game';

/** Per-encounter numbers that daily challenges track. */
export interface EncounterMetrics {
  questions: number;
  indirect: number;
  firstTry: number;
  codexReused: number;
  hintsUsed: number;
  stars: number;
  /** Scenario tier index minus the player's tier index. */
  levelGap: number;
}

/** Small deterministic PRNG so a day's challenges are stable across reloads. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Template {
  kind: ChallengeKind;
  eligible: (tier: number, hasCodex: boolean) => boolean;
  build: (tier: number) => { label: string; target: number; param?: number };
}

const TEMPLATES: Template[] = [
  {
    kind: 'indirect',
    eligible: () => true,
    build: (t) => ({ label: `Ask ${2 + t} indirect questions`, target: 2 + t }),
  },
  {
    kind: 'questions',
    eligible: () => true,
    build: (t) => ({ label: `Ask ${4 + 2 * t} questions in conversations`, target: 4 + 2 * t }),
  },
  {
    kind: 'codex-reuse',
    eligible: (_t, hasCodex) => hasCodex,
    build: (t) => ({ label: `Reuse ${1 + t} Codex words from other scenarios`, target: 1 + t }),
  },
  {
    kind: 'low-hints',
    eligible: () => true,
    build: (t) => {
      const max = t >= 3 ? 0 : 1;
      return { label: max === 0 ? 'Finish a scenario without hints' : 'Finish a scenario using at most 1 hint', target: 1, param: max };
    },
  },
  {
    kind: 'three-stars',
    eligible: () => true,
    build: (t) => {
      const n = 1 + Math.floor(t / 2);
      return { label: `Earn 3 stars in ${n} scenario${n > 1 ? 's' : ''}`, target: n };
    },
  },
  {
    kind: 'first-try',
    eligible: () => true,
    build: (t) => ({ label: `Get ${3 + t} replies right on the first try`, target: 3 + t }),
  },
  {
    kind: 'review',
    eligible: (_t, hasCodex) => hasCodex,
    build: () => ({ label: 'Score 80%+ in the Daily Review', target: 1 }),
  },
  {
    kind: 'stretch',
    eligible: (t) => t < 3,
    build: () => ({ label: 'Complete a scenario above your level', target: 1 }),
  },
  {
    kind: 'lab',
    eligible: () => true,
    build: (t) => ({ label: `Score ${t >= 3 ? 90 : 80}%+ in a Listening or Speaking drill`, target: 1, param: t >= 3 ? 90 : 80 }),
  },
];

/** 2 challenges at B1–B1+/B2, 3 from B2+ upward; rewards scale with the tier. */
export function generateChallenges(day: number, tier: number, hasCodex: boolean): DailyChallenge[] {
  const rand = seededRandom(day * 7919 + tier * 104729);
  const pool = TEMPLATES.filter((t) => t.eligible(tier, hasCodex))
    .map((t) => ({ t, r: rand() }))
    .sort((a, b) => a.r - b.r)
    .map(({ t }) => t);
  const count = tier <= 1 ? 2 : 3;
  return pool.slice(0, count).map(({ kind, build }) => {
    const { label, target, param = 0 } = build(tier);
    return {
      id: `${day}-${kind}`,
      kind,
      label,
      target,
      param,
      progress: 0,
      coins: 25 + 15 * tier,
      xp: 30 + 20 * tier,
      done: false,
    };
  });
}

function advance(c: DailyChallenge, by: number): DailyChallenge {
  if (c.done || by <= 0) return c;
  const progress = Math.min(c.target, c.progress + by);
  return { ...c, progress, done: progress >= c.target };
}

/** Applies a finished scenario to today's challenges. */
export function applyEncounter(challenges: readonly DailyChallenge[], m: EncounterMetrics): DailyChallenge[] {
  return challenges.map((c) => {
    switch (c.kind) {
      case 'indirect':
        return advance(c, m.indirect);
      case 'questions':
        return advance(c, m.questions);
      case 'codex-reuse':
        return advance(c, m.codexReused);
      case 'low-hints':
        return advance(c, m.hintsUsed <= c.param ? 1 : 0);
      case 'three-stars':
        return advance(c, m.stars === 3 ? 1 : 0);
      case 'first-try':
        return advance(c, m.firstTry);
      case 'stretch':
        return advance(c, m.levelGap > 0 ? 1 : 0);
      case 'review':
      case 'lab':
        return c;
    }
  });
}

/** Applies a finished Daily Review (accuracy 0–1). */
export function applyReview(challenges: readonly DailyChallenge[], accuracy: number): DailyChallenge[] {
  return challenges.map((c) => (c.kind === 'review' ? advance(c, accuracy >= 0.8 ? 1 : 0) : c));
}

/** Applies a finished Lab drill (accuracy 0–1). */
export function applyDrill(challenges: readonly DailyChallenge[], accuracy: number): DailyChallenge[] {
  return challenges.map((c) => (c.kind === 'lab' ? advance(c, accuracy * 100 >= (c.param || 80) ? 1 : 0) : c));
}
