import { useMemo, useState } from 'react';
import type { QuestionPatternEntry, VocabEntry } from '../../types/game';
import { useGame } from '../../store/useGame';
import { SCENARIOS, SCENARIOS_BY_ID } from '../../data/scenarios';
import { QUESTION_TYPE_LABELS } from '../../engine/questions';
import { normalize } from '../../engine/text';
import { prefsStore, usePrefs } from '../../store/prefs';
import { MAX_BOX } from '../../engine/review';
import type { SrsState } from '../../types/game';
import { Segmented } from '../ui/Segmented';
import { SpanishToggle } from '../ui/SpanishToggle';
import { LevelBadge } from '../ui/LevelBadge';

type Section = 'words' | 'patterns';

const scenarioOrder = (id: string) => SCENARIOS.findIndex((s) => s.id === id);

/** Newest unlocks first, then in scenario order. */
const byRecency = (a: { addedOnDay: number; sourceScenarioId: string }, b: { addedOnDay: number; sourceScenarioId: string }) =>
  b.addedOnDay - a.addedOnDay || scenarioOrder(a.sourceScenarioId) - scenarioOrder(b.sourceScenarioId);

export function CodexPanel({ onGoToQuests }: { onGoToQuests: () => void }) {
  const { state } = useGame();
  const [section, setSection] = useState<Section>('words');
  const [query, setQuery] = useState('');
  const spanish = usePrefs().spanishHelp;
  const setSpanish = (on: boolean) => prefsStore.update({ spanishHelp: on });
  const day = state.player.day;

  const words = useMemo(() => Object.values(state.codex.vocabulary).sort(byRecency), [state.codex.vocabulary]);
  const patterns = useMemo(() => Object.values(state.codex.questions).sort(byRecency), [state.codex.questions]);

  const q = normalize(query);
  const visibleWords = q ? words.filter((w) => normalize(`${w.term} ${w.meaning} ${w.meaningEs} ${w.example}`).includes(q)) : words;
  const visiblePatterns = q
    ? patterns.filter((p) => normalize(`${p.pattern} ${p.use} ${p.useEs} ${p.example}`).includes(q))
    : patterns;

  if (!words.length && !patterns.length) {
    return (
      <section aria-labelledby="codex-title" className="grid place-items-center px-4 py-10 text-center">
        <p className="text-5xl" aria-hidden="true">
          📖
        </p>
        <h2 id="codex-title" className="mt-3 text-lg font-black">
          Your Codex is empty
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Finish a scenario to unlock its vocabulary and question patterns. Everything you learn is saved here automatically.
        </p>
        <button
          type="button"
          onClick={onGoToQuests}
          className="mt-4 rounded-xl bg-coral-strong px-4 py-2 font-black text-white shadow-sm transition hover:-translate-y-0.5"
        >
          Play a Daily Quest →
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="codex-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="codex-title" className="text-lg font-black leading-tight">
            Lexicon &amp; Question Codex
          </h2>
          <p className="text-sm text-muted">
            {words.length} words · {patterns.length} question patterns ·{' '}
            {words.filter((w) => w.timesUsed > 0).length + patterns.filter((p) => p.timesUsed > 0).length} used in conversation
          </p>
        </div>
        <SpanishToggle on={spanish} onChange={setSpanish} />
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Segmented
          label="Codex sections"
          value={section}
          onChange={setSection}
          className="sm:w-80"
          options={[
            { id: 'words', label: `Words (${words.length})` },
            { id: 'patterns', label: `Patterns (${patterns.length})` },
          ]}
        />
        <label className="flex-1">
          <span className="sr-only">Search the Codex</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="h-full min-h-11 w-full rounded-2xl border border-line bg-cream px-3.5 font-semibold outline-none focus:border-xp focus:ring-2 focus:ring-xp/20"
          />
        </label>
      </div>

      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {section === 'words'
          ? visibleWords.map((w) => <WordCard key={w.id} entry={w} spanish={spanish} day={day} />)
          : visiblePatterns.map((p) => <PatternCard key={p.id} entry={p} spanish={spanish} day={day} />)}
      </ul>
      {(section === 'words' ? visibleWords : visiblePatterns).length === 0 && (
        <p className="py-6 text-center text-sm font-semibold text-muted">Nothing matches “{query}”.</p>
      )}
    </section>
  );
}

function Usage({ timesUsed }: { timesUsed: number }) {
  return timesUsed > 0 ? (
    <span className="rounded-full bg-qol-soft px-2 py-0.5 text-[11px] font-black text-qol-ink">Used {timesUsed}×</span>
  ) : (
    <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-muted">Not used yet</span>
  );
}

/** Spaced-review strength (Leitner box) and when the item comes back. */
function Strength({ srs, day }: { srs: SrsState; day: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted" title={`Review box ${srs.box} of ${MAX_BOX}`}>
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {Array.from({ length: MAX_BOX }, (_, i) => (
          <span key={i} className={`size-1.5 rounded-full ${i < srs.box ? 'bg-qol' : 'bg-ink/15'}`} />
        ))}
      </span>
      <span>{srs.due <= day ? 'Review due' : `Review Day ${srs.due}`}</span>
    </span>
  );
}

function Source({ scenarioId, day }: { scenarioId: string; day: number }) {
  const scenario = SCENARIOS_BY_ID[scenarioId as keyof typeof SCENARIOS_BY_ID];
  return (
    <span className="text-[11px] font-semibold text-muted">
      {scenario ? `${scenario.icon} ${scenario.title}` : scenarioId === 'free-chat' ? '💬 Free chat' : 'Earlier scenario'} · Day {day}
    </span>
  );
}

function WordCard({ entry, spanish, day }: { entry: VocabEntry; spanish: boolean; day: number }) {
  return (
    <li className="flex flex-col rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="font-black leading-tight">{entry.term}</p>
        <LevelBadge tier={entry.tier} label={entry.tier} />
      </div>
      <p className="mt-1 text-sm leading-snug">{entry.meaning}</p>
      {spanish && entry.meaningEs && <p className="text-sm italic text-coral-ink">{entry.meaningEs}</p>}
      {entry.example && <p className="mt-1.5 text-sm italic text-muted">“{entry.example}”</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2.5">
        <Source scenarioId={entry.sourceScenarioId} day={entry.addedOnDay} />
        <Usage timesUsed={entry.timesUsed} />
      </div>
      <div className="mt-1.5 border-t border-line pt-1.5">
        <Strength srs={entry.srs} day={day} />
      </div>
    </li>
  );
}

function PatternCard({ entry, spanish, day }: { entry: QuestionPatternEntry; spanish: boolean; day: number }) {
  return (
    <li className="flex flex-col rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="rounded-lg bg-xp-soft px-2 py-1 font-black leading-tight text-xp-ink">{entry.pattern}</p>
        <LevelBadge tier={entry.tier} label={entry.tier} />
      </div>
      <p className="mt-1.5 text-[11px] font-black uppercase tracking-wider text-muted">{QUESTION_TYPE_LABELS[entry.type]}</p>
      <p className="text-sm leading-snug">{spanish ? entry.useEs : entry.use}</p>
      {entry.example && <p className="mt-1.5 text-sm italic text-muted">“{entry.example}”</p>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2.5">
        <Source scenarioId={entry.sourceScenarioId} day={entry.addedOnDay} />
        <Usage timesUsed={entry.timesUsed} />
      </div>
      <div className="mt-1.5 border-t border-line pt-1.5">
        <Strength srs={entry.srs} day={day} />
      </div>
    </li>
  );
}
