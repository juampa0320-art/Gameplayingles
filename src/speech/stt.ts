// Speech-to-text via the Web Speech API (Chrome, Edge, Safari). Firefox has no
// support, so every caller keeps typing as a fallback.

interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: RecognitionAlternative;
}
interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: { readonly length: number; [index: number]: RecognitionResult };
}
interface RecognitionErrorEvent {
  readonly error: string;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function ctor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const sttSupported = (): boolean => ctor() !== null;

export type SttError = 'not-allowed' | 'no-speech' | 'network' | 'unsupported' | 'other';

export interface ListenHandlers {
  lang?: string;
  /** Live text while the player is still speaking. */
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (error: SttError) => void;
  onEnd?: () => void;
}

/** Starts listening for one utterance. Returns a stop function (or null if unsupported). */
export function listen({ lang = 'en-US', onInterim, onFinal, onError, onEnd }: ListenHandlers): (() => void) | null {
  const Ctor = ctor();
  if (!Ctor) {
    onError?.('unsupported');
    return null;
  }
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  let finalText = '';
  let ended = false;

  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += `${r[0].transcript} `;
      else interim += r[0].transcript;
    }
    onInterim?.((finalText + interim).trim());
  };
  rec.onerror = (e) => {
    const map: Record<string, SttError> = {
      'not-allowed': 'not-allowed',
      'service-not-allowed': 'not-allowed',
      'no-speech': 'no-speech',
      network: 'network',
    };
    onError?.(map[e.error] ?? 'other');
  };
  rec.onend = () => {
    if (ended) return;
    ended = true;
    const text = finalText.trim();
    if (text) onFinal(text);
    onEnd?.();
  };
  try {
    rec.start();
  } catch {
    onError?.('other');
    return null;
  }
  return () => {
    try {
      rec.stop();
    } catch {
      // Already stopped.
    }
  };
}

export const STT_ERROR_TEXT: Record<SttError, string> = {
  'not-allowed': 'Microphone blocked. Allow mic access in your browser (it works on http://localhost or https sites).',
  'no-speech': "I didn't hear anything — tap the mic and try again.",
  network: 'Speech recognition needs an internet connection in this browser.',
  unsupported: 'Speech input isn’t supported in this browser — try Chrome, Edge or Safari, or type instead.',
  other: 'Something went wrong with the microphone. Try again.',
};
