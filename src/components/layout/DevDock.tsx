import { useEffect, useState } from 'react';
import { useGame } from '../../store/useGame';
import { CoinIcon } from '../ui/icons';

export const DEV_COINS = 200;
export const DEV_XP = 100;

/** Testing helpers for Phase 1. Remove or hide behind a flag before release. */
export function DevDock() {
  const { addCoins, addXp, resetProgress } = useGame();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // The "are you sure?" state expires on its own.
  useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirming]);

  const handleReset = () => {
    if (!confirming) return setConfirming(true);
    resetProgress();
    setConfirming(false);
    setOpen(false);
  };

  const btn =
    'w-full rounded-xl px-3 py-2 text-left text-sm font-black transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp';

  return (
    <div className="fixed bottom-3 left-3 z-40 flex flex-col items-start gap-2">
      {open && (
        <div id="dev-tools" className="w-52 rounded-2xl border border-line bg-white/95 p-2 shadow-xl shadow-ink/10 backdrop-blur">
          <p className="px-2 pb-1.5 pt-1 text-[11px] font-black uppercase tracking-wider text-muted">Dev / demo tools</p>
          <button type="button" onClick={() => addXp(DEV_XP)} className={`${btn} hover:bg-xp-soft`}>
            ⚡ +{DEV_XP} Fluency XP
          </button>
          <button
            type="button"
            onClick={handleReset}
            className={`${btn} ${confirming ? 'bg-red-600 text-white hover:bg-red-700' : 'text-red-700 hover:bg-red-50'}`}
          >
            {confirming ? 'Tap again to confirm' : '↺ Reset progress'}
          </button>
        </div>
      )}

      <div className="flex items-center gap-1 rounded-full border border-line bg-white/95 p-1 shadow-lg shadow-ink/10 backdrop-blur">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="dev-tools"
          className="rounded-full px-2.5 py-1.5 text-xs font-black tracking-wider text-muted hover:bg-sand hover:text-ink focus-visible:outline-2 focus-visible:outline-xp"
        >
          DEV {open ? '▾' : '▴'}
        </button>
        <button
          type="button"
          onClick={() => addCoins(DEV_COINS)}
          className="inline-flex items-center gap-1 rounded-full bg-coin px-3 py-1.5 text-sm font-black text-ink shadow-sm transition hover:brightness-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp"
        >
          +{DEV_COINS}
          <CoinIcon />
        </button>
      </div>
    </div>
  );
}
