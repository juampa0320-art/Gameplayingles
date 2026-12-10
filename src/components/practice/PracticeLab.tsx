import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../../store/useGame';
import { drillDayKey } from '../../store/gameReducer';
import { buildDrill, drillReward, PASS_MARK, type DrillItem, type DrillKind } from '../../engine/practice';
import { compareSpeech, type SpeechComparison } from '../../speech/compare';
import { useTts } from '../../hooks/useSpeech';
import { sttSupported } from '../../speech/stt';
import { Modal } from '../ui/Modal';
import { ProgressBar } from '../ui/ProgressBar';
import { BoltIcon, CoinIcon } from '../ui/icons';
import { MicButton } from '../speech/MicButton';
import { usePwa } from '../../pwa/pwa';
import { WordDiff } from '../speech/WordDiff';

interface ItemResult {
  accuracy: number;
  passed: boolean;
}

interface Earned {
  coins: number;
  xp: number;
}

const KIND_INFO: Record<DrillKind, { icon: string; title: string; blurb: string; how: string }> = {
  listening: {
    icon: '🎧',
    title: 'Listening · Dictation',
    blurb: 'Hear a real line from the game and type exactly what you hear.',
    how: 'Play it as often as you like — try 🐢 slow mode if it’s fast. Small typos are forgiven.',
  },
  speaking: {
    icon: '🎙️',
    title: 'Speaking · Shadowing',
    blurb: 'Listen to a natural answer, then say it out loud. The mic checks every word.',
    how: 'Copy the rhythm, not just the words. You get 3 tries per sentence; your best one counts.',
  },
};

const percent = (x: number) => `${Math.round(x * 100)}%`;
const MAX_TRIES = 3;

export function PracticeLab({ initialKind = 'listening', onClose }: { initialKind?: DrillKind; onClose: (earned: Earned | null) => void }) {
  const { state, completeDrill } = useGame();
  const tts = useTts();
  const micReady = sttSupported();
  const { online } = usePwa();
  const available: Record<DrillKind, boolean> = { listening: tts.supported, speaking: micReady };
  const [kind, setKind] = useState<DrillKind>(initialKind);
  const [phase, setPhase] = useState<'intro' | 'drill' | 'done'>('intro');
  const [round, setRound] = useState(0);
  const [items, setItems] = useState<DrillItem[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<ItemResult[]>([]);
  const [last, setLast] = useState<{ passed: number; total: number; accuracy: number; earned: Earned } | null>(null);
  const [total, setTotal] = useState<Earned>({ coins: 0, xp: 0 });

  const { day } = state.player;
  const repeatOf = (k: DrillKind) => state.practice[drillDayKey(k)] === day;
  const labChallenge = state.daily.challenges.find((c) => c.kind === 'lab');

  const start = (k: DrillKind) => {
    const seed = day * 31 + state.stats.drillsCompleted * 7 + round;
    setKind(k);
    setItems(buildDrill(k, state.player.tier, state.codex, state.player.name, seed));
    setIndex(0);
    setResults([]);
    setRound((r) => r + 1);
    setPhase('drill');
  };

  const record = (result: ItemResult) => setResults((r) => [...r.slice(0, index), result]);

  const next = () => {
    if (index + 1 < items.length) {
      setIndex(index + 1);
      return;
    }
    const passed = results.filter((r) => r.passed).length;
    const accuracy = results.reduce((sum, r) => sum + r.accuracy, 0) / Math.max(1, items.length);
    const earned = drillReward(kind, passed, items.length, repeatOf(kind));
    completeDrill({ kind, passed, total: items.length, accuracy });
    setLast({ passed, total: items.length, accuracy, earned });
    setTotal((t) => ({ coins: t.coins + earned.coins, xp: t.xp + earned.xp }));
    setPhase('done');
  };

  const close = () => onClose(total.coins || total.xp ? total : null);
  const item = items[index];
  const answered = results[index];
  const info = KIND_INFO[kind];

  return (
    <Modal
      title="Listening & Speaking Lab"
      icon="🎧"
      onClose={close}
      footer={
        phase === 'drill' ? (
          <div className="flex items-center gap-3">
            <ProgressBar value={(index + (answered ? 1 : 0)) / items.length} color="var(--color-xp)" label="Drill progress" />
            <span className="shrink-0 text-xs font-black tabular-nums text-muted">
              {index + 1}/{items.length}
            </span>
          </div>
        ) : undefined
      }
    >
      <div className="p-4 sm:p-6">
        {phase === 'intro' && (
          <div className="ui-fade">
            <p className="text-sm text-muted">
              Train your ear and your accent with sentences from your scenarios and your own Codex, sized to your level ({state.player.tier}).
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(['listening', 'speaking'] as DrillKind[]).map((k) => {
                const i = KIND_INFO[k];
                const ok = available[k];
                return (
                  <div key={k} className="flex flex-col rounded-2xl border border-line bg-white p-4">
                    <p className="text-3xl" aria-hidden="true">
                      {i.icon}
                    </p>
                    <h3 className="mt-1 font-black">{i.title}</h3>
                    <p className="mt-0.5 flex-1 text-sm text-muted">{i.blurb}</p>
                    <p className="mt-2 text-xs font-bold text-muted">
                      {ok
                        ? repeatOf(k)
                          ? 'Done today · practice rewards'
                          : `Full rewards today · up to ${drillReward(k, 6, 6, false).coins} coins`
                        : k === 'speaking'
                          ? 'Needs speech recognition: open the game in Chrome, Edge or Safari.'
                          : 'This browser has no speech voices.'}
                    </p>
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => start(k)}
                      className="mt-3 self-start rounded-xl bg-ink px-4 py-2 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40 disabled:hover:translate-y-0"
                    >
                      Start {k} →
                    </button>
                  </div>
                );
              })}
            </div>
            {!online && micReady && (
              <p className="mt-3 rounded-xl bg-sand/70 px-3 py-2 text-xs font-semibold text-muted">
                📴 Offline: listening works with your phone&apos;s voices. Speech recognition on Android needs internet, so speaking may
                not work until you reconnect.
              </p>
            )}
            {labChallenge && (
              <p className={`mt-4 rounded-xl px-3 py-2 text-sm font-bold ${labChallenge.done ? 'bg-qol-soft text-qol-ink' : 'bg-coin-soft text-coin-ink'}`}>
                🎯 Today&apos;s challenge: {labChallenge.label} {labChallenge.done ? '✓' : `· +${labChallenge.coins} coins`}
              </p>
            )}
          </div>
        )}

        {phase === 'drill' && item && (
          <div key={`${round}-${index}`} className="ui-fade">
            <p className="text-[11px] font-black uppercase tracking-wider text-muted">
              {info.icon} {info.title}
            </p>
            <p className="mt-0.5 text-xs text-muted">{info.how}</p>
            {kind === 'listening' ? (
              <DictationItem item={item} result={answered} onResult={record} />
            ) : (
              <ShadowingItem item={item} result={answered} onResult={record} />
            )}
            {answered && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  autoFocus
                  onClick={next}
                  className="rounded-xl bg-ink px-5 py-2.5 font-black text-white transition hover:-translate-y-0.5"
                >
                  {index + 1 < items.length ? 'Next →' : 'See results →'}
                </button>
              </div>
            )}
          </div>
        )}

        {phase === 'done' && last && (
          <div className="ui-fade text-center">
            <p className="text-5xl" aria-hidden="true">
              {last.passed === last.total ? '🏆' : last.accuracy >= 0.6 ? '🎉' : '💪'}
            </p>
            <h3 className="mt-2 text-xl font-black">
              {last.passed}/{last.total} sentences passed · {percent(last.accuracy)} accuracy
            </h3>
            <p className="mt-1 text-sm text-muted">
              {last.accuracy >= 0.8
                ? 'Excellent ear and voice — you are ready for faster speech.'
                : last.accuracy >= 0.6
                  ? 'Good work. Replay the tricky ones in slow mode and try again.'
                  : 'Real progress starts here. Use 🐢 slow mode and focus on the small words.'}
            </p>
            <div className="mx-auto mt-4 grid max-w-xs grid-cols-2 gap-2">
              <div className="rounded-2xl bg-coin-soft px-3 py-2 font-black text-coin-ink">
                <span className="inline-flex items-center gap-1">
                  <CoinIcon /> +{last.earned.coins}
                </span>
              </div>
              <div className="rounded-2xl bg-xp-soft px-3 py-2 font-black text-xp-ink">
                <span className="inline-flex items-center gap-1">
                  <BoltIcon className="size-4" /> +{last.earned.xp} XP
                </span>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => start(kind)} className="rounded-xl bg-white px-4 py-2.5 font-black ring-1 ring-line hover:bg-sand">
                ↻ Another round
              </button>
              {available[kind === 'listening' ? 'speaking' : 'listening'] && (
                <button
                  type="button"
                  onClick={() => start(kind === 'listening' ? 'speaking' : 'listening')}
                  className="rounded-xl bg-white px-4 py-2.5 font-black ring-1 ring-line hover:bg-sand"
                >
                  {kind === 'listening' ? '🎙️ Try speaking' : '🎧 Try listening'}
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={close}
                className="rounded-xl bg-coral-strong px-5 py-2.5 font-black text-white shadow-sm transition hover:-translate-y-0.5"
              >
                Back home →
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function PlayControls({ item, autoPlay = false }: { item: DrillItem; autoPlay?: boolean }) {
  const { say, speakingId, stop } = useTts();
  const [plays, setPlays] = useState(0);
  const play = (slow: boolean) => {
    const id = `${item.id}-${slow ? 'slow' : 'normal'}`;
    if (speakingId === id) return stop();
    say(id, item.text, slow ? { rate: 0.75 } : {});
    setPlays((n) => n + 1);
  };
  // Play once when the sentence appears.
  const sayRef = useRef(say);
  useEffect(() => {
    sayRef.current = say;
  });
  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setTimeout(() => sayRef.current(`${item.id}-normal`, item.text), 250);
    return () => window.clearTimeout(timer);
  }, [autoPlay, item]);

  const btn = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-2xl px-4 py-3 font-black shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp ${
      active ? 'bg-xp text-white' : 'bg-xp-soft text-xp-ink'
    }`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => play(false)} className={btn(speakingId === `${item.id}-normal`)} aria-label="Play the sentence">
        <span aria-hidden="true">{speakingId === `${item.id}-normal` ? '■' : '🔊'}</span> Play
      </button>
      <button type="button" onClick={() => play(true)} className={btn(speakingId === `${item.id}-slow`)} aria-label="Play slowly">
        <span aria-hidden="true">{speakingId === `${item.id}-slow` ? '■' : '🐢'}</span> Slow
      </button>
      {plays > 0 && <span className="text-xs font-bold text-muted">Played {plays}×</span>}
    </div>
  );
}

function Feedback({ item, comparison, passed, heard }: { item: DrillItem; comparison: SpeechComparison; passed: boolean; heard?: string }) {
  return (
    <div
      role="status"
      className={`ui-rise mt-4 rounded-2xl px-4 py-3 ${passed ? 'bg-qol-soft text-qol-ink' : 'bg-coral-soft text-coral-ink'}`}
    >
      <p className="font-black">
        {passed ? '✓ ' : '✗ '}
        {percent(comparison.accuracy)} of the words {passed ? '— great!' : '— keep going'}
      </p>
      <div className="mt-2 rounded-xl bg-white px-3 py-2 text-ink">
        <WordDiff comparison={comparison} />
      </div>
      {heard !== undefined && <p className="mt-2 text-sm text-ink/80">We heard: “{heard}”</p>}
      <p className="mt-2 text-sm font-semibold text-ink">“{item.text}”</p>
      <p className="text-xs text-ink/60">From: {item.source}</p>
    </div>
  );
}

function DictationItem({ item, result, onResult }: { item: DrillItem; result?: ItemResult; onResult: (r: ItemResult) => void }) {
  const [text, setText] = useState('');
  const comparison = useMemo(() => (result ? compareSpeech(item.text, text) : null), [result, item.text, text]);
  const check = () => {
    if (result || !text.trim()) return;
    const c = compareSpeech(item.text, text);
    onResult({ accuracy: c.accuracy, passed: c.accuracy >= PASS_MARK.listening });
  };
  return (
    <div className="mt-4">
      <PlayControls item={item} autoPlay />
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <input
          autoFocus
          value={text}
          disabled={Boolean(result)}
          onChange={(e) => setText(e.target.value)}
          aria-label="Type what you hear"
          placeholder="Type what you hear…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2.5 font-semibold outline-none focus:border-xp focus:ring-2 focus:ring-xp/20"
        />
        <button
          type="submit"
          disabled={Boolean(result) || !text.trim()}
          className="rounded-xl bg-ink px-4 font-black text-white transition disabled:bg-ink/15 disabled:text-ink/40"
        >
          Check
        </button>
      </form>
      {!result && (
        <button type="button" onClick={() => onResult({ accuracy: 0, passed: false })} className="mt-2 text-xs font-bold text-muted underline underline-offset-2">
          I can’t catch it — show me
        </button>
      )}
      {result && comparison && <Feedback item={item} comparison={comparison} passed={result.passed} />}
    </div>
  );
}

function ShadowingItem({ item, result, onResult }: { item: DrillItem; result?: ItemResult; onResult: (r: ItemResult) => void }) {
  const [tries, setTries] = useState<{ heard: string; comparison: SpeechComparison }[]>([]);
  const [live, setLive] = useState('');
  const best = tries.reduce<(typeof tries)[number] | null>((b, t) => (!b || t.comparison.accuracy > b.comparison.accuracy ? t : b), null);
  const latest = tries[tries.length - 1];
  const passedNow = Boolean(best && best.comparison.accuracy >= PASS_MARK.speaking);

  const onTranscript = (heard: string) => {
    setLive('');
    const comparison = compareSpeech(item.text, heard);
    const nextTries = [...tries, { heard, comparison }];
    setTries(nextTries);
    const bestAcc = Math.max(...nextTries.map((t) => t.comparison.accuracy));
    // Lock in the result once it passes or the tries run out.
    if (bestAcc >= PASS_MARK.speaking || nextTries.length >= MAX_TRIES) {
      onResult({ accuracy: bestAcc, passed: bestAcc >= PASS_MARK.speaking });
    }
  };

  return (
    <div className="mt-4">
      <p className="rounded-2xl bg-white px-4 py-3 text-lg font-semibold leading-snug ring-1 ring-line">{item.text}</p>
      <p className="mt-1 text-xs text-muted">From: {item.source}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PlayControls item={item} />
        {!result && (
          <MicButton
            size="lg"
            label={tries.length ? `Try again (${MAX_TRIES - tries.length} left)` : 'Say it'}
            onInterim={setLive}
            onTranscript={onTranscript}
          />
        )}
      </div>
      {live && !result && (
        <p className="mt-2 text-sm italic text-muted" aria-live="polite">
          🎙️ {live}
        </p>
      )}
      {latest && !result && (
        <div className="ui-rise mt-4 rounded-2xl bg-coin-soft px-4 py-3 text-coin-ink">
          <p className="font-black">
            {percent(latest.comparison.accuracy)} — almost! Listen again and repeat the highlighted words.
          </p>
          <div className="mt-2 rounded-xl bg-white px-3 py-2 text-ink">
            <WordDiff comparison={latest.comparison} />
          </div>
          <p className="mt-2 text-sm text-ink/80">We heard: “{latest.heard}”</p>
        </div>
      )}
      {!result && (
        <button
          type="button"
          onClick={() => onResult({ accuracy: best?.comparison.accuracy ?? 0, passed: passedNow })}
          className="mt-3 text-xs font-bold text-muted underline underline-offset-2"
        >
          Skip this sentence
        </button>
      )}
      {result && best && <Feedback item={item} comparison={best.comparison} passed={result.passed} heard={best.heard} />}
      {result && !best && (
        <p role="status" className="ui-rise mt-4 rounded-2xl bg-coral-soft px-4 py-3 font-bold text-coral-ink">
          Skipped — you’ll meet this sentence again.
        </p>
      )}
    </div>
  );
}
