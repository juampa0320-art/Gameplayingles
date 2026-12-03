import type { CefrTier, QuestPreview } from '../../types/game';
import { useGame } from '../../store/useGame';
import { SAMPLE_QUESTS } from '../../data/quests';
import { tierIndex } from '../../data/tiers';
import { TierBadge } from '../ui/TierBadge';
import { BoltIcon, CoinIcon, LockIcon } from '../ui/icons';

function fitLabel(quest: CefrTier, player: CefrTier) {
  const diff = tierIndex(quest) - tierIndex(player);
  if (diff < 0) return { text: 'Warm-up', className: 'bg-sand text-muted' };
  if (diff === 0) return { text: 'Your level', className: 'bg-qol-soft text-qol-ink' };
  return { text: 'Stretch goal', className: 'bg-coral-soft text-[#a3391d]' };
}

export function QuestBoard() {
  const { state } = useGame();
  const { day, tier } = state.player;

  return (
    <section aria-labelledby="quests-title" className="rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="quests-title" className="text-lg font-black leading-tight">
            Daily Quests <span className="text-muted">· Day {day}</span>
          </h2>
          <p className="text-sm text-muted">Real-life scenarios in English. Finish them to earn coins and Fluency XP.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-xp-soft px-3 py-1 text-xs font-black text-xp-ink">
          <LockIcon className="size-3.5" />
          Coming in Phase 2
        </span>
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SAMPLE_QUESTS.map((q) => (
          <QuestCard key={q.id} quest={q} playerTier={tier} />
        ))}
      </ul>
    </section>
  );
}

function QuestCard({ quest, playerTier }: { quest: QuestPreview; playerTier: CefrTier }) {
  const fit = fitLabel(quest.tier, playerTier);
  return (
    <li className="flex flex-col rounded-2xl border border-line bg-cream/60 p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-2xl shadow-sm" aria-hidden="true">
          {quest.icon}
        </div>
        <div className="min-w-0">
          <h3 className="font-extrabold leading-tight">{quest.title}</h3>
          <p className="text-xs font-semibold text-muted">{quest.location}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <TierBadge tier={quest.tier} />
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${fit.className}`}>{fit.text}</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm leading-snug text-muted">{quest.premise}</p>

      <figure className="mt-3 rounded-xl rounded-tl-sm border border-line bg-white px-3 py-2">
        <figcaption className="text-[11px] font-black uppercase tracking-wide text-muted">{quest.npc}</figcaption>
        <blockquote className="text-sm font-semibold italic leading-snug">“{quest.openingLine}”</blockquote>
      </figure>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {quest.skills.map((s) => (
          <span key={s} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-muted ring-1 ring-line">
            {s}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <div className="flex items-center gap-3 text-sm font-black">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <CoinIcon /> {quest.reward.coins}
          </span>
          <span className="inline-flex items-center gap-1 text-xp-ink tabular-nums">
            <BoltIcon className="size-4" /> {quest.reward.xp} XP
          </span>
        </div>
        <button
          type="button"
          disabled
          className="inline-flex cursor-not-allowed items-center gap-1 rounded-xl bg-ink/10 px-3 py-1.5 text-xs font-black text-ink/50"
        >
          <LockIcon className="size-3.5" /> Start
        </button>
      </div>
    </li>
  );
}
