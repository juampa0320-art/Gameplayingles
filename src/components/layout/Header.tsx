import { useRef, useState, type ReactNode } from 'react';
import { useGame } from '../../store/useGame';
import { MAX_NAME_LENGTH } from '../../store/gameReducer';
import { getTier, masteryPercent, nextTierStatus } from '../../data/tiers';
import { MAX_QOL, qolLevel } from '../../data/qol';
import { ProgressBar } from '../ui/ProgressBar';
import { usePwa } from '../../pwa/pwa';
import { SaveIndicator } from './SaveIndicator';
import { TierBadge } from '../ui/TierBadge';
import { BoltIcon, CalendarIcon, CoinIcon, LogoMark, PencilIcon, SparkIcon } from '../ui/icons';

export function Header({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { state, qol, setName } = useGame();
  const { player } = state;
  const tier = getTier(player.tier);
  const progress = nextTierStatus(player.xp, qol, player.tier);
  const mastery = masteryPercent(player.xp, qol, player.tier);
  const level = qolLevel(qol);
  const { online } = usePwa();

  return (
    <header className="mx-auto max-w-7xl px-4 pt-4 lg:px-6 lg:pt-6">
      <div className="flex items-center gap-3">
        <LogoMark className="size-10 shrink-0" />
        <div className="flex-1">
          <h1 className="text-xl font-black leading-none tracking-tight sm:text-2xl">Fluent Life</h1>
          <p className="mt-0.5 text-sm font-semibold text-muted">From B1 to C2, one day at a time</p>
        </div>
        <SaveIndicator />
        {!online && (
          <span
            role="status"
            title="No connection: everything except AI conversations keeps working."
            className="rounded-full bg-sand px-2.5 py-1 text-xs font-black text-muted"
          >
            📴 Offline
          </span>
        )}
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-black text-ink shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
        >
          <span aria-hidden="true">⚙️</span>
          <span className="hidden sm:inline">Settings</span>
          <span className="sr-only sm:hidden">Settings</span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-3xl border border-line bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1.7fr)_auto_auto_minmax(0,1.3fr)] md:items-center md:gap-x-6">
        {/* Player + CEFR tier */}
        <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
          <div
            className="grid size-11 shrink-0 place-items-center rounded-2xl text-lg font-black text-white"
            style={{ background: tier.color }}
            aria-hidden="true"
          >
            {(player.name || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <EditableName name={player.name} onSave={setName} />
              <TierBadge tier={player.tier} />
              <span className="text-xs font-bold text-muted">{tier.label}</span>
            </div>
            <ProgressBar
              className="mt-1.5"
              value={progress.xpRatio}
              color="var(--color-xp)"
              label="Fluency progress to next tier"
            />
            <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs font-semibold text-muted">
              <BoltIcon className="size-3.5 text-xp" />
              <span className="tabular-nums">{player.xp.toLocaleString()} XP</span>
              <span aria-hidden="true">·</span>
              {progress.next ? (
                progress.xpMet && !progress.qolMet ? (
                  <span className="font-bold text-qol-ink">
                    XP ready for {progress.next.id} — reach QoL {progress.next.minQol} to level up
                  </span>
                ) : (
                  <span>
                    {progress.xpRemaining.toLocaleString()} to {progress.next.id}
                    {!progress.qolMet && ` · QoL ${progress.next.minQol} needed`}
                  </span>
                )
              ) : (
                <span>Top tier reached</span>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-bold text-ink">C2 mastery {mastery}%</span>
            </p>
          </div>
        </div>

        <Stat label="Coins" icon={<CoinIcon className="size-5" />}>
          <span key={player.coins} className="ui-bump tabular-nums">
            {player.coins}
          </span>
        </Stat>

        <Stat label="Day" icon={<CalendarIcon className="size-5 text-coral" />}>
          <span className="tabular-nums">{player.day}</span>
        </Stat>

        {/* Quality of life */}
        <div className="col-span-2 min-w-0 md:col-span-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="flex items-center gap-1 text-xs font-black uppercase tracking-wider text-muted">
              <SparkIcon className="size-3.5 text-qol" />
              Quality of Life
            </p>
            <p className="text-sm font-black tabular-nums">
              {qol}
              <span className="text-muted">/{MAX_QOL}</span>
            </p>
          </div>
          <ProgressBar className="mt-1.5" value={qol / MAX_QOL} color="var(--color-qol)" label="Quality of life" />
          <p className="mt-1 text-xs font-bold text-qol-ink">{level.label}</p>
        </div>
      </div>
    </header>
  );
}

function Stat({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-sand/70 px-3 py-2 md:bg-transparent md:p-0">
      {icon}
      <div>
        <p className="text-xs font-black uppercase tracking-wider text-muted">{label}</p>
        <p className="text-lg font-black leading-tight">{children}</p>
      </div>
    </div>
  );
}

function EditableName({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const cancelled = useRef(false);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(name);
          cancelled.current = false;
          setEditing(true);
        }}
        className="group inline-flex min-w-0 items-center gap-1 rounded-lg text-left text-base font-black leading-tight hover:text-xp-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
        aria-label={`Player name: ${name}. Edit`}
      >
        <span className="truncate">{name || 'Player'}</span>
        <PencilIcon className="size-3.5 shrink-0 opacity-40 group-hover:opacity-80" />
      </button>
    );
  }

  const commit = () => {
    if (!cancelled.current) onSave(draft);
    setEditing(false);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      <input
        autoFocus
        value={draft}
        maxLength={MAX_NAME_LENGTH}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            cancelled.current = true;
            setEditing(false);
          }
        }}
        aria-label="Player name"
        className="w-36 rounded-lg border border-line bg-cream px-2 py-0.5 text-base font-black outline-none focus:border-xp"
      />
    </form>
  );
}
