import { useRef, useState } from 'react';
import type { Scenario } from '../../types/scenario';
import { ATTEMPTS_BEFORE_EXAMPLE, MAX_HINT_LEVEL, type Session } from '../../engine/session';
import { HINT_PENALTY_STEP } from '../../engine/summary';
import { interpolate } from '../../engine/text';
import { insertableTerm } from './phrases';
import { MicButton } from '../speech/MicButton';

interface ComposerProps {
  scenario: Scenario;
  session: Session;
  spanish: boolean;
  freeHints: number;
  engineLabel: string;
  onSend: (text: string) => void;
  onHint: () => void;
  onSkip: () => void;
  onShowResults: () => void;
}

export function Composer({ scenario, session, spanish, freeHints, engineLabel, onSend, onHint, onSkip, onShowResults }: ComposerProps) {
  const [draft, setDraft] = useState('');
  const [heard, setHeard] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const waiting = session.status === 'waiting';

  if (session.status === 'done') {
    return (
      <div className="ui-rise flex flex-wrap items-center justify-between gap-3 border-t border-line bg-white p-4">
        <p className="font-black">🎉 Conversation complete — rewards added!</p>
        <button
          type="button"
          autoFocus
          onClick={onShowResults}
          className="rounded-xl bg-coral-strong px-4 py-2.5 font-black text-white shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
        >
          See my coaching &amp; rewards →
        </button>
      </div>
    );
  }

  const step = scenario.steps[session.stepIndex];
  const targets = step.targets.map((id) => scenario.lexicon.find((l) => l.id === id)).filter((l) => l !== undefined);
  const freeLeft = Math.max(0, freeHints - session.hintsUsed);

  const submit = () => {
    const text = draft.trim();
    if (!text || waiting) return;
    onSend(text);
    setDraft('');
  };

  const insert = (text: string) => {
    setDraft((d) => (d && !/\s$/.test(d) ? `${d} ${text}` : `${d}${text}`));
    inputRef.current?.focus();
  };

  const chip =
    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp';

  return (
    <div className="border-t border-line bg-white p-3 sm:p-4">
      <div className="rounded-2xl bg-cream px-3.5 py-2.5">
        <p className="text-[11px] font-black uppercase tracking-wider text-coral-ink">
          Your turn · step {session.stepIndex + 1} of {scenario.steps.length}
        </p>
        <p className="text-[15px] font-semibold leading-snug sm:text-base">{step.task.en}</p>
        {spanish && <p className="mt-1 text-sm italic text-muted">{step.task.es}</p>}
      </div>

      {session.hintLevel > 0 && (
        <div className="mt-2 space-y-1.5" aria-live="polite">
          {step.hints.slice(0, session.hintLevel).map((h, i) => (
            <div key={i} className="ui-rise rounded-xl border border-coin/40 bg-coin-soft px-3 py-2 text-sm">
              <span className="font-black text-coin-ink">{i === 0 ? 'Nudge:' : 'Sentence frame:'}</span>{' '}
              {interpolate(h.en, session.playerName)}
              {spanish && <p className="mt-0.5 italic text-muted">{interpolate(h.es, session.playerName)}</p>}
            </div>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {session.hintLevel < MAX_HINT_LEVEL && (
          <button
            type="button"
            onClick={onHint}
            className={`${chip} bg-coin-soft text-coin-ink hover:brightness-95`}
            title={`${freeHints} free hint${freeHints === 1 ? '' : 's'} this encounter; each extra hint removes ${HINT_PENALTY_STEP * 100}% of your bonus coins.`}
          >
            💡 {session.hintLevel === 0 ? 'Need a hint?' : 'Show sentence frame'}
            <span className="font-semibold opacity-80">· {freeLeft > 0 ? `${freeLeft} free` : `−${HINT_PENALTY_STEP * 100}% bonus`}</span>
          </button>
        )}
        {targets.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => insert(insertableTerm(l))}
            className={`${chip} bg-xp-soft text-xp-ink hover:brightness-95`}
            title={`${spanish ? l.meaningEs : l.meaning} — tap to insert`}
          >
            ✦ {l.term}
          </button>
        ))}
        {session.attempts >= ATTEMPTS_BEFORE_EXAMPLE && (
          <button type="button" onClick={onSkip} className={`${chip} bg-ink text-white hover:bg-ink/90`}>
            Show an example &amp; continue
          </button>
        )}
      </div>

      <form
        className="mt-2 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="reply" className="sr-only">
          Your reply in English
        </label>
        <textarea
          id="reply"
          ref={inputRef}
          autoFocus
          rows={2}
          maxLength={400}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={heard ? `🎙️ ${heard}` : 'Type or speak your reply in English…'}
          className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-line bg-cream px-3 py-2.5 leading-snug outline-none transition focus:border-xp focus:bg-white focus:ring-2 focus:ring-xp/20"
        />
        <MicButton
          disabled={waiting}
          onInterim={setHeard}
          onTranscript={(text) => {
            setHeard('');
            insert(text);
          }}
        />
        <button
          type="submit"
          disabled={!draft.trim() || waiting}
          className="h-12 rounded-xl bg-ink px-4 font-black text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40 disabled:shadow-none disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
        >
          Send
        </button>
      </form>
      <p className="mt-1.5 text-[11px] font-semibold text-muted">
        <span className="hidden sm:inline">Enter to send · Shift+Enter for a new line · 🎙️ to speak · </span>
        {engineLabel}
      </p>
    </div>
  );
}
