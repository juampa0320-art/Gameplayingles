// Text utilities shared by the offline coach: normalization, tokenizing
// and forgiving (typo-tolerant) phrase matching.

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\bain't\b/g, 'is not'],
  [/\b(\w+)n't\b/g, '$1 not'],
  [/\bi'm\b/g, 'i am'],
  [/\blet's\b/g, 'let us'],
  [/\b(\w+)'re\b/g, '$1 are'],
  [/\b(\w+)'ve\b/g, '$1 have'],
  [/\b(\w+)'ll\b/g, '$1 will'],
  [/\b(\w+)'d\b/g, '$1 would'],
  // "the heating's been…" → "the heating has been…"
  [/\b(\w+)'s (been|got|gone|had|done|made|taken|seen|broken|stopped)\b/g, '$1 has $2'],
  [/\b(it|that|what|where|there|here|who|how|he|she|this|when|why)'s\b/g, '$1 is'],
];

/** Lowercase, straight quotes, expanded contractions, no accents or punctuation. */
export function normalize(text: string): string {
  let s = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'");
  for (const [re, to] of CONTRACTIONS) s = s.replace(re, to);
  return s
    .replace(/'/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const tokenize = (text: string): string[] => {
  const n = normalize(text);
  return n ? n.split(' ') : [];
};

export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Exact, inflected (restock → restocked) or a small typo on longer words. */
export function wordMatches(word: string, target: string): boolean {
  if (word === target) return true;
  if (target.length >= 4 && word.startsWith(target) && word.length - target.length <= 3) return true;
  if (target.length >= 5) {
    const allowed = target.length >= 9 ? 2 : 1;
    return editDistance(word, target, allowed) <= allowed;
  }
  return false;
}

const phraseCache = new Map<string, string[]>();
const phraseTokens = (phrase: string): string[] => {
  let t = phraseCache.get(phrase);
  if (!t) {
    t = tokenize(phrase);
    phraseCache.set(phrase, t);
  }
  return t;
};

/** Does the phrase appear (as contiguous words) in the tokens? */
export function hasPhrase(tokens: readonly string[], phrase: string): boolean {
  const target = phraseTokens(phrase);
  if (!target.length || target.length > tokens.length) return false;
  outer: for (let i = 0; i <= tokens.length - target.length; i++) {
    for (let j = 0; j < target.length; j++) {
      if (!wordMatches(tokens[i + j], target[j])) continue outer;
    }
    return true;
  }
  return false;
}

/** First phrase from the list found in the tokens, or null. */
export function findPhrase(tokens: readonly string[], phrases: readonly string[]): string | null {
  for (const p of phrases) if (hasPhrase(tokens, p)) return p;
  return null;
}

export const interpolate = (text: string, name: string) => text.replace(/\{name\}/g, name || 'friend');

/** Splits raw text into sentences, keeping their end punctuation. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
