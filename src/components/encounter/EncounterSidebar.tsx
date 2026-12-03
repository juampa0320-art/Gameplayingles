import type { Scenario } from '../../types/scenario';
import type { Session } from '../../engine/session';
import { objectiveProgress } from '../../engine/summary';
import { MODE_INFO, type Difficulty } from '../../engine/adaptive';
import { CheckIcon } from '../ui/icons';

interface EncounterSidebarProps {
  scenario: Scenario;
  session: Session;
  spanish: boolean;
  difficulty: Difficulty;
  engineLabel: string;
}

export function EncounterSidebar({ scenario, session, spanish, difficulty, engineLabel }: EncounterSidebarProps) {
  const step = scenario.steps[session.stepIndex];
  const speaker = step.speaker ?? scenario.npc;
  const objectives = objectiveProgress(scenario, session.turns, difficulty.extraObjectives);
  const mode = MODE_INFO[difficulty.mode];
  const used = new Set(session.turns.flatMap((t) => t.evaluation.lexiconUsed));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-cream text-2xl ring-1 ring-line" aria-hidden="true">
          {speaker.avatar}
        </div>
        <div>
          <p className="font-black leading-tight">{speaker.name}</p>
          <p className="text-xs font-semibold text-muted">{speaker.role}</p>
        </div>
      </div>
      <p className="text-sm leading-snug text-muted">{spanish ? scenario.premise.es : scenario.premise.en}</p>

      <section className="rounded-2xl bg-sand/60 p-3">
        <p className="text-sm font-black">
          {mode.icon} {mode.label} mode{difficulty.auto ? ' (adaptive)' : ''}
        </p>
        <p className="mt-0.5 text-xs leading-snug text-muted">{mode.summary}</p>
        {difficulty.reasons.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-xs leading-snug text-muted">
            {difficulty.reasons.map((r) => (
              <li key={r}>· {r}</li>
            ))}
          </ul>
        )}
        <p className="mt-1.5 text-[11px] font-bold text-xp-ink">{engineLabel}</p>
      </section>

      <section>
        <h3 className="text-[11px] font-black uppercase tracking-wider text-muted">Objectives</h3>
        <ul className="mt-2 space-y-1.5">
          {objectives.map(({ objective, progress, done }) => (
            <li key={objective.id} className="flex items-center gap-2 text-sm">
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full ${done ? 'bg-qol text-white' : 'bg-sand text-transparent'}`}
                aria-hidden="true"
              >
                <CheckIcon className="size-3" />
              </span>
              <span className={`flex-1 ${done ? 'font-bold' : ''}`}>{objective.label}</span>
              <span className="text-xs font-black tabular-nums text-muted">
                {Math.min(progress, objective.count)}/{objective.count}
              </span>
              <span className="sr-only">{done ? 'done' : 'not done yet'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-[11px] font-black uppercase tracking-wider text-muted">Target phrases</h3>
        <ul className="mt-2 space-y-1.5">
          {scenario.lexicon.map((l) => {
            const current = step.targets.includes(l.id);
            return (
              <li
                key={l.id}
                className={`rounded-xl px-2.5 py-1.5 text-sm ${current ? 'bg-xp-soft ring-1 ring-xp/25' : ''}`}
              >
                <span className={`font-black ${used.has(l.id) ? 'text-qol-ink' : current ? 'text-xp-ink' : ''}`}>
                  {used.has(l.id) ? '✓' : '✦'} {l.term}
                </span>
                <span className="text-muted"> — {spanish ? l.meaningEs : l.meaning}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
