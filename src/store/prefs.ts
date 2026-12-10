// Device preferences (not game progress): Spanish help, difficulty, AI settings.
// A tiny external store so every component sees changes immediately.
import { useSyncExternalStore } from 'react';
import type { DifficultyPreference } from '../types/game';
import { AI_MODELS, DEFAULT_AI_MODEL, type AiModelId } from '../ai/models';

export interface AiPrefs {
  enabled: boolean;
  model: AiModelId;
  /** Keep the key after the browser closes (localStorage) vs this session only. */
  remember: boolean;
}

export interface VoicePrefs {
  /** Read character lines aloud automatically. */
  autoPlay: boolean;
  /** Listening practice: hide character text until you've heard it. */
  listenFirst: boolean;
  /** 0.75 slow · 0.9 relaxed · 1 natural */
  rate: number;
  voiceURI: string | null;
  /** Accent the speech recogniser listens for. */
  micLang: 'en-US' | 'en-GB';
}

export interface Prefs {
  spanishHelp: boolean;
  difficulty: DifficultyPreference;
  ai: AiPrefs;
  voice: VoicePrefs;
  /** Whether an API key is stored (the key itself is never part of this snapshot). */
  hasKey: boolean;
}

const PREFS_KEY = 'fluent-life:prefs';
const API_KEY = 'fluent-life:anthropic-key';
const LEGACY_SPANISH_KEY = 'fluent-life:spanish-help';

const DIFFICULTIES: DifficultyPreference[] = ['auto', 'support', 'standard', 'challenge'];

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function readKey(): string {
  return safe(() => localStorage.getItem(API_KEY) ?? sessionStorage.getItem(API_KEY) ?? '', '');
}

function load(): Prefs {
  const raw = safe(() => JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as unknown, null);
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ai = (r.ai && typeof r.ai === 'object' ? r.ai : {}) as Record<string, unknown>;
  const legacySpanish = safe(() => localStorage.getItem(LEGACY_SPANISH_KEY) === '1', false);
  const voice = (r.voice && typeof r.voice === 'object' ? r.voice : {}) as Record<string, unknown>;
  const rate = typeof voice.rate === 'number' && Number.isFinite(voice.rate) ? Math.min(1.2, Math.max(0.6, voice.rate)) : 0.9;
  return {
    spanishHelp: typeof r.spanishHelp === 'boolean' ? r.spanishHelp : legacySpanish,
    difficulty: DIFFICULTIES.includes(r.difficulty as DifficultyPreference) ? (r.difficulty as DifficultyPreference) : 'auto',
    ai: {
      enabled: ai.enabled === true,
      model: AI_MODELS.some((m) => m.id === ai.model) ? (ai.model as AiModelId) : DEFAULT_AI_MODEL,
      remember: ai.remember !== false,
    },
    voice: {
      autoPlay: voice.autoPlay === true,
      listenFirst: voice.listenFirst === true,
      rate,
      voiceURI: typeof voice.voiceURI === 'string' ? voice.voiceURI : null,
      micLang: voice.micLang === 'en-GB' ? 'en-GB' : 'en-US',
    },
    hasKey: readKey().length > 0,
  };
}

let snapshot: Prefs = load();
const listeners = new Set<() => void>();

function emit(next: Prefs) {
  snapshot = next;
  safe(() => {
    const { hasKey: _omit, ...persisted } = next;
    localStorage.setItem(PREFS_KEY, JSON.stringify(persisted));
  }, undefined);
  listeners.forEach((l) => l());
}

export const prefsStore = {
  get: () => snapshot,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  update(patch: Partial<Omit<Prefs, 'ai' | 'voice' | 'hasKey'>> & { ai?: Partial<AiPrefs>; voice?: Partial<VoicePrefs> }) {
    emit({
      ...snapshot,
      ...patch,
      ai: { ...snapshot.ai, ...patch.ai },
      voice: { ...snapshot.voice, ...patch.voice },
      hasKey: snapshot.hasKey,
    });
  },
};

export function usePrefs(): Prefs {
  return useSyncExternalStore(prefsStore.subscribe, prefsStore.get, prefsStore.get);
}

/** The API key lives outside the snapshot so it is never rendered or logged by accident. */
export const getApiKey = (): string => readKey();

export function saveApiKey(key: string, remember: boolean) {
  const trimmed = key.trim();
  safe(() => {
    localStorage.removeItem(API_KEY);
    sessionStorage.removeItem(API_KEY);
    if (trimmed) (remember ? localStorage : sessionStorage).setItem(API_KEY, trimmed);
  }, undefined);
  emit({ ...snapshot, hasKey: readKey().length > 0, ai: { ...snapshot.ai, remember } });
}

export function clearApiKey() {
  safe(() => {
    localStorage.removeItem(API_KEY);
    sessionStorage.removeItem(API_KEY);
  }, undefined);
  emit({ ...snapshot, hasKey: false, ai: { ...snapshot.ai, enabled: false } });
}
