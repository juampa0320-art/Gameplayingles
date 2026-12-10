// Text-to-speech via the browser's built-in Web Speech API (no key, works offline
// with the system voices). Every function is safe to call where speech is missing.

// Which line is speaking right now (one at a time, app-wide).
let speakingId: string | null = null;
const listeners = new Set<() => void>();
const setSpeakingId = (id: string | null) => {
  speakingId = id;
  listeners.forEach((l) => l());
};
export const speakingStore = {
  get: () => speakingId,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export interface SpeakOptions {
  /** Identifies the line, so buttons can show play/stop state. */
  id?: string;
  /** 0.6 (slow) … 1.2 (fast) */
  rate?: number;
  /** Preferred voice; falls back to the best English voice. */
  voiceURI?: string | null;
  /** `completed` is false when the line was interrupted or failed. */
  onEnd?: (completed: boolean) => void;
}

export const ttsSupported = (): boolean =>
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';

/** English voices, natural-sounding and US/UK first. */
export function englishVoices(): SpeechSynthesisVoice[] {
  if (!ttsSupported()) return [];
  const score = (v: SpeechSynthesisVoice) =>
    (/^en-US/i.test(v.lang) ? 4 : /^en-GB/i.test(v.lang) ? 3 : 1) +
    (/natural|neural|premium|enhanced|google/i.test(v.name) ? 2 : 0) +
    (v.localService ? 0.5 : 0);
  return window.speechSynthesis
    .getVoices()
    .filter((v) => /^en[-_]/i.test(v.lang) || v.lang.toLowerCase() === 'en')
    .sort((a, b) => score(b) - score(a));
}

function pickVoice(voiceURI?: string | null): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const chosen = voices.find((v) => v.voiceURI === voiceURI);
  // Online-only (cloud) voices can't speak without a connection: fall back to one on the device.
  if (chosen && !(offline && !chosen.localService)) return chosen;
  return (offline ? voices.find((v) => v.localService) : undefined) ?? voices[0];
}

/** Speaks the text, interrupting anything already playing. Returns false if unsupported. */
export function speak(text: string, { id, rate = 1, voiceURI, onEnd }: SpeakOptions = {}): boolean {
  if (!ttsSupported() || !text.trim()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  setSpeakingId(id ?? text);
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(voiceURI);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? 'en-US';
  utterance.rate = rate;
  let finished = false;
  const myId = id ?? text;
  const done = (completed: boolean) => {
    if (finished) return;
    finished = true;
    if (speakingId === myId) setSpeakingId(null);
    onEnd?.(completed);
  };
  utterance.onend = () => done(true);
  utterance.onerror = () => done(false);
  synth.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel();
  setSpeakingId(null);
}
