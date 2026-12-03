import { useGame } from '../../store/useGame';
import { usePrefs } from '../../store/prefs';
import { masteryPercent, nextTierStatus, tierIndex, TIERS } from '../../data/tiers';
import { SCENARIOS, SCENARIOS_BY_ID } from '../../data/scenarios';
import { chooseMode, MODE_INFO, skillProfile } from '../../engine/adaptive';
import { MAX_BOX } from '../../engine/review';
import { ProgressBar } from '../ui/ProgressBar';
import { Stars } from '../ui/Stars';
import { CheckIcon } from '../ui/icons';

export function ProgressPanel() {
  const { state, qol } = useGame();
  const prefs = usePrefs();
  const { player, stats } = state;
  const mastery = masteryPercent(player.xp, qol, player.tier);
  const status = nextTierStatus(player.xp, qol, player.tier);
  const profile = skillProfile(stats.sessions);
  const current = tierIndex(player.tier);
  // What the adaptive coach would pick for a scenario at the player's own level.
  const ownLevel = SCENARIOS.find((s) => s.tier === player.tier) ?? SCENARIOS[Math.min(current, SCENARIOS.length - 1)];
  const next = prefs.difficulty === 'auto' ? chooseMode(profile, player.tier, ownLevel.tier) : { mode: prefs.difficulty, reasons: ['Set manually in Settings.'] };
  const entries = [...Object.values(state.codex.vocabulary), ...Object.values(state.codex.questions)];
  const mastered = entries.filter((e) => e.srs.box >= MAX_BOX - 1).length;

  return (
    <section aria-labelledby="progress-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="progress-title" className="text-lg font-black leading-tight">
            Road to C2
          </h2>
          <p className="text-sm text-muted">Each level needs both Fluency XP (practice) and Quality of Life (the life you build).</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-black tabular-nums leading-none">{mastery}%</p>
          <p className="text-xs font-bold text-muted">toward C2 mastery</p>
        </div>
      </div>

      {/* Tier track */}
      <ol className="grid gap-2 sm:grid-cols-5">
        {TIERS.map((t, i) => {
          const done = i < current;
          const isCurrent = i === current;
          return (
            <li
              key={t.id}
              className={`rounded-2xl border p-3 ${
                isCurrent ? 'border-transparent text-white shadow-md' : done ? 'border-qol/30 bg-qol-soft/40' : 'border-line bg-white'
              }`}
              style={isCurrent ? { background: t.color } : undefined}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-lg font-black">{t.id}</span>
                {done && (
                  <span className="grid size-5 place-items-center rounded-full bg-qol text-white" aria-label="Reached">
                    <CheckIcon className="size-3" />
                  </span>
                )}
              </div>
              <p className={`text-xs font-bold ${isCurrent ? 'text-white/85' : 'text-muted'}`}>{t.label}</p>
              <p className={`mt-1 text-[11px] font-semibold ${isCurrent ? 'text-white/75' : 'text-muted'}`}>
                {i === 0 ? 'Start' : `${t.minXp.toLocaleString()} XP · QoL ${t.minQol}`}
              </p>
            </li>
          );
        })}
      </ol>

      {status.next && (
        <div className="rounded-2xl bg-sand/60 p-4">
          <p className="text-sm font-black">
            Next: {status.next.id} · {status.next.label}
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Requirement
              label="Fluency XP"
              met={status.xpMet}
              detail={status.xpMet ? 'Done' : `${status.xpRemaining.toLocaleString()} XP to go`}
              value={status.xpRatio}
              color="var(--color-xp)"
            />
            <Requirement
              label="Quality of Life"
              met={status.qolMet}
              detail={status.qolMet ? 'Done' : `${status.qolRemaining} more QoL — buy upgrades`}
              value={status.qolRatio}
              color="var(--color-qol)"
            />
          </div>
        </div>
      )}

      {/* Skill profile */}
      <div className="rounded-2xl border border-line p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-black">Your skill profile</h3>
            <p className="text-xs text-muted">From your last {profile.sessions || 'few'} scenario{profile.sessions === 1 ? '' : 's'} — it drives adaptive difficulty.</p>
          </div>
          <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-black text-white">
            Next encounters: {MODE_INFO[next.mode].icon} {MODE_INFO[next.mode].label}
          </span>
        </div>
        {profile.sessions === 0 ? (
          <p className="mt-3 text-sm text-muted">Play a scenario to see your question accuracy, Codex reuse and hint independence.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Meter label="Question accuracy" value={profile.questionAccuracy} color="var(--color-xp)" />
            <Meter label="Codex reuse" value={profile.codexReuse} color="var(--color-qol)" />
            <Meter label="Hint independence" value={1 - profile.hintReliance} color="var(--color-coin)" />
          </div>
        )}
        <ul className="mt-3 space-y-0.5 text-xs text-muted">
          {next.reasons.map((r) => (
            <li key={r}>· {r}</li>
          ))}
        </ul>
      </div>

      {/* Totals */}
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Scenarios completed" value={stats.scenariosCompleted} />
        <Stat label="Daily reviews" value={stats.reviewsCompleted} />
        <Stat label="Codex items" value={entries.length} />
        <Stat label="Well-learned items" value={mastered} />
      </dl>

      {stats.sessions.length > 0 && (
        <div>
          <h3 className="text-sm font-black">Recent sessions</h3>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-white">
            {[...stats.sessions].reverse().slice(0, 6).map((s, i) => {
              const sc = SCENARIOS_BY_ID[s.scenarioId];
              return (
                <li key={`${s.day}-${s.scenarioId}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                  <span aria-hidden="true">{sc.icon}</span>
                  <span className="min-w-0 flex-1 truncate font-bold">{sc.title}</span>
                  <Stars count={s.stars} className="size-3.5" />
                  <span className="text-xs font-semibold text-muted tabular-nums">
                    {s.score}/100 · {MODE_INFO[s.mode].icon} · Day {s.day}
                    {s.ai ? ' · AI' : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function Requirement({ label, met, detail, value, color }: { label: string; met: boolean; detail: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
        <span className="inline-flex items-center gap-1">
          {met && <CheckIcon className="size-3.5 text-qol-ink" />}
          {label}
        </span>
        <span className={met ? 'text-qol-ink' : 'text-muted'}>{detail}</span>
      </div>
      <ProgressBar className="mt-1" value={value} color={color} label={`${label} toward next tier`} />
    </div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs font-bold">
        <span>{label}</span>
        <span className="tabular-nums text-muted">{pct}%</span>
      </div>
      <ProgressBar className="mt-1" value={value} color={color} label={label} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-sand/60 px-3 py-2">
      <dt className="text-[11px] font-black uppercase tracking-wider text-muted">{label}</dt>
      <dd className="text-xl font-black tabular-nums">{value}</dd>
    </div>
  );
}
