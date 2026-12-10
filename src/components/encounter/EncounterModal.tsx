import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Scenario } from '../../types/scenario';
import { useGame } from '../../store/useGame';
import { getApiKey, prefsStore, usePrefs } from '../../store/prefs';
import { createEngine } from '../../engine';
import { applyPassBar, MODE_INFO, type Difficulty } from '../../engine/adaptive';
import { createSession, npcLine, sessionReducer } from '../../engine/session';
import { codexUnlocks, objectiveProgress, summarizeEncounter, type EncounterSummary } from '../../engine/summary';
import { LEXICON_INDEX } from '../../data/scenarios';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useTts } from '../../hooks/useSpeech';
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
  /** Chosen by the adaptive engine when the encounter starts. */
  difficulty: Difficulty;
  onClose: (summary: EncounterSummary | null) => void;
  onReplay: () => void;
}

/** A short, human-feeling pause before the NPC answers (on top of any AI latency). */
const typingDelay = (text: string) => 600 + Math.min(900, text.length * 10);

/** Resolves after `ms`, or immediately when the encounter closes; leaves no timer or listener behind. */
function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const done = () => {
      window.clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = window.setTimeout(done, ms);
    signal.addEventListener('abort', done, { once: true });
  });
}

export function EncounterModal({ scenario, practice, difficulty, onClose, onReplay }: EncounterModalProps) {
  const { state, completeScenario } = useGame();
  const prefs = usePrefs();
  const spanish = prefs.spanishHelp;
  // Frozen for the whole encounter.
  const [playerName] = useState(state.player.name);
  const [playerTier] = useState(state.player.tier);
  // Offline: go straight to the built-in coach instead of failing AI requests.
  const [engine] = useState(() => createEngine(navigator.onLine ? prefs.ai : { ...prefs.ai, enabled: false }, getApiKey()));
  const [codexIds] = useState(() =>
    Object.keys(state.codex.vocabulary).filter((id) => LEXICON_INDEX[id]?.scenarioId !== scenario.id),
  );
  const [session, dispatch] = useReducer(sessionReducer, undefined, () =>
    createSession(scenario, playerName, difficulty.npcStyle),
  );
  const [view, setView] = useState<'chat' | 'results'>('chat');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showGoals, setShowGoals] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const tts = useTts();
  const { autoPlay, listenFirst } = prefs.voice;
  const spokenUpTo = useRef(-1);
  const lifetime = useRef<AbortController | null>(null);

  // One controller per mount: cancels typing timers and AI requests when the encounter closes.
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [session.messages.length, session.status]);

  // Auto-play: read new character lines aloud, in order, as they arrive.
  const { say } = tts;
  useEffect(() => {
    const fresh = session.messages.filter((m) => m.from === 'npc' && m.id > spokenUpTo.current);
    if (!fresh.length) return;
    spokenUpTo.current = fresh[fresh.length - 1].id;
    if (autoPlay) say(`npc-${fresh[0].id}`, fresh.map((m) => m.text).join(' '));
  }, [session.messages, autoPlay, say]);

  // Lines since the player's last reply stay hidden in listen-first mode.
  const lastPlayerId = session.messages.reduce((last, m) => (m.from === 'player' ? m.id : last), -1);

  const summary = useMemo(
    () =>
      session.status === 'done'
        ? summarizeEncounter(scenario, session.turns, session.hintsUsed, practice, playerName, {
            playerTier,
            mode: difficulty.mode,
            freeHints: difficulty.freeHints,
            rewardMultiplier: difficulty.rewardMultiplier,
            extraObjectives: difficulty.extraObjectives,
          })
        : null,
    [session.status, session.turns, session.hintsUsed, scenario, practice, playerName, playerTier, difficulty],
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
      metrics: summary.metrics,
      session: summary.session,
    });
  }, [summary, scenario, completeScenario]);

  const send = useCallback(
    async (text: string) => {
      const signal = lifetime.current?.signal;
      if (!signal || pending.current || session.status !== 'idle') return;
      pending.current = true;
      const step = scenario.steps[session.stepIndex];
      const next = scenario.steps[session.stepIndex + 1];
      dispatch({ type: 'SUBMIT', text });
      try {
        const [evaluation] = await Promise.all([
          engine.evaluateTurn({
            scenario,
            step,
            input: text,
            context: {
              playerName,
              playerTier,
              mode: difficulty.mode,
              npcStyle: difficulty.npcStyle,
              codexIds,
              history: session.messages
                .filter((m) => m.from !== 'system')
                .map((m) => ({ from: m.from === 'npc' ? ('npc' as const) : ('player' as const), text: m.text })),
              nextLine: next ? npcLine(next, difficulty.npcStyle, playerName) : null,
            },
          }, signal),
          wait(typingDelay(text), signal),
        ]);
        if (!signal.aborted) dispatch({ type: 'EVALUATED', text: text.trim(), evaluation: applyPassBar(evaluation, difficulty) });
      } finally {
        pending.current = false;
      }
    },
    [scenario, session.status, session.stepIndex, session.messages, engine, playerName, playerTier, difficulty, codexIds],
  );

  const requestClose = useCallback(() => {
    if (session.status === 'done' || session.turns.length === 0) onClose(summary);
    else setConfirmLeave(true);
  }, [session.status, session.turns.length, onClose, summary]);

  useModalBehavior(requestClose);

  const objectives = objectiveProgress(scenario, session.turns, difficulty.extraObjectives);
  const goalsDone = objectives.filter((o) => o.done).length;
  const currentStep = scenario.steps[session.stepIndex];
  const speaker = currentStep.speaker ?? scenario.npc;
  const mode = MODE_INFO[difficulty.mode];

  return (
    <div className="ui-overlay fixed inset-0 z-50 flex items-stretch justify-center bg-ink/50 backdrop-blur-sm lg:items-center lg:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="encounter-title"
        className="ui-panel flex h-dvh w-full flex-col bg-cream lg:h-[min(880px,94dvh)] lg:max-w-6xl lg:overflow-hidden lg:rounded-3xl lg:shadow-2xl"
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
                <span
                  className="hidden rounded-full bg-sand px-2 py-0.5 text-[11px] font-black text-muted sm:inline"
                  title={difficulty.reasons.join(' ')}
                >
                  {mode.icon} {mode.label}
                  {difficulty.auto ? ' · auto' : ''}
                </span>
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
          {tts.supported && (
            <button
              type="button"
              onClick={() => {
                if (autoPlay) tts.stop();
                prefsStore.update({ voice: { autoPlay: !autoPlay } });
              }}
              aria-pressed={autoPlay}
              title={autoPlay ? 'Characters speak their lines aloud' : 'Turn on to hear every line'}
              className={`rounded-full px-2.5 py-1 text-xs font-black transition ${autoPlay ? 'bg-xp text-white' : 'bg-sand text-muted hover:text-ink'}`}
            >
              {autoPlay ? '🔊' : '🔇'} <span className="hidden sm:inline">Voice</span>
            </button>
          )}
          <SpanishToggle on={spanish} onChange={(on) => prefsStore.update({ spanishHelp: on })} />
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
                  <EncounterSidebar scenario={scenario} session={session} spanish={spanish} difficulty={difficulty} engineLabel={engine.label} />
                </div>
              )}
              <div ref={scrollRef} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5">
                {session.messages.map((m, i) => {
                  const prev = session.messages[i - 1];
                  const showSpeaker = m.from === 'npc' && (prev?.from !== 'npc' || prev.speaker?.name !== m.speaker?.name);
                  return (
                    <ChatBubble
                      key={m.id}
                      message={m}
                      scenario={scenario}
                      showSpeaker={showSpeaker}
                      concealed={listenFirst && m.from === 'npc' && m.id > lastPlayerId && session.status !== 'done'}
                    />
                  );
                })}
                {session.status === 'waiting' && <TypingBubble avatar={speaker.avatar} />}
              </div>
              <Composer
                scenario={scenario}
                session={session}
                spanish={spanish}
                freeHints={difficulty.freeHints}
                engineLabel={engine.label}
                onSend={send}
                onHint={() => dispatch({ type: 'REVEAL_HINT' })}
                onSkip={() => dispatch({ type: 'SKIP_WITH_EXAMPLE' })}
                onShowResults={() => setView('results')}
              />
            </div>
            <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-line bg-white p-5 lg:block" aria-label="Objectives and target phrases">
              <EncounterSidebar scenario={scenario} session={session} spanish={spanish} difficulty={difficulty} engineLabel={engine.label} />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
