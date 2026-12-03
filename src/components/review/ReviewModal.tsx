import { useEffect, useRef, useState } from 'react';
import { useGame } from '../../store/useGame';
import { prefsStore, usePrefs } from '../../store/prefs';
import {
  buildReview,
  gradeProduce,
  gradeTyped,
  reviewReward,
  type ReviewExercise,
  type ReviewResult,
} from '../../engine/review';
import { Modal } from '../ui/Modal';
import { ProgressBar } from '../ui/ProgressBar';
import { SpanishToggle } from '../ui/SpanishToggle';
import { BoltIcon, CoinIcon } from '../ui/icons';

interface Answered {
  correct: boolean;
  feedback: string;
}

export function ReviewModal({ onClose }: { onClose: (summary: { coins: number; xp: number } | null) => void }) {
  const { state, completeReview } = useGame();
  const prefs = usePrefs();
  // Frozen when the review opens.
  const [plan] = useState(() => buildReview(state.codex, state.player.day, state.player.day * 13 + state.stats.reviewsCompleted));
  const [repeatToday] = useState(() => state.review.lastDay === state.player.day);
  const [phase, setPhase] = useState<'intro' | 'quiz' | 'done'>('intro');
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<Answered | null>(null);
  const [results, setResults] = useState<ReviewResult[]>([]);
  const [reward, setReward] = useState<{ coins: number; xp: number; correct: number; perfect: boolean } | null>(null);

  const exercise = plan.exercises[index];
  const total = plan.exercises.length;

  const record = (correct: boolean, feedback: string) => {
    setAnswered({ correct, feedback });
    setResults((r) => [...r, { entryId: exercise.entryId, entryType: exercise.entryType, correct }]);
  };

  const next = () => {
    if (index + 1 < total) {
      setIndex(index + 1);
      setAnswered(null);
      return;
    }
    const final = reviewReward(results, repeatToday || plan.extraPractice);
    completeReview({ results, coins: final.coins, xp: final.xp, extraPractice: plan.extraPractice });
    setReward(final);
    setPhase('done');
  };

  const close = () => onClose(phase === 'done' && reward ? { coins: reward.coins, xp: reward.xp } : null);

  return (
    <Modal
      title="Daily Review"
      icon="🧠"
      onClose={close}
      footer={
        phase === 'quiz' ? (
          <div className="flex items-center gap-3">
            <ProgressBar value={(index + (answered ? 1 : 0)) / total} color="var(--color-qol)" label="Review progress" />
            <span className="shrink-0 text-xs font-black tabular-nums text-muted">
              {index + 1}/{total}
            </span>
          </div>
        ) : undefined
      }
    >
      <div className="p-4 sm:p-6">
        {phase === 'intro' && (
          <div className="ui-fade text-center">
            <p className="text-5xl" aria-hidden="true">
              🧠
            </p>
            <h3 className="mt-2 text-xl font-black">
              {plan.extraPractice ? 'All caught up!' : `${plan.dueCount} item${plan.dueCount === 1 ? '' : 's'} due today`}
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              {plan.extraPractice
                ? 'Nothing is due — here is a light practice round. It won’t change your review schedule.'
                : 'Spaced practice: items you get right come back later; items you miss come back tomorrow.'}
            </p>
            <p className="mt-3 text-sm font-bold">
              {total} quick exercises · {repeatToday || plan.extraPractice ? 'practice rewards' : 'full rewards today'}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <SpanishToggle on={prefs.spanishHelp} onChange={(on) => prefsStore.update({ spanishHelp: on })} />
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => setPhase('quiz')}
              className="mt-5 rounded-xl bg-coral-strong px-6 py-2.5 font-black text-white shadow-sm transition hover:-translate-y-0.5"
            >
              Start review →
            </button>
          </div>
        )}

        {phase === 'quiz' && exercise && (
          <div key={exercise.id} className="ui-fade">
            <ExerciseView exercise={exercise} spanish={prefs.spanishHelp} answered={answered} onAnswer={record} />
            {answered && (
              <div
                role="status"
                className={`ui-rise mt-4 rounded-2xl px-4 py-3 ${answered.correct ? 'bg-qol-soft text-qol-ink' : 'bg-coral-soft text-coral-ink'}`}
              >
                <p className="font-black">{answered.correct ? '✓ Correct!' : '✗ Not quite'}</p>
                <p className="text-sm font-semibold">{answered.feedback}</p>
                <p className="mt-1 text-sm italic text-ink/70">Example: {exercise.explanation}</p>
              </div>
            )}
            {answered && (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  autoFocus
                  onClick={next}
                  className="rounded-xl bg-ink px-5 py-2.5 font-black text-white transition hover:-translate-y-0.5"
                >
                  {index + 1 < total ? 'Next →' : 'See results →'}
                </button>
              </div>
            )}
          </div>
        )}

        {phase === 'done' && reward && (
          <div className="ui-fade text-center">
            <p className="text-5xl" aria-hidden="true">
              {reward.perfect ? '🏆' : '🎉'}
            </p>
            <h3 className="mt-2 text-xl font-black">
              {reward.correct}/{total} correct{reward.perfect ? ' — perfect!' : ''}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {plan.extraPractice
                ? 'Extra practice done. Your schedule is unchanged.'
                : 'Your review schedule is updated — missed items come back tomorrow.'}
            </p>
            <div className="mx-auto mt-4 grid max-w-xs grid-cols-2 gap-2">
              <div className="rounded-2xl bg-coin-soft px-3 py-2 font-black text-coin-ink">
                <span className="inline-flex items-center gap-1">
                  <CoinIcon /> +{reward.coins}
                </span>
              </div>
              <div className="rounded-2xl bg-xp-soft px-3 py-2 font-black text-xp-ink">
                <span className="inline-flex items-center gap-1">
                  <BoltIcon className="size-4" /> +{reward.xp} XP
                </span>
              </div>
            </div>
            <button
              type="button"
              autoFocus
              onClick={close}
              className="mt-5 rounded-xl bg-coral-strong px-6 py-2.5 font-black text-white shadow-sm transition hover:-translate-y-0.5"
            >
              Back home →
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ExerciseView({
  exercise,
  spanish,
  answered,
  onAnswer,
}: {
  exercise: ReviewExercise;
  spanish: boolean;
  answered: Answered | null;
  onAnswer: (correct: boolean, feedback: string) => void;
}) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [choice, setChoice] = useState<number | null>(null);

  // Number keys answer multiple-choice questions.
  useEffect(() => {
    if (exercise.kind !== 'choice' || answered) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= exercise.options.length) pick(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function pick(i: number) {
    if (answered || exercise.kind !== 'choice') return;
    setChoice(i);
    const correct = i === exercise.answer;
    onAnswer(correct, correct ? `“${exercise.options[exercise.answer]}” is right.` : `The answer is “${exercise.options[exercise.answer]}”.`);
  }

  function check() {
    if (answered || !text.trim()) return;
    if (exercise.kind === 'type') {
      const ok = gradeTyped(exercise, text);
      onAnswer(ok, ok ? `Yes — “${exercise.answer}”.` : `The answer is “${exercise.answer}”.`);
    } else if (exercise.kind === 'produce') {
      const { ok, reason } = gradeProduce(exercise, text);
      onAnswer(ok, reason);
    }
  }

  const label = exercise.entryType === 'word' ? 'Vocabulary' : 'Question pattern';

  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-wider text-muted">{label}</p>
      <h3 className="mt-1 text-lg font-black leading-snug">{exercise.prompt}</h3>
      {spanish && exercise.promptEs && <p className="mt-0.5 text-sm italic text-coral-ink">{exercise.promptEs}</p>}

      {exercise.kind === 'choice' && (
        <ul className="mt-4 grid gap-2">
          {exercise.options.map((option, i) => {
            const isAnswer = answered && i === exercise.answer;
            const isWrongPick = answered && choice === i && i !== exercise.answer;
            return (
              <li key={option}>
                <button
                  type="button"
                  disabled={Boolean(answered)}
                  onClick={() => pick(i)}
                  className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left font-bold transition ${
                    isAnswer
                      ? 'border-qol bg-qol-soft text-qol-ink'
                      : isWrongPick
                        ? 'border-coral bg-coral-soft text-coral-ink'
                        : 'border-line bg-white hover:border-ink/30 disabled:opacity-60'
                  }`}
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sand text-xs font-black text-muted">{i + 1}</span>
                  {option}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {exercise.kind !== 'choice' && (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          {exercise.kind === 'type' && exercise.sentence && (
            <p className="mb-3 rounded-2xl bg-white px-4 py-3 text-lg font-semibold ring-1 ring-line">{exercise.sentence}</p>
          )}
          {exercise.kind === 'produce' && (
            <p className="mb-2 text-sm text-muted">
              Pattern: <b className="text-xp-ink">{exercise.pattern}</b>
            </p>
          )}
          <div className="flex gap-2">
            {exercise.kind === 'produce' ? (
              <textarea
                ref={inputRef}
                autoFocus
                rows={2}
                value={text}
                disabled={Boolean(answered)}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    check();
                  }
                }}
                aria-label="Your question"
                placeholder="Write your question in English…"
                className="min-w-0 flex-1 resize-none rounded-xl border border-line bg-white px-3 py-2.5 outline-none focus:border-xp focus:ring-2 focus:ring-xp/20"
              />
            ) : (
              <input
                ref={inputRef}
                autoFocus
                value={text}
                disabled={Boolean(answered)}
                onChange={(e) => setText(e.target.value)}
                aria-label="Your answer"
                autoComplete="off"
                placeholder="Type your answer…"
                className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2.5 font-semibold outline-none focus:border-xp focus:ring-2 focus:ring-xp/20"
              />
            )}
            <button
              type="submit"
              disabled={Boolean(answered) || !text.trim()}
              className="rounded-xl bg-ink px-4 font-black text-white transition disabled:bg-ink/15 disabled:text-ink/40"
            >
              Check
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
