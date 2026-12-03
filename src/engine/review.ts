// Daily Review: Leitner spaced repetition over the player's Codex.
import type { Codex, QuestionPatternEntry, SrsState, VocabEntry } from '../types/game';
import { LEXICON_INDEX, PATTERN_INDEX } from '../data/scenarios';
import { analyzeQuestions } from './questions';
import { detectLanguage } from './language';
import { seededRandom } from './challenges';
import { findPhrase, normalize, tokenize } from './text';

/** Days until the next review for each box (0 = new … 5 = mastered). */
export const SRS_INTERVALS = [0, 1, 2, 4, 7, 15] as const;
export const MAX_BOX = SRS_INTERVALS.length - 1;
export const REVIEW_SIZE = 8;

export const newSrs = (day: number): SrsState => ({ box: 0, due: day, reviews: 0, correct: 0 });

/** Leitner step: right answers climb a box, misses drop back to box 1 (due tomorrow). */
export function nextSrs(srs: SrsState, correct: boolean, day: number): SrsState {
  const box = correct ? Math.min(MAX_BOX, srs.box + 1) : 1;
  return {
    box,
    due: day + (correct ? SRS_INTERVALS[box] : 1),
    reviews: srs.reviews + 1,
    correct: srs.correct + (correct ? 1 : 0),
  };
}

type Entry = { type: 'word'; entry: VocabEntry } | { type: 'pattern'; entry: QuestionPatternEntry };

interface Base {
  id: string;
  entryId: string;
  entryType: 'word' | 'pattern';
  prompt: string;
  /** Spanish support line (shown with the Español toggle). */
  promptEs?: string;
  /** Shown after answering. */
  explanation: string;
}

export type ReviewExercise =
  | (Base & { kind: 'choice'; options: string[]; answer: number })
  | (Base & { kind: 'type'; accept: string[]; answer: string; sentence?: string })
  | (Base & { kind: 'produce'; pattern: string; example: string });

export interface ReviewPlan {
  exercises: ReviewExercise[];
  /** Nothing was due: this is extra practice that doesn't move items between boxes. */
  extraPractice: boolean;
  dueCount: number;
}

export function dueEntries(codex: Codex, day: number): Entry[] {
  const all: Entry[] = [
    ...Object.values(codex.vocabulary).map((entry) => ({ type: 'word' as const, entry })),
    ...Object.values(codex.questions).map((entry) => ({ type: 'pattern' as const, entry })),
  ];
  return all
    .filter((e) => e.entry.srs.due <= day)
    .sort((a, b) => a.entry.srs.due - b.entry.srs.due || a.entry.srs.box - b.entry.srs.box);
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickOptions(correct: string, pool: string[], rand: () => number): { options: string[]; answer: number } {
  const distractors = shuffle([...new Set(pool.filter((p) => p !== correct))], rand).slice(0, 3);
  const options = shuffle([correct, ...distractors], rand);
  return { options, answer: options.indexOf(correct) };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Blanks the first form of the term found in the example sentence. */
function blankOut(example: string, forms: string[]): { sentence: string; removed: string } | null {
  for (const form of [...forms].sort((a, b) => b.length - a.length)) {
    const words = form.split(' ').filter(Boolean);
    if (!words.length) continue;
    const re = new RegExp(`\\b${words.map(escapeRe).join('[\\s-]+')}\\w{0,3}\\b`, 'i');
    const m = example.match(re);
    if (m && m.index !== undefined) {
      return { sentence: `${example.slice(0, m.index)}_____${example.slice(m.index + m[0].length)}`, removed: m[0] };
    }
  }
  return null;
}

function wordExercise(entry: VocabEntry, codex: Codex, rand: () => number, i: number): ReviewExercise {
  const forms = LEXICON_INDEX[entry.id]?.seed.forms ?? [normalize(entry.term)];
  const base = { id: `${entry.id}-${i}`, entryId: entry.id, entryType: 'word' as const, explanation: `“${entry.example}”` };
  const termPool = [
    ...Object.values(codex.vocabulary).map((v) => v.term),
    ...Object.values(LEXICON_INDEX).map((l) => l.seed.term),
  ];

  // Recall in English from the Spanish meaning (well-known items).
  if (entry.srs.box >= 3 && entry.meaningEs) {
    return {
      ...base,
      kind: 'type',
      prompt: `How do you say “${entry.meaningEs}” in English?`,
      promptEs: `¿Cómo se dice «${entry.meaningEs}» en inglés?`,
      accept: forms,
      answer: entry.term,
    };
  }
  // Gap-fill in context.
  if (entry.srs.box === 2) {
    const blank = blankOut(entry.example, forms);
    if (blank) {
      return {
        ...base,
        kind: 'type',
        prompt: `Complete the sentence (${entry.meaning}):`,
        promptEs: `Completa la frase (${entry.meaningEs}).`,
        sentence: blank.sentence,
        accept: [normalize(blank.removed), ...forms],
        answer: blank.removed,
      };
    }
  }
  // Recognition: meaning → phrase.
  return {
    ...base,
    kind: 'choice',
    prompt: `Which phrase means “${entry.meaning}”?`,
    promptEs: `¿Qué expresión significa «${entry.meaningEs}»?`,
    ...pickOptions(entry.term, termPool, rand),
  };
}

function patternExercise(entry: QuestionPatternEntry, codex: Codex, rand: () => number, i: number): ReviewExercise {
  const base = { id: `${entry.id}-${i}`, entryId: entry.id, entryType: 'pattern' as const, explanation: `“${entry.example}”` };
  if (entry.srs.box >= 2) {
    return {
      ...base,
      kind: 'produce',
      prompt: `Write your own question with “${entry.pattern}” — ${entry.use.charAt(0).toLowerCase()}${entry.use.slice(1)}`,
      promptEs: `Escribe tu propia pregunta con «${entry.pattern}»: ${entry.useEs}`,
      pattern: entry.pattern,
      example: entry.example,
    };
  }
  const pool = [
    ...Object.values(codex.questions).map((p) => p.pattern),
    ...Object.values(PATTERN_INDEX).map((p) => p.seed.pattern),
  ];
  return {
    ...base,
    kind: 'choice',
    prompt: `Which question pattern would you use to: ${entry.use.charAt(0).toLowerCase()}${entry.use.slice(1)}`,
    promptEs: `¿Qué patrón usarías para: ${entry.useEs.charAt(0).toLowerCase()}${entry.useEs.slice(1)}`,
    ...pickOptions(entry.pattern, pool, rand),
  };
}

/** Builds today's review: due items first; if nothing is due, light extra practice. */
export function buildReview(codex: Codex, day: number, seed = day): ReviewPlan {
  const rand = seededRandom(seed * 31 + 17);
  const due = dueEntries(codex, day);
  let chosen = due.slice(0, REVIEW_SIZE);
  const extraPractice = chosen.length === 0;
  if (extraPractice) {
    const all: Entry[] = [
      ...Object.values(codex.vocabulary).map((entry) => ({ type: 'word' as const, entry })),
      ...Object.values(codex.questions).map((entry) => ({ type: 'pattern' as const, entry })),
    ];
    chosen = shuffle(all, rand).slice(0, 5);
  }
  const exercises = shuffle(chosen, rand).map((e, i) =>
    e.type === 'word' ? wordExercise(e.entry, codex, rand, i) : patternExercise(e.entry, codex, rand, i),
  );
  return { exercises, extraPractice, dueCount: due.length };
}

/** Typed answers: forgiving about case, punctuation, contractions and small typos. */
export function gradeTyped(ex: Extract<ReviewExercise, { kind: 'type' }>, answer: string): boolean {
  const tokens = tokenize(answer);
  if (!tokens.length || tokens.length > 12) return false;
  return normalize(answer) === normalize(ex.answer) || findPhrase(tokens, ex.accept) !== null;
}

/** Produced questions: English, a real question, and the pattern actually used. */
export function gradeProduce(
  ex: Extract<ReviewExercise, { kind: 'produce' }>,
  answer: string,
): { ok: boolean; reason: string } {
  const tokens = tokenize(answer);
  if (tokens.length < 4) return { ok: false, reason: 'Write a full question (4+ words).' };
  if (detectLanguage(answer) === 'es') return { ok: false, reason: 'Write it in English.' };
  if (!analyzeQuestions(answer).isQuestion) return { ok: false, reason: 'Make it a question.' };
  const seed = PATTERN_INDEX[ex.entryId]?.seed;
  const usesPattern = seed
    ? Boolean(seed.detect?.test(normalize(answer)) || (seed.forms && findPhrase(tokens, seed.forms)))
    : findPhrase(tokens, [normalize(ex.pattern.replace(/[…?]/g, ' ').trim())]) !== null;
  return usesPattern ? { ok: true, reason: 'Great — that uses the pattern correctly.' } : { ok: false, reason: `Use the pattern “${ex.pattern}”.` };
}

export interface ReviewResult {
  entryId: string;
  entryType: 'word' | 'pattern';
  correct: boolean;
}

/** Coins/XP for a finished review. Full rewards once per day; extra rounds pay less. */
export function reviewReward(results: readonly ReviewResult[], repeatToday: boolean) {
  const correct = results.filter((r) => r.correct).length;
  const perfect = results.length > 0 && correct === results.length;
  const coins = correct * 4 + (perfect ? 10 : 0);
  const xp = correct * 6 + (perfect ? 10 : 0);
  return repeatToday
    ? { coins: Math.round(coins * 0.3), xp: Math.round(xp * 0.5), correct, perfect }
    : { coins, xp, correct, perfect };
}
