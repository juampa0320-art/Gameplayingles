import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { AiErrorKind } from '../../engine/evaluate';
import type { DifficultyPreference } from '../../types/game';
import { AI_MODELS } from '../../ai/models';
import { MODE_INFO } from '../../engine/adaptive';
import { clearApiKey, getApiKey, prefsStore, saveApiKey, usePrefs } from '../../store/prefs';
import { useGame } from '../../store/useGame';
import { sanitize } from '../../store/storage';
import { Modal } from '../ui/Modal';
import { useTts, useVoices } from '../../hooks/useSpeech';
import { sttSupported } from '../../speech/stt';
import { usePwa } from '../../pwa/pwa';
import { InstallHelp } from '../pwa/InstallHelp';
import { BackupCode } from './BackupCode';
import { useSaveStatus } from '../../store/persistence';

const ERROR_TEXT: Record<AiErrorKind, string> = {
  auth: 'That key was rejected. Check that you copied the whole key.',
  permission: "This key can't use the selected model. Try another model or check your Console access.",
  rate: 'Rate limited or out of credit. Check your plan and limits in the Claude Console.',
  network: "Couldn't reach api.anthropic.com. Check your connection (some networks block it).",
  timeout: 'The request timed out. Try again in a moment.',
  refusal: 'The model declined the test request. Try again.',
  invalid: 'Unexpected answer from the API. Try again.',
  other: 'Something went wrong. Try again in a moment.',
};

type TestState = { status: 'idle' | 'testing' | 'ok' } | { status: 'error'; kind: AiErrorKind };

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const prefs = usePrefs();
  const { state, importSave, resetProgress } = useGame();
  const [draft, setDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [test, setTest] = useState<TestState>({ status: 'idle' });
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runTest = async () => {
    const key = getApiKey();
    if (!key) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setTest({ status: 'testing' });
    try {
      const { testConnection } = await import('../../ai/claude');
      const kind = await testConnection(key, prefs.ai.model, controller.signal);
      if (!controller.signal.aborted) setTest(kind ? { status: 'error', kind } : { status: 'ok' });
    } catch {
      if (!controller.signal.aborted) setTest({ status: 'error', kind: 'network' });
    }
  };

  const save = () => {
    if (!draft.trim()) return;
    saveApiKey(draft, prefs.ai.remember);
    prefsStore.update({ ai: { enabled: true } });
    setDraft('');
    setTest({ status: 'idle' });
  };

  const exportSave = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluent-life-${(state.player.name || 'save').toLowerCase()}-day-${state.player.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text()) as unknown;
      const next = sanitize(raw);
      if (!next.player.name) throw new Error('no player');
      importSave(next);
      setImportMsg({ ok: true, text: `Loaded ${next.player.name}'s progress (Day ${next.player.day}).` });
    } catch {
      setImportMsg({ ok: false, text: "That file isn't a Fluent Life save." });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Modal title="Settings" icon="⚙️" onClose={onClose}>
      <div className="space-y-4 p-4 sm:p-5">
        <Section
          title="AI conversation partner"
          badge="Optional"
          description="Add a Claude API key for live, unscripted character replies, free conversations with AI partners, and personalised B1 → C2 feedback on every sentence. Without a key, the built-in coach works fully offline."
        >
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-sand/60 px-3.5 py-3">
            <span>
              <span className="block font-black">Use AI characters &amp; feedback</span>
              <span className="text-xs font-semibold text-muted">
                {prefs.hasKey ? 'Your key is saved on this device.' : 'Save an API key below to turn this on.'}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.ai.enabled && prefs.hasKey}
              disabled={!prefs.hasKey}
              onChange={(e) => prefsStore.update({ ai: { enabled: e.target.checked } })}
              className="size-5 accent-[var(--color-xp)] disabled:opacity-40"
            />
          </label>

          <fieldset className="mt-3">
            <legend className="text-xs font-black uppercase tracking-wider text-muted">Model</legend>
            <div className="mt-1.5 grid gap-1.5">
              {AI_MODELS.map((m) => (
                <label
                  key={m.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 ${
                    prefs.ai.model === m.id ? 'border-xp bg-xp-soft/60' : 'border-line bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="ai-model"
                    className="mt-1 accent-[var(--color-xp)]"
                    checked={prefs.ai.model === m.id}
                    onChange={() => {
                      prefsStore.update({ ai: { model: m.id } });
                      setTest({ status: 'idle' });
                    }}
                  />
                  <span>
                    <span className="block text-sm font-black">{m.label}</span>
                    <span className="text-xs text-muted">{m.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-3">
            <label htmlFor="api-key" className="text-xs font-black uppercase tracking-wider text-muted">
              Claude API key
            </label>
            {prefs.hasKey ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="flex-1 rounded-xl bg-white px-3 py-2 font-mono text-sm ring-1 ring-line">
                  sk-ant-•••••••• {prefs.ai.remember ? '(saved on this device)' : '(this session only)'}
                </span>
                <button type="button" onClick={runTest} disabled={test.status === 'testing'} className={btnSecondary}>
                  {test.status === 'testing' ? 'Testing…' : 'Test connection'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearApiKey();
                    setTest({ status: 'idle' });
                  }}
                  className={`${btnSecondary} text-red-700`}
                >
                  Remove key
                </button>
              </div>
            ) : (
              <form
                className="mt-1.5 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <input
                  id="api-key"
                  type={showKey ? 'text' : 'password'}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="sk-ant-…"
                  autoComplete="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2 font-mono text-base outline-none sm:text-sm focus:border-xp focus:ring-2 focus:ring-xp/20"
                />
                <button type="button" onClick={() => setShowKey((v) => !v)} className={btnSecondary} aria-pressed={showKey}>
                  {showKey ? 'Hide' : 'Show'}
                </button>
                <button type="submit" disabled={!draft.trim()} className={btnPrimary}>
                  Save
                </button>
              </form>
            )}
            {!prefs.hasKey && draft && !draft.trim().startsWith('sk-ant-') && (
              <p className="mt-1 text-xs font-semibold text-coin-ink">Claude API keys usually start with “sk-ant-”.</p>
            )}
            <label className="mt-2 flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={prefs.ai.remember}
                onChange={(e) => {
                  const remember = e.target.checked;
                  const key = getApiKey();
                  if (key) saveApiKey(key, remember);
                  else prefsStore.update({ ai: { remember } });
                }}
                className="accent-[var(--color-xp)]"
              />
              Remember the key on this device
            </label>
            <TestStatus test={test} />
          </div>

          <div className="mt-3 rounded-xl bg-coin-soft/70 px-3 py-2.5 text-xs leading-relaxed text-coin-ink">
            <p>
              <b>Privacy:</b> your key is stored only in this browser and is sent only to api.anthropic.com. Use a key with a
              spending limit. Each reply uses a short request (a fraction of a cent on Haiku; more on Opus). Create keys in the
              Claude Console at platform.claude.com.
            </p>
            {prefs.spanishHelp && (
              <p className="mt-1 italic">
                Tu clave solo se guarda en este navegador y solo se envía a api.anthropic.com. Usa una clave con límite de gasto.
              </p>
            )}
            <p className="mt-1">
              If the AI can’t answer (no connection, invalid key, rate limit), the built-in coach takes over automatically.
            </p>
          </div>
        </Section>

        <Section title="Gameplay" description="The adaptive coach reads your recent accuracy, Codex reuse and hint use to tune each encounter.">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Difficulty</p>
          <div role="radiogroup" aria-label="Difficulty" className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {(['auto', 'support', 'standard', 'challenge'] as DifficultyPreference[]).map((d) => {
              const selected = prefs.difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => prefsStore.update({ difficulty: d })}
                  className={`rounded-xl px-2 py-2 text-sm font-black transition ${
                    selected ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'
                  }`}
                >
                  {d === 'auto' ? '✨ Auto' : `${MODE_INFO[d].icon} ${MODE_INFO[d].label}`}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {prefs.difficulty === 'auto'
              ? 'Recommended: the game picks Support, Standard or Challenge for each encounter.'
              : MODE_INFO[prefs.difficulty].summary}
          </p>
          <label className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-sand/60 px-3.5 py-3">
            <span>
              <span className="block font-black">Spanish help (Español)</span>
              <span className="text-xs font-semibold text-muted">Show Spanish next to tasks, hints and meanings.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.spanishHelp}
              onChange={(e) => prefsStore.update({ spanishHelp: e.target.checked })}
              className="size-5 accent-[var(--color-coral)]"
            />
          </label>
        </Section>

        <VoiceSection />

        <PhoneSection spanish={prefs.spanishHelp} />

        <Section
          title="Your progress"
          description="Progress saves automatically on this device, in two places. Keep a backup code to be extra safe or to move to another device."
        >
          <SaveStatusLine />
          <div className="mt-3">
            <BackupCode />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={exportSave} className={btnSecondary}>
              ⬇ Export progress
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondary}>
              ⬆ Import progress
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => importFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => {
                if (!confirmReset) return setConfirmReset(true);
                resetProgress();
                onClose();
              }}
              onBlur={() => setConfirmReset(false)}
              className={`${btnSecondary} ${confirmReset ? '!bg-red-600 !text-white' : 'text-red-700'}`}
            >
              {confirmReset ? 'Tap again to reset everything' : '↺ Reset progress'}
            </button>
          </div>
          {importMsg && (
            <p role="status" className={`mt-2 text-sm font-bold ${importMsg.ok ? 'text-qol-ink' : 'text-red-700'}`}>
              {importMsg.text}
            </p>
          )}
        </Section>
      </div>
    </Modal>
  );
}

const btnSecondary =
  'rounded-xl bg-white px-3 py-2 text-sm font-black text-ink ring-1 ring-line transition hover:bg-sand disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-xp';
const btnPrimary =
  'rounded-xl bg-ink px-4 py-2 text-sm font-black text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40 disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-xp';

function Section({ title, badge, description, children }: { title: string; badge?: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-4">
      <h3 className="flex items-center gap-2 font-black">
        {title}
        {badge && <span className="rounded-full bg-xp-soft px-2 py-0.5 text-[11px] font-black text-xp-ink">{badge}</span>}
      </h3>
      <p className="mt-0.5 text-sm text-muted">{description}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function SaveStatusLine() {
  const s = useSaveStatus();
  const mark = (h: string) => (h === 'ok' ? '✓' : h === 'failed' ? '✗' : h === 'unsupported' ? '—' : '…');
  const time = s.lastSavedAt ? new Date(s.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
  return (
    <div className="rounded-xl bg-sand/60 px-3 py-2 text-xs font-semibold text-muted">
      <p className={`text-sm font-black ${s.local === 'failed' && s.backup !== 'ok' ? 'text-red-700' : 'text-qol-ink'}`}>
        {s.local === 'failed' && s.backup !== 'ok'
          ? '✗ Saving is blocked on this device'
          : time
            ? `✓ Saved at ${time}`
            : '✓ Saving automatically'}
      </p>
      <p className="mt-0.5">
        Main copy {mark(s.local)} · Backup copy {mark(s.backup)} · Protected from cleanup{' '}
        {s.persisted === null ? '…' : s.persisted ? '✓' : 'not yet'} · Opened {s.launches}×
        {s.firstSeen ? ` since ${new Date(s.firstSeen).toLocaleDateString()}` : ''}
      </p>
    </div>
  );
}

function PhoneSection({ spanish }: { spanish: boolean }) {
  const pwa = usePwa();
  return (
    <Section
      title="Play on your phone · offline"
      description="Install Fluent Life on your home screen: it opens full screen like an app and keeps working with no internet."
    >
      <InstallHelp spanish={spanish} />
      <p className={`mt-3 text-sm font-bold ${pwa.offlineReady ? 'text-qol-ink' : 'text-muted'}`}>
        {pwa.offlineReady
          ? '✓ Saved on this device — ready to play offline.'
          : import.meta.env.PROD
            ? 'Preparing offline mode… keep the game open for a moment.'
            : 'Offline mode is active in the published version of the game.'}
      </p>
      <ul className="mt-2 space-y-1 text-xs font-semibold text-muted">
        <li>✓ Offline: quests with the built-in coach, Daily Review, Codex, shop, and listening with your phone’s voices.</li>
        <li>🌐 Needs internet: free conversation and AI characters. On Android, the microphone too.</li>
        <li>💾 Your progress lives on this device. Copy a backup code (below) to keep it safe or move it.</li>
      </ul>
    </Section>
  );
}

const RATES = [
  { value: 0.75, label: '🐢 Slow' },
  { value: 0.9, label: 'Relaxed' },
  { value: 1, label: 'Natural' },
];

function VoiceSection() {
  const { voice } = usePrefs();
  const voices = useVoices();
  const tts = useTts();
  const mic = sttSupported();
  return (
    <Section
      title="Voice & listening"
      description="Hear every line with your device's built-in voices and answer out loud. Free, no key needed."
    >
      <p className="rounded-xl bg-sand/60 px-3 py-2 text-xs font-semibold text-muted">
        🔊 Speech output: {tts.supported ? <b className="text-qol-ink">available</b> : <b className="text-red-700">not available here</b>} ·
        🎙️ Speech input: {mic ? <b className="text-qol-ink">available</b> : <b className="text-coin-ink">not in this browser (use Chrome, Edge or Safari)</b>}
      </p>
      <Toggle
        title="Read character lines aloud"
        detail="Characters speak as soon as they reply. You can also tap 🔊 on any line."
        checked={voice.autoPlay}
        disabled={!tts.supported}
        onChange={(autoPlay) => prefsStore.update({ voice: { autoPlay } })}
      />
      <Toggle
        title="Listen first"
        detail="Hide each new line until you choose to read it — real listening practice."
        checked={voice.listenFirst}
        disabled={!tts.supported}
        onChange={(listenFirst) => prefsStore.update({ voice: { listenFirst } })}
      />
      <p className="mt-3 text-xs font-black uppercase tracking-wider text-muted">Speaking speed</p>
      <div role="radiogroup" aria-label="Speaking speed" className="mt-1.5 grid grid-cols-3 gap-1.5">
        {RATES.map((r) => {
          const selected = Math.abs(voice.rate - r.value) < 0.01;
          return (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => prefsStore.update({ voice: { rate: r.value } })}
              className={`rounded-xl px-2 py-2 text-sm font-black transition ${
                selected ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>
      {voices.length > 0 && (
        <div className="mt-3">
          <label htmlFor="voice-pick" className="text-xs font-black uppercase tracking-wider text-muted">
            Voice
          </label>
          <div className="mt-1.5 flex gap-2">
            <select
              id="voice-pick"
              value={voices.some((v) => v.voiceURI === voice.voiceURI) ? (voice.voiceURI ?? '') : ''}
              onChange={(e) => prefsStore.update({ voice: { voiceURI: e.target.value || null } })}
              className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2 text-base font-semibold sm:text-sm"
            >
              <option value="">Best available ({voices[0].name})</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} · {v.lang}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => tts.say('settings-test', "Hi! This is how I'll sound when we talk. Ready to practise?")}
            >
              ▶ Test
            </button>
          </div>
        </div>
      )}
      {mic && (
        <div className="mt-3">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Microphone listens for</p>
          <div role="radiogroup" aria-label="Microphone accent" className="mt-1.5 grid grid-cols-2 gap-1.5">
            {(['en-US', 'en-GB'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                role="radio"
                aria-checked={voice.micLang === lang}
                onClick={() => prefsStore.update({ voice: { micLang: lang } })}
                className={`rounded-xl px-2 py-2 text-sm font-black transition ${
                  voice.micLang === lang ? 'bg-ink text-white' : 'bg-white text-muted ring-1 ring-line hover:text-ink'
                }`}
              >
                {lang === 'en-US' ? '🇺🇸 US English' : '🇬🇧 UK English'}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">
            The mic works on secure pages (https or localhost). In Chrome and Edge, speech is transcribed by the browser’s online service.
          </p>
        </div>
      )}
    </Section>
  );
}

function Toggle({
  title,
  detail,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  detail: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-sand/60 px-3.5 py-3">
      <span>
        <span className="block font-black">{title}</span>
        <span className="text-xs font-semibold text-muted">{detail}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 shrink-0 accent-[var(--color-xp)] disabled:opacity-40"
      />
    </label>
  );
}

function TestStatus({ test }: { test: TestState }) {
  if (test.status === 'ok') {
    return (
      <p role="status" className="mt-2 text-sm font-bold text-qol-ink">
        ✓ Connected — AI characters are ready.
      </p>
    );
  }
  if (test.status !== 'error') return null;
  return (
    <p role="status" className="mt-2 text-sm font-bold text-red-700">
      ✗ {ERROR_TEXT[test.kind]}
    </p>
  );
}
