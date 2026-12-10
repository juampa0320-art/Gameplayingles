import type {
  CefrTier,
  ChallengeKind,
  Codex,
  DailyChallenge,
  DifficultyMode,
  GameState,
  QuestionPatternEntry,
  ScenarioProgress,
  SessionStat,
  SrsState,
  VocabEntry,
} from '../types/game';
import type { QuestionType, ScenarioId } from '../types/scenario';
import { isUpgradeId } from '../data/upgrades';
import { isScenarioId } from '../data/scenarios';
import { TIERS, tierFor, tierIndex } from '../data/tiers';
import { computeQol } from '../data/qol';
import { generateChallenges } from '../engine/challenges';
import { QUESTION_TYPE_LABELS } from '../engine/questions';
import { createInitialState, MAX_SESSIONS, SAVE_VERSION } from './initialState';
import { MAX_NAME_LENGTH } from './gameReducer';
import { erase, persist, readLocalCopy } from './persistence';

const STORAGE_KEY = 'fluent-life:save';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const toCount = (v: unknown, fallback: number, min = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.round(v)) : fallback;

const isTier = (v: unknown): v is CefrTier => TIERS.some((t) => t.id === v);

const isQuestionType = (v: unknown): v is QuestionType => typeof v === 'string' && v in QUESTION_TYPE_LABELS;

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

/** Missing SRS data (v2 saves): the item is due right away. */
function sanitizeSrs(raw: unknown, addedOnDay: number): SrsState {
  const r = isRecord(raw) ? raw : {};
  return {
    box: Math.min(5, toCount(r.box, 0)),
    due: toCount(r.due, addedOnDay),
    reviews: toCount(r.reviews, 0),
    correct: toCount(r.correct, 0),
  };
}

const MODES: DifficultyMode[] = ['support', 'standard', 'challenge'];
const CHALLENGE_KINDS: ChallengeKind[] = ['indirect', 'questions', 'codex-reuse', 'low-hints', 'three-stars', 'first-try', 'review', 'stretch', 'lab'];

function sanitizeSessions(raw: unknown): SessionStat[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .filter((r) => isScenarioId(r.scenarioId))
    .map((r) => ({
      day: toCount(r.day, 1, 1),
      scenarioId: r.scenarioId as SessionStat['scenarioId'],
      score: Math.min(100, toCount(r.score, 0)),
      questionAccuracy:
        typeof r.questionAccuracy === 'number' && Number.isFinite(r.questionAccuracy)
          ? Math.min(1, Math.max(0, r.questionAccuracy))
          : null,
      codexReused: toCount(r.codexReused, 0),
      hintsPerStep: typeof r.hintsPerStep === 'number' && Number.isFinite(r.hintsPerStep) ? Math.min(2, Math.max(0, r.hintsPerStep)) : 0,
      stars: Math.min(3, toCount(r.stars, 0)),
      mode: MODES.includes(r.mode as DifficultyMode) ? (r.mode as DifficultyMode) : 'standard',
      ai: r.ai === true,
    }))
    .slice(-MAX_SESSIONS);
}

function sanitizeChallenges(raw: unknown): DailyChallenge[] | null {
  if (!Array.isArray(raw)) return null;
  const out = raw.filter(isRecord).flatMap((c): DailyChallenge[] =>
    typeof c.id === 'string' && typeof c.label === 'string' && CHALLENGE_KINDS.includes(c.kind as ChallengeKind)
      ? [
          {
            id: c.id,
            kind: c.kind as ChallengeKind,
            label: c.label,
            target: toCount(c.target, 1, 1),
            progress: toCount(c.progress, 0),
            param: toCount(c.param, 0),
            coins: toCount(c.coins, 0),
            xp: toCount(c.xp, 0),
            done: c.done === true,
          },
        ]
      : [],
  );
  return out.length ? out : null;
}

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
          srs: sanitizeSrs(e.srs, toCount(e.addedOnDay, 1, 1)),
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
          srs: sanitizeSrs(e.srs, toCount(e.addedOnDay, 1, 1)),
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
  const stats = isRecord(raw.stats) ? raw.stats : {};
  const daily = isRecord(raw.daily) ? raw.daily : {};
  const review = isRecord(raw.review) ? raw.review : {};
  const practice = isRecord(raw.practice) ? raw.practice : {};
  const day = toCount(p.day, base.player.day, 1);
  const qol = computeQol(owned);
  const earned = tierFor(xp, qol);
  // Never demote a stored tier; older saves fall back to what XP + QoL earn.
  const tier = isTier(p.tier) ? (tierIndex(p.tier) >= tierIndex(earned) ? p.tier : earned) : earned;
  const vocabulary = sanitizeVocab(codex.vocabulary);
  const questions = sanitizePatterns(codex.questions);
  const hasCodex = Object.keys(vocabulary).length + Object.keys(questions).length > 0;
  const challenges = toCount(daily.day, 0) === day ? sanitizeChallenges(daily.challenges) : null;

  return {
    version: SAVE_VERSION,
    player: {
      name,
      xp,
      tier,
      coins: toCount(p.coins, base.player.coins),
      day,
    },
    inventory: { owned },
    codex: { vocabulary, questions } satisfies Codex,
    progress: { scenarios: sanitizeProgress(progress.scenarios) },
    stats: {
      sessions: sanitizeSessions(stats.sessions),
      scenariosCompleted: toCount(stats.scenariosCompleted, 0),
      reviewsCompleted: toCount(stats.reviewsCompleted, 0),
      itemsReviewed: toCount(stats.itemsReviewed, 0),
      drillsCompleted: toCount(stats.drillsCompleted, 0),
      chatMessages: toCount(stats.chatMessages, 0),
    },
    daily: { day, challenges: challenges ?? generateChallenges(day, tierIndex(tier), hasCodex) },
    review: { lastDay: toCount(review.lastDay, 0) },
    practice: {
      listeningDay: toCount(practice.listeningDay, 0),
      speakingDay: toCount(practice.speakingDay, 0),
      chatDay: toCount(practice.chatDay, 0),
      chatRewardedToday: toCount(practice.chatRewardedToday, 0),
    },
  };
}

/** Synchronous first load from localStorage; GameProvider then checks the backup copy. */
export function loadGame(): GameState {
  const local = readLocalCopy();
  if (!local) {
    // Keep an unreadable save aside instead of silently overwriting it.
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) localStorage.setItem(`${STORAGE_KEY}-unreadable`, stored);
    } catch {
      // Storage unavailable.
    }
    return createInitialState();
  }
  try {
    return sanitize(local.raw);
  } catch {
    return createInitialState();
  }
}

/** Saves to localStorage and the IndexedDB backup (see persistence.ts). */
export function saveGame(state: GameState, force = false): void {
  persist(state, force);
}

export function clearSave(): void {
  erase();
}
