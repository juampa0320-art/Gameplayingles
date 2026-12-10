import { useGame } from '../../store/useGame';
import { dueEntries } from '../../engine/review';
import { usePrefs } from '../../store/prefs';
import { chatRewardedToday } from '../../store/gameReducer';
import { CHAT_DAILY_CAP } from '../../ai/chat';
import { usePwa } from '../../pwa/pwa';
import { BoltIcon, CheckIcon, CoinIcon, LockIcon } from '../ui/icons';
import { ProgressBar } from '../ui/ProgressBar';

interface DailyPanelProps {
  onReview: () => void;
  onLab: () => void;
  onChat: () => void;
}

/** Practice entry points (Review, Lab, Free chat) + today's challenges, shown above the quests. */
export function DailyPanel({ onReview, onLab, onChat }: DailyPanelProps) {
  const { state } = useGame();
  const prefs = usePrefs();
  const { online } = usePwa();
  const { day } = state.player;
  const entries = [...Object.values(state.codex.vocabulary), ...Object.values(state.codex.questions)];
  const due = dueEntries(state.codex, day).length;
  const doneToday = state.review.lastDay === day;
  const nextDue = entries.length ? Math.min(...entries.map((e) => e.srs.due)) : null;
  const challenges = state.daily.challenges;
  const completed = challenges.filter((c) => c.done).length;

  const labDone = state.practice.listeningDay === day && state.practice.speakingDay === day;
  const chatToday = chatRewardedToday(state);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <PracticeCard
          icon="🧠"
          title="Daily Review"
          tone="from-xp-soft/70"
          text={
            entries.length === 0
              ? 'Finish a scenario to unlock spaced practice with your Codex.'
              : due > 0
                ? `${due} item${due === 1 ? '' : 's'} due · about ${Math.max(1, Math.round(Math.min(due, 8) * 0.3))} min`
                : doneToday
                  ? `All caught up${nextDue ? ` — next items due on Day ${nextDue}` : ''}.`
                  : 'Nothing due — a light practice round is available.'
          }
          locked={entries.length === 0}
          action={due > 0 ? 'Start review →' : 'Practice →'}
          primary={due > 0}
          onClick={onReview}
        />
        <PracticeCard
          icon="🎧"
          title="Listening & Speaking"
          tone="from-qol-soft/70"
          text={labDone ? 'Both drills done today — extra rounds still pay a little.' : 'Dictation and shadowing with real voices, scored word by word.'}
          action="Open the Lab →"
          primary={!labDone}
          onClick={onLab}
        />
        <PracticeCard
          icon="💬"
          title="Free conversation"
          tone="from-coral-soft/70"
          text={
            !online
              ? 'Needs internet — come back when you are online. Everything else works offline.'
              : prefs.hasKey
              ? `Chat or talk with an AI partner about anything · ${Math.min(chatToday, CHAT_DAILY_CAP)}/${CHAT_DAILY_CAP} rewarded today`
              : 'Talk freely with an AI partner, like a real person. Needs a Claude API key.'
          }
          action={prefs.hasKey ? 'Start a chat →' : 'Set up →'}
          primary={prefs.hasKey && chatToday < CHAT_DAILY_CAP}
          onClick={onChat}
        />
      </div>

      <div className="rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-black">🎯 Today&apos;s challenges</h3>
          <span className="text-xs font-black tabular-nums text-muted">
            {completed}/{challenges.length}
          </span>
        </div>
        <ul className="mt-2 space-y-2">
          {challenges.map((c) => (
            <li key={c.id} className="text-sm">
              <div className="flex items-center gap-2">
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-full ${c.done ? 'bg-qol text-white' : 'bg-sand text-transparent'}`}
                  aria-hidden="true"
                >
                  <CheckIcon className="size-3" />
                </span>
                <span className={`min-w-0 flex-1 ${c.done ? 'font-bold text-qol-ink' : 'font-semibold'}`}>{c.label}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-black tabular-nums">
                  <CoinIcon className="size-3.5" />
                  {c.coins}
                  <BoltIcon className="size-3.5 text-xp-ink" />
                  {c.xp}
                </span>
              </div>
              {!c.done && c.target > 1 && (
                <div className="ml-7 mt-1 flex items-center gap-2">
                  <ProgressBar value={c.progress / c.target} color="var(--color-coin)" label={c.label} className="h-1.5" />
                  <span className="text-[11px] font-bold tabular-nums text-muted">
                    {c.progress}/{c.target}
                  </span>
                </div>
              )}
              <span className="sr-only">{c.done ? 'completed' : 'in progress'}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

interface PracticeCardProps {
  icon: string;
  title: string;
  /** Gradient start class. */
  tone: string;
  text: string;
  action: string;
  primary: boolean;
  locked?: boolean;
  onClick: () => void;
}

function PracticeCard({ icon, title, tone, text, action, primary, locked = false, onClick }: PracticeCardProps) {
  return (
    <div className={`flex flex-col rounded-2xl border border-line bg-linear-to-br ${tone} to-white p-4`}>
      <div className="flex items-center gap-2">
        <span className="text-2xl" aria-hidden="true">
          {icon}
        </span>
        <h3 className="font-black leading-tight">{title}</h3>
      </div>
      <p className="mt-1 flex-1 text-sm text-muted">
        {locked && <LockIcon className="mr-1 inline size-3.5" />}
        {text}
      </p>
      {!locked && (
        <button
          type="button"
          onClick={onClick}
          className={`mt-3 self-start rounded-xl px-4 py-2 text-sm font-black shadow-sm transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp ${
            primary ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-line'
          }`}
        >
          {action}
        </button>
      )}
    </div>
  );
}
