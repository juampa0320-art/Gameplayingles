import type { ReactNode } from 'react';
import type { Scenario } from '../../types/scenario';
import type { EncounterSummary, UpgradeExample } from '../../engine/summary';
import { PRACTICE_COINS, PRACTICE_XP } from '../../engine/summary';
import { QUESTION_TYPE_LABELS } from '../../engine/questions';
import { normalize } from '../../engine/text';
import { Stars } from '../ui/Stars';
import { BoltIcon, CheckIcon, CoinIcon } from '../ui/icons';

const HEADLINES = { 1: 'You got through it!', 2: 'Nice conversation!', 3: 'Outstanding — that sounded natural!' } as const;

interface ResultsViewProps {
  scenario: Scenario;
  summary: EncounterSummary;
  spanish: boolean;
  onClose: () => void;
  onReplay: () => void;
}

export function ResultsView({ scenario, summary, spanish, onClose, onReplay }: ResultsViewProps) {
  const { reward } = summary;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
        {/* Hero + rewards */}
        <section className="ui-rise rounded-3xl bg-ink p-5 text-white shadow-lg sm:p-6">
          <p className="text-xs font-black uppercase tracking-wider text-white/60">
            {scenario.icon} {scenario.title} · complete
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-black leading-tight">{HEADLINES[summary.stars]}</h2>
            <Stars count={summary.stars} className="size-7" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-xs font-black uppercase tracking-wider text-white/60">Coins</p>
              <p className="flex items-center gap-1.5 text-2xl font-black tabular-nums">
                <CoinIcon className="size-6" />+{reward.coins}
              </p>
              <p className="mt-0.5 text-xs text-white/70">
                {reward.baseCoins} base + {reward.bonusCoins} bonus
                {reward.hintPenalty > 0 && ` − ${reward.hintPenalty} extra hints`}
                {reward.multiplier !== 1 && ` · ${reward.multiplier > 1 ? 'Challenge' : 'Support'} ×${reward.multiplier}`}
                {reward.practice && ` · practice ×${PRACTICE_COINS}`}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="text-xs font-black uppercase tracking-wider text-white/60">Fluency XP</p>
              <p className="flex items-center gap-1.5 text-2xl font-black tabular-nums">
                <BoltIcon className="size-6 text-[#b9b0ff]" />+{reward.xp}
              </p>
              <p className="mt-0.5 text-xs text-white/70">
                {reward.baseXp} base + {reward.bonusXp} performance
                {reward.multiplier !== 1 && ` · ×${reward.multiplier}`}
                {reward.practice && ` · practice ×${PRACTICE_XP}`}
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm text-white/80">
            Average reply score <b className="text-white">{summary.avgScore}/100</b> · {summary.hintsUsed} hint
            {summary.hintsUsed === 1 ? '' : 's'} used
            {reward.practice && ' · Practice run: you already completed this today, so rewards are reduced.'}
          </p>
        </section>

        <Card title="Objectives">
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {summary.objectives.map(({ objective, progress, done }) => (
              <li key={objective.id} className="flex items-center gap-2 text-sm">
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-full ${done ? 'bg-qol text-white' : 'bg-sand text-transparent'}`}
                  aria-hidden="true"
                >
                  <CheckIcon className="size-3" />
                </span>
                <span className={done ? 'font-bold' : 'text-muted'}>{objective.label}</span>
                <span className="ml-auto text-xs font-black tabular-nums text-muted">
                  {Math.min(progress, objective.count)}/{objective.count}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card title="✅ What worked well">
            <List items={summary.strengths} />
          </Card>
          <Card title="🎯 Focus next time">
            <List items={summary.focus.length ? summary.focus : ['Keep going — try the next level up!']} />
          </Card>
        </div>

        <Card title="B1 → C2 upgrade examples" subtitle="Your own words, then how the same idea sounds as your English grows.">
          <ol className="space-y-3">
            {summary.upgrades.map((u, i) => (
              <UpgradeRow key={u.stepId} index={i} upgrade={u} />
            ))}
          </ol>
        </Card>

        <Card title="📖 Unlocked in your Codex" subtitle="Saved automatically — review them any time in the Codex tab.">
          <p className="text-[11px] font-black uppercase tracking-wider text-muted">Vocabulary</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {summary.lexicon.map(({ seed, used }) => (
              <li
                key={seed.id}
                title={spanish ? seed.meaningEs : seed.meaning}
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${used ? 'bg-qol-soft text-qol-ink' : 'bg-sand text-muted'}`}
              >
                {used ? '✓ ' : ''}
                {seed.term}
                {spanish && <span className="font-semibold opacity-80"> · {seed.meaningEs}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] font-black uppercase tracking-wider text-muted">Question patterns</p>
          <ul className="mt-2 space-y-1.5">
            {summary.patterns.map(({ seed, used }) => (
              <li key={seed.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className={`font-black ${used ? 'text-qol-ink' : ''}`}>
                  {used ? '✓ ' : ''}
                  {seed.pattern}
                </span>
                <span className="text-xs text-muted">
                  {QUESTION_TYPE_LABELS[seed.type]} · {spanish ? seed.useEs : seed.use}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs font-semibold text-muted">✓ = you used it in this conversation.</p>
        </Card>

        <div className="flex flex-wrap justify-end gap-2 pb-2">
          <button
            type="button"
            onClick={onReplay}
            className="rounded-xl bg-white px-4 py-2.5 font-black text-ink shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
          >
            Practice again
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-coral-strong px-4 py-2.5 font-black text-white shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
          >
            Back home &amp; spend coins →
          </button>
        </div>
      </div>
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="ui-rise rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-5">
      <h3 className="font-black">{title}</h3>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 text-sm leading-snug">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ink/30" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Line({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${className}`}>
      <p className="text-[11px] font-black uppercase tracking-wider opacity-75">{label}</p>
      <p className="font-semibold leading-snug">{children}</p>
    </div>
  );
}

function UpgradeRow({ index, upgrade: u }: { index: number; upgrade: UpgradeExample }) {
  const fixes = u.polished?.changes ?? [];
  const said = normalize(u.said);
  const match = said === normalize(u.c2) ? 'C2' : said === normalize(u.b2) ? 'B2' : null;
  const saidLabel = u.skipped ? 'Your best try (example shown)' : match ? `You said · matches the ${match} model ✓` : 'You said';
  return (
    <li className="rounded-2xl border border-line p-3">
      <p className="text-xs font-bold text-muted">
        Step {index + 1} · {u.task}
      </p>
      <div className="mt-2 grid gap-1.5 text-sm">
        <Line label={saidLabel} className={match ? 'bg-qol-soft text-qol-ink' : 'bg-sand'}>
          “{u.said}”
        </Line>
        {u.polished && (
          <div className="rounded-xl bg-coral-soft px-3 py-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-coral-ink">Polished</p>
            <p className="font-semibold leading-snug">“{u.polished.text}”</p>
            <ul className="mt-1 space-y-0.5 text-xs text-muted">
              {fixes.map((c) => (
                <li key={`${c.from}-${c.to}`}>
                  <s className="decoration-coral-ink/60">{c.from}</s> → <b className="text-ink">{c.to}</b> — {c.why}
                </li>
              ))}
            </ul>
          </div>
        )}
        {u.ai ? (
          <>
            <Line label="B2 · your sentence, improved (AI)" className="bg-xp-soft text-xp-ink">
              “{u.ai.better}”
            </Line>
            <Line label="C2 · your sentence, native-like (AI)" className="bg-coin-soft text-coin-ink">
              “{u.ai.native}”
            </Line>
            {u.ai.note && <p className="px-1 text-xs font-semibold leading-snug text-xp-ink">✦ {u.ai.note}</p>}
          </>
        ) : (
          <>
            {!match && (
              <Line label="B2 · more natural" className="bg-xp-soft text-xp-ink">
                “{u.b2}”
              </Line>
            )}
            {match !== 'C2' && (
              <Line label="C2 · native-like" className="bg-coin-soft text-coin-ink">
                “{u.c2}”
              </Line>
            )}
          </>
        )}
        <p className="px-1 text-xs leading-snug text-muted">💡 {u.why}</p>
      </div>
    </li>
  );
}
