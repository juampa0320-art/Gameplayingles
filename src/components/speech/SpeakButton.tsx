import { useTts } from '../../hooks/useSpeech';

interface SpeakButtonProps {
  id: string;
  text: string;
  /** Visible label next to the icon (e.g. "Listen"). */
  label?: string;
  rate?: number;
  className?: string;
  onPlayed?: () => void;
}

/** 🔊 Plays a line with the browser voice; tap again to stop. Renders nothing without TTS. */
export function SpeakButton({ id, text, label, rate, className = '', onPlayed }: SpeakButtonProps) {
  const { supported, speakingId, say, stop } = useTts();
  if (!supported) return null;
  const playing = speakingId === id;
  return (
    <button
      type="button"
      onClick={() => {
        if (playing) return stop();
        say(id, text, { rate });
        onPlayed?.();
      }}
      aria-label={playing ? 'Stop audio' : `Listen${label ? `: ${label}` : ''}`}
      aria-pressed={playing}
      className={`inline-flex items-center gap-1 rounded-full font-black transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp ${
        playing ? 'bg-xp text-white' : 'bg-xp-soft text-xp-ink hover:brightness-95'
      } ${label ? 'px-2.5 py-1 text-xs' : 'size-7 justify-center text-sm'} ${className}`}
    >
      <span aria-hidden="true">{playing ? '■' : '🔊'}</span>
      {label && <span>{playing ? 'Stop' : label}</span>}
    </button>
  );
}
