import { useGame } from '../../store/useGame';
import { dueEntries } from '../../engine/review';
import { BoltIcon, CheckIcon, CoinIcon, LockIcon } from '../ui/icons';
import { ProgressBar } from '../ui/ProgressBar';

/** Daily Review entry point + today's challenges, shown above the quests. */
export function DailyPanel({ onReview }: { onReview: () => void }) {
  const { state } = useGame();
  const { day } = state.player;
  const entries = [...Object.values(state.codex.vocabulary), ...Object.values(state.codex.questions)];
  const due = dueEntries(state.codex, day).length;
  const doneToday = state.review.lastDay === day;
  const nextDue = entries.length ? Math.min(...entries.map((e) => e.srs.due)) : null;
  const challenges = state.daily.challenges;
  const completed = challenges.filter((c) => c.done).length;

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col rounded-2xl border border-line bg-linear-to-br from-xp-soft/70 to-white p-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">
            🧠
          </span>
          <h3 className="font-black">Daily Review</h3>
        </div>
        {entries.length === 0 ? (
          <p className="mt-1 flex-1 text-sm text-muted">
            <LockIcon className="mr-1 inline size-3.5" />
            Finish a scenario to unlock spaced practice with your Codex.
          </p>
        ) : (
          <>
            <p className="mt-1 flex-1 text-sm text-muted">
              {due > 0
                ? `${due} item${due === 1 ? '' : 's'} due · about ${Math.max(1, Math.round(Math.min(due, 8) * 0.3))} min`
                : doneToday
                  ? `All caught up${nextDue ? ` — next items due on Day ${nextDue}` : ''}.`
                  : 'Nothing due right now — a light practice round is available.'}
            </p>
            <button
              type="button"
              onClick={onReview}
              className={`mt-3 self-start rounded-xl px-4 py-2 text-sm font-black shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp ${
                due > 0 ? 'bg-xp-ink text-white' : 'bg-white text-ink ring-1 ring-line'
              }`}
            >
              {due > 0 ? 'Start review →' : 'Practice →'}
            </button>
          </>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-black">🎯 Today&apos;s challenges</h3>
          <span className="text-xs font-black tabular-nums text-muted">
            {completed}/{challenges.length}
          </span>
        </div>
        <ul className="mt-2 space-y-2">
          {challenges.map((c) => (
            <li key={c.id} className="text-sm">
              <div className="flex items-center gap-2">
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-full ${c.done ? 'bg-qol text-white' : 'bg-sand text-transparent'}`}
                  aria-hidden="true"
                >
                  <CheckIcon className="size-3" />
                </span>
                <span className={`min-w-0 flex-1 ${c.done ? 'font-bold text-qol-ink' : 'font-semibold'}`}>{c.label}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-black tabular-nums">
                  <CoinIcon className="size-3.5" />
                  {c.coins}
                  <BoltIcon className="size-3.5 text-xp-ink" />
                  {c.xp}
                </span>
              </div>
              {!c.done && c.target > 1 && (
                <div className="ml-7 mt-1 flex items-center gap-2">
                  <ProgressBar value={c.progress / c.target} color="var(--color-coin)" label={c.label} className="h-1.5" />
                  <span className="text-[11px] font-bold tabular-nums text-muted">
                    {c.progress}/{c.target}
                  </span>
                </div>
              )}
              <span className="sr-only">{c.done ? 'completed' : 'in progress'}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
