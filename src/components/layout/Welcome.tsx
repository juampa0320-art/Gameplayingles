import { useState } from 'react';
import { useGame } from '../../store/useGame';
import { MAX_NAME_LENGTH } from '../../store/gameReducer';
import { STARTING_COINS } from '../../store/initialState';
import { LogoMark } from '../ui/icons';
import { BackupCode } from '../settings/BackupCode';

/** First-run screen: shown until the player has a name. */
export function Welcome() {
  const { setName } = useGame();
  const [draft, setDraft] = useState('');
  const [restoring, setRestoring] = useState(false);
  const valid = draft.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/45 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="ui-toast w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <LogoMark className="size-12" />
        <h2 id="welcome-title" className="mt-4 text-2xl font-black leading-tight">
          Welcome to your new life in English
        </h2>
        <p className="mt-2 text-muted">
          You just moved to a new city. Your English is B1: good enough to get by, not yet enough to thrive.
          Complete daily scenarios, earn coins and turn a tiny studio into the life you want.
        </p>
        <p className="mt-2 text-sm font-semibold italic text-muted">Tu camino de B1 a C2 empieza hoy.</p>

        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) setName(draft);
          }}
        >
          <label htmlFor="player-name" className="text-sm font-black">
            What&apos;s your name?
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="player-name"
              autoFocus
              autoComplete="given-name"
              value={draft}
              maxLength={MAX_NAME_LENGTH}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Juan"
              className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2.5 font-bold outline-none focus:border-xp focus:ring-2 focus:ring-xp/20"
            />
            <button
              type="submit"
              disabled={!valid}
              className="rounded-xl bg-ink px-4 py-2.5 font-black text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/45 disabled:hover:translate-y-0"
            >
              Let&apos;s go
            </button>
          </div>
          <p className="mt-3 text-xs font-semibold text-muted">
            You start with {STARTING_COINS} coins. Progress saves automatically on this device.
          </p>
        </form>
        <div className="mt-4 border-t border-line pt-3">
          {restoring ? (
            <BackupCode compact />
          ) : (
            <button type="button" onClick={() => setRestoring(true)} className="text-sm font-black text-xp-ink underline underline-offset-2">
              Already played? Restore with a backup code
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
