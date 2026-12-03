import type { LexiconSeed } from '../../types/scenario';

/** Turns a Codex term like "a loaf of (bread)" or "as long as / provided that" into insertable text. */
export const insertableTerm = (l: LexiconSeed) =>
  l.term.split(' / ')[0].replace(/\s*\([^)]*\)/g, '').replace(/…/g, '').trim();
