import type { ChatMessage } from '../../engine/session';
import type { Scenario } from '../../types/scenario';

const RATING_STYLE = {
  great: { label: 'Great', className: 'bg-qol-soft text-qol-ink' },
  good: { label: 'Good', className: 'bg-xp-soft text-xp-ink' },
  okay: { label: 'Okay', className: 'bg-coin-soft text-coin-ink' },
} as const;

interface ChatBubbleProps {
  message: ChatMessage;
  scenario: Scenario;
  /** Show the speaker's name and avatar (first message of a run). */
  showSpeaker: boolean;
}

export function ChatBubble({ message, scenario, showSpeaker }: ChatBubbleProps) {
  if (message.from === 'system') {
    if (message.tone === 'example') {
      return (
        <div className="ui-rise mx-auto max-w-md rounded-2xl border border-xp/25 bg-xp-soft px-4 py-2.5 text-sm">
          <p className="text-[11px] font-black uppercase tracking-wider text-xp-ink">Example answer</p>
          <p className="font-semibold">“{message.text}”</p>
        </div>
      );
    }
    return (
      <p className="ui-rise mx-auto max-w-md rounded-full bg-coin-soft px-3.5 py-1.5 text-center text-xs font-bold text-coin-ink">
        💡 {message.text}
      </p>
    );
  }

  if (message.from === 'npc') {
    const speaker = message.speaker ?? scenario.npc;
    return (
      <div className="ui-rise flex max-w-[85%] items-end gap-2">
        <div
          className={`grid size-9 shrink-0 place-items-center rounded-full bg-white text-lg shadow-sm ring-1 ring-line ${showSpeaker ? '' : 'invisible'}`}
          aria-hidden="true"
        >
          {speaker.avatar}
        </div>
        <div>
          {showSpeaker && (
            <p className="mb-0.5 ml-1 text-[11px] font-black text-muted">
              {speaker.name} <span className="font-semibold">· {speaker.role}</span>
            </p>
          )}
          <p className="rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 leading-snug shadow-sm">{message.text}</p>
        </div>
      </div>
    );
  }

  // Player
  const e = message.evaluation;
  const grammar = e?.polish.changes.filter((c) => c.kind === 'grammar') ?? [];
  const lexicon = e ? scenario.lexicon.filter((l) => e.lexiconUsed.includes(l.id)) : [];
  const failed = e && (!e.passed || e.language === 'es');

  return (
    <div className="ui-rise ml-auto flex max-w-[85%] flex-col items-end">
      <p className="rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 leading-snug text-white shadow-sm">{message.text}</p>
      {e && (
        <div className="mt-1.5 flex flex-wrap justify-end gap-1">
          {failed ? (
            <span className="rounded-full bg-coral-soft px-2 py-0.5 text-[11px] font-black text-coral-ink">Try again</span>
          ) : (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${RATING_STYLE[e.rating].className}`}>
              {RATING_STYLE[e.rating].label} · {e.score}
            </span>
          )}
          {!failed &&
            e.met.slice(0, 2).map((m) => (
              <span key={m.label} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-qol-ink ring-1 ring-line">
                ✓ {m.label}
              </span>
            ))}
          {lexicon.map((l) => (
            <span key={l.id} className="rounded-full bg-xp-soft px-2 py-0.5 text-[11px] font-bold text-xp-ink">
              ✦ {l.term}
            </span>
          ))}
        </div>
      )}
      {e && !failed && grammar.length > 0 && (
        <p className="mt-1 max-w-full text-right text-xs text-muted">
          <span className="font-black text-coral-ink">✎ Better:</span> “{e.polish.text}”
        </p>
      )}
      {e && !failed && grammar.length === 0 && e.missed[0]?.tip && (
        <p className="mt-1 max-w-full text-right text-xs text-muted">
          <span className="font-black text-coin-ink">Tip:</span> {e.missed[0].tip}
        </p>
      )}
    </div>
  );
}

export function TypingBubble({ avatar }: { avatar: string }) {
  return (
    <div className="flex items-end gap-2" aria-label="Typing">
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-lg shadow-sm ring-1 ring-line" aria-hidden="true">
        {avatar}
      </div>
      <p className="ui-typing flex gap-1 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3.5 shadow-sm">
        <span className="size-1.5 rounded-full bg-muted" />
        <span className="size-1.5 rounded-full bg-muted" />
        <span className="size-1.5 rounded-full bg-muted" />
      </p>
    </div>
  );
}
