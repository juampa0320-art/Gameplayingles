// Word-level comparison for dictation and shadowing (pronunciation) drills.
import { tokenize, wordMatches } from '../engine/text';

export type WordStatus = 'ok' | 'close' | 'missed';

export interface SpeechComparison {
  /** 0–1 share of target words the player got. */
  accuracy: number;
  /** Target words, in order, with how each one landed. */
  words: { word: string; status: WordStatus }[];
  /** Words the player said/typed that aren't in the target. */
  extra: string[];
}

// Spelled-out numbers so "two" and "2" match in dictation and speech.
const NUMBERS: Record<string, string> = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven',
  '8': 'eight', '9': 'nine', '10': 'ten', '20': 'twenty', '100': 'hundred',
};
const norm = (w: string) => NUMBERS[w] ?? w;

function same(a: string, b: string): WordStatus | null {
  const x = norm(a);
  const y = norm(b);
  if (x === y) return 'ok';
  return wordMatches(x, y) || wordMatches(y, x) ? 'close' : null;
}

/** Aligns heard words to the target with an LCS, tolerant of small typos/mis-hearings. */
export function compareSpeech(target: string, heard: string): SpeechComparison {
  const t = tokenize(target);
  const h = tokenize(heard);
  const dp = Array.from({ length: t.length + 1 }, () => new Array<number>(h.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--) {
    for (let j = h.length - 1; j >= 0; j--) {
      dp[i][j] = same(t[i], h[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const words: SpeechComparison['words'] = [];
  const extra: string[] = [];
  let i = 0;
  let j = 0;
  while (i < t.length && j < h.length) {
    const status = same(t[i], h[j]);
    if (status && dp[i][j] === dp[i + 1][j + 1] + 1) {
      words.push({ word: t[i], status });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      words.push({ word: t[i++], status: 'missed' });
    } else {
      extra.push(h[j++]);
    }
  }
  while (i < t.length) words.push({ word: t[i++], status: 'missed' });
  while (j < h.length) extra.push(h[j++]);

  const got = words.reduce((sum, w) => sum + (w.status === 'ok' ? 1 : w.status === 'close' ? 0.75 : 0), 0);
  return { accuracy: t.length ? got / t.length : 0, words, extra };
}
