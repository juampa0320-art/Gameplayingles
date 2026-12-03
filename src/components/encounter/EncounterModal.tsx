import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Scenario } from '../../types/scenario';
import { useGame } from '../../store/useGame';
import { activeEngine } from '../../engine';
import { createSession, sessionReducer } from '../../engine/session';
import { codexUnlocks, objectiveProgress, summarizeEncounter, type EncounterSummary } from '../../engine/summary';
import { usePersistentToggle } from '../../hooks/usePersistentToggle';
import { LevelBadge } from '../ui/LevelBadge';
import { SpanishToggle } from '../ui/SpanishToggle';
import { ChatBubble, TypingBubble } from './ChatBubble';
import { Composer } from './Composer';
import { EncounterSidebar } from './EncounterSidebar';
import { ResultsView } from './ResultsView';

interface EncounterModalProps {
  scenario: Scenario;
  /** Already completed today: reduced rewards. Frozen when the encounter starts. */
  practice: boolean;
  onClose: (summary: EncounterSummary | null) => void;
  onReplay: () => void;
}

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
/** A short, human-feeling pause before the NPC answers. */
const typingDelay = (text: string) => 600 + Math.min(900, text.length * 10);

export function EncounterModal({ scenario, practice, onClose, onReplay }: EncounterModalProps) {
  const { state, completeScenario } = useGame();
  const [playerName] = useState(state.player.name);
  const [session, dispatch] = useReducer(sessionReducer, undefined, () => createSession(scenario, playerName));
  const [spanish, setSpanish] = usePersistentToggle('fluent-life:spanish-help');
  const [view, setView] = useState<'chat' | 'results'>('chat');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showGoals, setShowGoals] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Lock page scroll behind the dialog.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [session.messages.length, session.status]);

  const summary = useMemo(
    () =>
      session.status === 'done'
        ? summarizeEncounter(scenario, session.turns, session.hintsUsed, practice, playerName)
        : null,
    [session.status, session.turns, session.hintsUsed, scenario, practice, playerName],
  );

  // Award coins, XP and Codex entries exactly once, the moment the encounter ends.
  const awarded = useRef(false);
  useEffect(() => {
    if (!summary || awarded.current) return;
    awarded.current = true;
    completeScenario({
      scenarioId: scenario.id,
      stars: summary.stars,
      score: summary.avgScore,
      coins: summary.reward.coins,
      xp: summary.reward.xp,
      unlocks: codexUnlocks(scenario, summary),
    });
  }, [summary, scenario, completeScenario]);

  const send = useCallback(
    async (text: string) => {
      if (pending.current || session.status !== 'idle') return;
      pending.current = true;
      const step = scenario.steps[session.stepIndex];
      dispatch({ type: 'SUBMIT', text });
      try {
        const [evaluation] = await Promise.all([
          activeEngine.evaluateTurn({ scenario, step, input: text }),
          wait(typingDelay(text)),
        ]);
        if (alive.current) dispatch({ type: 'EVALUATED', text: text.trim(), evaluation });
      } finally {
        pending.current = false;
      }
    },
    [scenario, session.status, session.stepIndex],
  );

  const requestClose = useCallback(() => {
    if (session.status === 'done' || session.turns.length === 0) onClose(summary);
    else setConfirmLeave(true);
  }, [session.status, session.turns.length, onClose, summary]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestClose]);

  const objectives = objectiveProgress(scenario, session.turns);
  const goalsDone = objectives.filter((o) => o.done).length;
  const currentStep = scenario.steps[session.stepIndex];
  const speaker = currentStep.speaker ?? scenario.npc;

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/50 backdrop-blur-sm lg:items-center lg:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="encounter-title"
        className="flex h-dvh w-full flex-col bg-cream lg:h-[min(880px,94dvh)] lg:max-w-6xl lg:overflow-hidden lg:rounded-3xl lg:shadow-2xl"
      >
        <header className="flex items-center gap-2 border-b border-line bg-white px-3 py-2.5 sm:gap-3 sm:px-4">
          <button
            type="button"
            onClick={requestClose}
            className="rounded-xl px-2.5 py-1.5 text-sm font-black text-muted hover:bg-sand hover:text-ink focus-visible:outline-2 focus-visible:outline-xp"
          >
            ← <span className="sr-only sm:not-sr-only">{view === 'results' ? 'Home' : 'Leave'}</span>
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="hidden text-2xl sm:inline" aria-hidden="true">
              {scenario.icon}
            </span>
            <div className="min-w-0">
              <h2 id="encounter-title" className="truncate font-black leading-tight">
                {scenario.title}
              </h2>
              <div className="flex items-center gap-2">
                <LevelBadge tier={scenario.tier} label={scenario.levelLabel} />
                <ol className="flex gap-1" aria-label={`Step ${Math.min(session.stepIndex + 1, scenario.steps.length)} of ${scenario.steps.length}`}>
                  {scenario.steps.map((s, i) => (
                    <li
                      key={s.id}
                      className={`h-1.5 w-3 rounded-full sm:w-6 ${
                        i < session.turns.length ? 'bg-qol' : i === session.stepIndex && session.status !== 'done' ? 'bg-coral' : 'bg-ink/10'
                      }`}
                    />
                  ))}
                </ol>
                {practice && <span className="hidden text-[11px] font-black text-muted sm:inline">Practice run</span>}
              </div>
            </div>
          </div>
          {view === 'chat' && (
            <button
              type="button"
              onClick={() => setShowGoals((v) => !v)}
              aria-expanded={showGoals}
              className="rounded-full bg-sand px-2.5 py-1 text-xs font-black text-muted hover:text-ink lg:hidden"
            >
              Goals {goalsDone}/{objectives.length}
            </button>
          )}
          <SpanishToggle on={spanish} onChange={setSpanish} />
        </header>

        {confirmLeave && (
          <div role="alertdialog" aria-label="Leave conversation?" className="flex flex-wrap items-center gap-2 border-b border-coral/30 bg-coral-soft px-4 py-2.5">
            <p className="flex-1 text-sm font-bold text-coral-ink">Leave this conversation? Your progress in it won&apos;t be saved.</p>
            <button
              type="button"
              autoFocus
              onClick={() => setConfirmLeave(false)}
              className="rounded-lg bg-white px-3 py-1.5 text-sm font-black ring-1 ring-line"
            >
              Keep playing
            </button>
            <button type="button" onClick={() => onClose(null)} className="rounded-lg bg-coral-strong px-3 py-1.5 text-sm font-black text-white">
              Leave
            </button>
          </div>
        )}

        {view === 'results' && summary ? (
          <ResultsView scenario={scenario} summary={summary} spanish={spanish} onClose={() => onClose(summary)} onReplay={onReplay} />
        ) : (
          <div className="flex min-h-0 flex-1">
            <div className="flex min-w-0 flex-1 flex-col">
              {showGoals && (
                <div className="max-h-[45dvh] overflow-y-auto border-b border-line bg-white p-4 lg:hidden">
                  <EncounterSidebar scenario={scenario} session={session} spanish={spanish} />
                </div>
              )}
              <div ref={scrollRef} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5">
                {session.messages.map((m, i) => {
                  const prev = session.messages[i - 1];
                  const showSpeaker = m.from === 'npc' && (prev?.from !== 'npc' || prev.speaker?.name !== m.speaker?.name);
                  return <ChatBubble key={m.id} message={m} scenario={scenario} showSpeaker={showSpeaker} />;
                })}
                {session.status === 'waiting' && <TypingBubble avatar={speaker.avatar} />}
              </div>
              <Composer
                scenario={scenario}
                session={session}
                spanish={spanish}
                onSend={send}
                onHint={() => dispatch({ type: 'REVEAL_HINT' })}
                onSkip={() => dispatch({ type: 'SKIP_WITH_EXAMPLE' })}
                onShowResults={() => setView('results')}
              />
            </div>
            <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-line bg-white p-5 lg:block" aria-label="Objectives and target phrases">
              <EncounterSidebar scenario={scenario} session={session} spanish={spanish} />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
