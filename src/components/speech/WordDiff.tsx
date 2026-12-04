import type { SpeechComparison } from '../../speech/compare';

/** Shows each target word: green = right, amber = close, struck-through = missed. */
export function WordDiff({ comparison }: { comparison: SpeechComparison }) {
  return (
    <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-base font-semibold leading-snug">
      {comparison.words.map((w, i) => (
        <span
          key={`${w.word}-${i}`}
          className={
            w.status === 'ok'
              ? 'text-qol-ink'
              : w.status === 'close'
                ? 'rounded bg-coin-soft px-1 text-coin-ink'
                : 'rounded bg-coral-soft px-1 text-coral-ink line-through decoration-2'
          }
          title={w.status === 'ok' ? 'Correct' : w.status === 'close' ? 'Almost' : 'Missed'}
        >
          {w.word}
        </span>
      ))}
    </p>
  );
}
