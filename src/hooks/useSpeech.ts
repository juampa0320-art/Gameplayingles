import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePrefs } from '../store/prefs';
import { englishVoices, speak, speakingStore, stopSpeaking, ttsSupported } from '../speech/tts';
import { listen, sttSupported, type SttError } from '../speech/stt';

/** Text-to-speech with the player's voice settings; stops when the component unmounts. */
export function useTts() {
  const { voice } = usePrefs();
  const speakingId = useSyncExternalStore(speakingStore.subscribe, speakingStore.get, speakingStore.get);
  const mine = useRef(new Set<string>());
  const alive = useRef(false);

  // Stop audio this component started when it goes away (not other components' audio).
  // Deferred so React's development remount doesn't cut off a line that just started.
  useEffect(() => {
    alive.current = true;
    const ids = mine.current;
    return () => {
      alive.current = false;
      window.setTimeout(() => {
        const current = speakingStore.get();
        if (!alive.current && current && ids.has(current)) stopSpeaking();
      }, 0);
    };
  }, []);

  const say = useCallback(
    (id: string, text: string, options: { onEnd?: (completed: boolean) => void; rate?: number } = {}) => {
      mine.current.add(id);
      return speak(text, { id, rate: options.rate ?? voice.rate, voiceURI: voice.voiceURI, onEnd: options.onEnd });
    },
    [voice.rate, voice.voiceURI],
  );

  return { supported: ttsSupported(), speakingId, say, stop: stopSpeaking };
}

/** One-utterance speech input with live (interim) text. */
export function useSpeechInput() {
  const { voice } = usePrefs();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<SttError | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const start = useCallback(
    (onFinal: (text: string) => void) => {
      if (stopRef.current) return;
      stopSpeaking(); // never record the character's own voice
      setError(null);
      setInterim('');
      const stop = listen({
        lang: voice.micLang,
        onInterim: setInterim,
        onFinal,
        onError: setError,
        onEnd: () => {
          stopRef.current = null;
          setListening(false);
        },
      });
      if (stop) {
        stopRef.current = stop;
        setListening(true);
      }
    },
    [voice.micLang],
  );

  const stop = useCallback(() => stopRef.current?.(), []);

  return { supported: sttSupported(), listening, interim, error, start, stop, clearError: () => setError(null) };
}

/** English voices installed on this device (they load asynchronously in some browsers). */
export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => englishVoices());
  useEffect(() => {
    if (!ttsSupported()) return;
    const update = () => setVoices(englishVoices());
    window.speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, []);
  return voices;
}
