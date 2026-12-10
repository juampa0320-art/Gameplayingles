import type { CefrTier } from '../../types/game';
import type { Scenario, ScenarioId } from '../../types/scenario';
import { useGame } from '../../store/useGame';
import type { Difficulty } from '../../engine/adaptive';
import { MODE_INFO } from '../../engine/adaptive';
import { DailyPanel } from './DailyPanel';
import { SCENARIOS } from '../../data/scenarios';
import { tierIndex } from '../../data/tiers';
import { LevelBadge } from '../ui/LevelBadge';
import { Stars } from '../ui/Stars';
import { BoltIcon, CheckIcon, CoinIcon } from '../ui/icons';

function fitLabel(quest: CefrTier, player: CefrTier) {
  const diff = tierIndex(quest) - tierIndex(player);
  if (diff < 0) return { text: 'Warm-up', className: 'bg-sand text-muted' };
  if (diff === 0) return { text: 'Your level', className: 'bg-qol-soft text-qol-ink' };
  return { text: 'Stretch goal', className: 'bg-coral-soft text-coral-ink' };
}

interface QuestBoardProps {
  onPlay: (id: ScenarioId) => void;
  onEndDay: () => void;
  onReview: () => void;
  onLab: () => void;
  onChat: () => void;
  /** Difficulty the adaptive engine would pick for each scenario right now. */
  difficultyFor: (scenario: Scenario) => Difficulty;
}

export function QuestBoard({ onPlay, onEndDay, onReview, onLab, onChat, difficultyFor }: QuestBoardProps) {
  const { state } = useGame();
  const { day, tier } = state.player;
  const doneToday = SCENARIOS.filter((s) => state.progress.scenarios[s.id]?.lastPlayedDay === day).length;

  return (
    <section aria-labelledby="quests-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="quests-title" className="text-lg font-black leading-tight">
            Daily Quests <span className="text-muted">· Day {day}</span>
          </h2>
          <p className="text-sm text-muted">
            Real conversations in English. Earn coins and Fluency XP —{' '}
            <span className="font-bold text-ink">
              {doneToday}/{SCENARIOS.length} done today
            </span>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={onEndDay}
          title="Sleep and start the next day: every quest pays full rewards again."
          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3 py-2 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
        >
          <span aria-hidden="true">🌙</span> End day
        </button>
      </div>

      <div className="mt-4">
        <DailyPanel onReview={onReview} onLab={onLab} onChat={onChat} />
      </div>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((s) => (
          <QuestCard
            key={s.id}
            scenario={s}
            playerTier={tier}
            day={day}
            difficulty={difficultyFor(s)}
            onPlay={() => onPlay(s.id)}
          />
        ))}
      </ul>
    </section>
  );
}

function QuestCard({
  scenario,
  playerTier,
  day,
  difficulty,
  onPlay,
}: {
  scenario: Scenario;
  playerTier: CefrTier;
  day: number;
  difficulty: Difficulty;
  onPlay: () => void;
}) {
  const mode = MODE_INFO[difficulty.mode];
  const { state } = useGame();
  const progress = state.progress.scenarios[scenario.id];
  const doneToday = progress?.lastPlayedDay === day;
  const fit = fitLabel(scenario.tier, playerTier);
  const { reward } = scenario;

  return (
    <li className={`flex flex-col rounded-2xl border p-4 ${doneToday ? 'border-qol/30 bg-qol-soft/30' : 'border-line bg-cream/60'}`}>
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-2xl shadow-sm" aria-hidden="true">
          {scenario.icon}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-extrabold leading-tight">{scenario.title}</h3>
          <p className="text-xs font-semibold text-muted">{scenario.location}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <LevelBadge tier={scenario.tier} label={scenario.levelLabel} />
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${fit.className}`}>{fit.text}</span>
            <span
              className="rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-muted ring-1 ring-line"
              title={`${mode.summary} ${difficulty.reasons.join(' ')}`}
            >
              {mode.icon} {mode.label}
            </span>
            {progress && <Stars count={progress.bestStars} className="size-3.5" />}
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm leading-snug text-muted">{scenario.premise.en}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {scenario.focus.map((f) => (
          <span key={f} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-muted ring-1 ring-line">
            {f}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <div className="text-sm font-black">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <CoinIcon /> {reward.coins}–{reward.coins + reward.bonusCoins}
          </span>
          <span className="ml-3 inline-flex items-center gap-1 text-xp-ink tabular-nums">
            <BoltIcon className="size-4" /> {reward.xp}+ XP
          </span>
          {doneToday && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-qol-ink">
              <CheckIcon className="size-3" /> Done today · practice pays less
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onPlay}
          aria-label={`${doneToday ? 'Practice' : progress ? 'Replay' : 'Play'} ${scenario.title}`}
          className={`shrink-0 rounded-xl px-4 py-2 text-sm font-black shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp ${
            doneToday ? 'bg-white text-ink ring-1 ring-line' : 'bg-coral-strong text-white'
          }`}
        >
          {doneToday ? 'Practice' : progress ? 'Replay' : 'Play'} →
        </button>
      </div>
    </li>
  );
}
