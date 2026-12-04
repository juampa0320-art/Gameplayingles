// Listening (dictation) and speaking (shadowing) drills, built from the game's
// own dialogue and the player's Codex, sized to their CEFR level.
import type { CefrTier, Codex } from '../types/game';
import { SCENARIOS } from '../data/scenarios';
import { tierIndex } from '../data/tiers';
import { seededRandom } from './challenges';
import { interpolate, splitSentences, tokenize } from './text';

const CODEX_SOURCE = 'Your Codex';

export type DrillKind = 'listening' | 'speaking';

export interface DrillItem {
  id: string;
  text: string;
  /** Where the sentence comes from (scenario title or "Your Codex"). */
  source: string;
}

export const DRILL_SIZE: Record<DrillKind, number> = { listening: 6, speaking: 5 };
/** Word accuracy needed for an item to count as passed. */
export const PASS_MARK: Record<DrillKind, number> = { listening: 0.8, speaking: 0.75 };

/** Sentence length window (in words) by CEFR level: longer, denser lines unlock as you rise. */
const MAX_WORDS = [12, 15, 19, 24, 28];
const MIN_WORDS = [4, 5, 6, 7, 8];

const clean = (text: string, name: string) =>
  interpolate(text, name)
    .replace(/\s+/g, ' ')
    .replace(/\s*—\s*/g, ' — ')
    .trim();

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The whole line plus each of its sentences, so long turns still yield short drill items. */
function pieces(id: string, text: string, source: string, name: string): DrillItem[] {
  const full = clean(text, name);
  const sentences = splitSentences(full);
  const out: DrillItem[] = [{ id, text: full, source }];
  if (sentences.length > 1) sentences.forEach((sentence, k) => out.push({ id: `${id}-${k}`, text: sentence, source }));
  return out;
}

function candidates(kind: DrillKind, tier: CefrTier, codex: Codex, name: string): DrillItem[] {
  const level = Math.max(0, tierIndex(tier));
  const items: DrillItem[] = [];
  for (const s of SCENARIOS) {
    const gap = tierIndex(s.tier) - level;
    if (gap > 1) continue; // at most one level above the player
    s.steps.forEach((step, i) => {
      const id = `${s.id}-${i}`;
      if (kind === 'listening') {
        items.push(...pieces(`${id}-npc`, step.npc, s.title, name));
        if (gap <= 0) items.push(...pieces(`${id}-adv`, step.npcAdvanced, `${s.title} · native speed`, name));
      } else {
        if (level === 0) items.push(...pieces(`${id}-b1`, step.ladder.b1, `${s.title} · simple answer`, name));
        items.push(...pieces(`${id}-b2`, step.ladder.b2, `${s.title} · natural answer`, name));
        if (gap <= 0 && level >= 2) items.push(...pieces(`${id}-c2`, step.ladder.c2, `${s.title} · native-like answer`, name));
      }
    });
  }
  for (const entry of [...Object.values(codex.vocabulary), ...Object.values(codex.questions)]) {
    if (entry.example) items.push({ id: `codex-${entry.id}`, text: clean(entry.example, name), source: CODEX_SOURCE });
  }
  const max = MAX_WORDS[level];
  const min = MIN_WORDS[level];
  const seen = new Set<string>();
  return items.filter((item) => {
    const words = tokenize(item.text).length;
    const key = tokenize(item.text).join(' ');
    // Codex sentences are the player's own words: any length from 4 up is fair game.
    const lower = item.source === CODEX_SOURCE ? MIN_WORDS[0] : min;
    if (words < lower || words > max || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Picks today's drill, mixing in Codex sentences so learned words keep coming back. */
export function buildDrill(kind: DrillKind, tier: CefrTier, codex: Codex, name: string, seed: number): DrillItem[] {
  const rand = seededRandom(seed * 97 + (kind === 'listening' ? 11 : 23));
  const pool = candidates(kind, tier, codex, name);
  const fromCodex = shuffle(pool.filter((i) => i.source === CODEX_SOURCE), rand);
  const fromScenes = shuffle(pool.filter((i) => i.source !== CODEX_SOURCE), rand);
  const size = DRILL_SIZE[kind];
  const codexShare = Math.min(fromCodex.length, Math.floor(size / 2));
  return shuffle([...fromCodex.slice(0, codexShare), ...fromScenes.slice(0, size - codexShare)], rand);
}

/** Full rewards once per day for each kind; extra rounds pay less. */
export function drillReward(kind: DrillKind, passed: number, total: number, repeatToday: boolean) {
  const perfect = total > 0 && passed === total;
  const coins = passed * (kind === 'speaking' ? 5 : 4) + (perfect ? 10 : 0);
  const xp = passed * (kind === 'speaking' ? 8 : 6) + (perfect ? 10 : 0);
  return repeatToday ? { coins: Math.round(coins * 0.3), xp: Math.round(xp * 0.5), perfect } : { coins, xp, perfect };
}
