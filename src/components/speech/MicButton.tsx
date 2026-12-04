import { useEffect } from 'react';
import { useSpeechInput } from '../../hooks/useSpeech';
import { STT_ERROR_TEXT } from '../../speech/stt';

interface MicButtonProps {
  onTranscript: (text: string) => void;
  /** Live text while speaking (optional). */
  onInterim?: (text: string) => void;
  disabled?: boolean;
  label?: string;
  size?: 'md' | 'lg';
}

/** 🎙️ Tap to speak in English; the transcript is handed back as text. */
export function MicButton({ onTranscript, onInterim, disabled, label, size = 'md' }: MicButtonProps) {
  const { supported, listening, interim, error, start, stop } = useSpeechInput();

  // Report live text after render (never during it).
  useEffect(() => {
    if (listening && onInterim) onInterim(interim);
  }, [listening, interim, onInterim]);

  if (!supported) return null;

  return (
    <span className="inline-flex flex-col items-center">
      <button
        type="button"
        disabled={disabled}
        onClick={() => (listening ? stop() : start(onTranscript))}
        aria-label={listening ? 'Stop recording' : 'Speak your answer'}
        aria-pressed={listening}
        className={`relative inline-flex items-center justify-center gap-1.5 rounded-full font-black transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp disabled:cursor-not-allowed disabled:opacity-40 ${
          listening ? 'bg-coral-strong text-white' : 'bg-coral-soft text-coral-ink hover:brightness-95'
        } ${size === 'lg' ? 'h-14 min-w-14 px-5 text-base' : 'h-12 min-w-12 px-3 text-sm'}`}
      >
        {listening && <span className="absolute inset-0 animate-ping rounded-full bg-coral/40" aria-hidden="true" />}
        <span aria-hidden="true" className="relative">
          {listening ? '■' : '🎙️'}
        </span>
        {label && <span className="relative">{listening ? 'Listening…' : label}</span>}
      </button>
      {error && (
        <span role="alert" className="mt-1 max-w-56 text-center text-[11px] font-semibold leading-tight text-coral-ink">
          {STT_ERROR_TEXT[error]}
        </span>
      )}
    </span>
  );
}
