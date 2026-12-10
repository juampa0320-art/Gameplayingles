import { useCallback, useEffect, useRef, useState } from 'react';
import type { AiErrorKind } from '../../engine/evaluate';
import {
  CHAT_COINS_PER_MESSAGE,
  CHAT_DAILY_CAP,
  CHAT_XP_PER_MESSAGE,
  chatMessages,
  chatSystemPrompt,
  countsForReward,
  parseChatReply,
  PERSONAS,
  type ChatReply,
  type ChatTurn,
  type ChatWord,
  type Persona,
} from '../../ai/chat';
import { useGame } from '../../store/useGame';
import { chatRewardedToday, codexHasTerm } from '../../store/gameReducer';
import { getApiKey, prefsStore, usePrefs } from '../../store/prefs';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useSpeechInput, useTts } from '../../hooks/useSpeech';
import { STT_ERROR_TEXT, sttSupported } from '../../speech/stt';
import { normalize } from '../../engine/text';
import { SpanishToggle } from '../ui/SpanishToggle';
import { BoltIcon, CoinIcon } from '../ui/icons';
import { SpeakButton } from '../speech/SpeakButton';
import { TypingBubble } from '../encounter/ChatBubble';
import { usePwa } from '../../pwa/pwa';

interface Entry {
  id: number;
  from: 'partner' | 'player';
  text: string;
  /** Partner: words worth learning from this line. */
  words?: ChatWord[];
  /** Player: a more natural version, filled in when the partner replies. */
  correction?: ChatReply['correction'];
  rewarded?: boolean;
}

const ERROR_TEXT: Record<AiErrorKind, string> = {
  auth: 'Your API key was rejected. Check it in Settings.',
  permission: "Your key can't use the selected model. Pick another model in Settings.",
  rate: 'Rate limited or out of credit. Wait a moment or check your Claude Console plan.',
  network: "Couldn't reach api.anthropic.com. Check your connection.",
  timeout: 'The reply took too long. Try again.',
  refusal: 'Your partner couldn’t answer that one. Try saying it another way.',
  invalid: 'The reply came back garbled. Try again.',
  other: 'Something went wrong. Try again.',
};

const SURPRISE_TOPICS = [
  'The best meal you have ever had',
  'A habit you want to build this year',
  'Your dream weekend',
  'A place you would love to visit',
  'Something that made you laugh recently',
  'How your city has changed',
];

export interface ChatEarned {
  coins: number;
  xp: number;
}

export function FreeChat({ onClose, onOpenSettings }: { onClose: (earned: ChatEarned | null) => void; onOpenSettings: () => void }) {
  const { state, recordChatMessage, saveWord } = useGame();
  const prefs = usePrefs();
  const spanish = prefs.spanishHelp;
  const tts = useTts();
  const mic = useSpeechInput();
  const voiceAvailable = tts.supported && mic.supported;
  const { online } = usePwa();

  const [phase, setPhase] = useState<'setup' | 'chat' | 'summary'>('setup');
  const [persona, setPersona] = useState<Persona>(PERSONAS[0]);
  const [topic, setTopic] = useState(PERSONAS[0].topics[0]);
  const [customTopic, setCustomTopic] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState<'idle' | 'waiting' | 'error'>('idle');
  const [error, setError] = useState<AiErrorKind | null>(null);
  const [draft, setDraft] = useState('');
  const [rewardedCount, setRewardedCount] = useState(0);
  const [system, setSystem] = useState('');
  const nextId = useRef(0);
  const lifetime = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const voiceRef = useRef(voiceMode);
  // Latest versions for callbacks that fire later (speech end, mic results).
  const sendRef = useRef<(text: string) => void>(() => {});
  const listenRef = useRef<() => void>(() => {});
  const { say } = tts;

  useEffect(() => {
    voiceRef.current = voiceMode;
  }, [voiceMode]);

  // Cancels any in-flight request when the chat closes.
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [entries.length, status]);

  const chosenTopic = customTopic.trim() || topic;
  const todayRewarded = chatRewardedToday(state);
  const playerCount = entries.filter((e) => e.from === 'player').length;

  /** Asks the partner for their next line, given the conversation so far. */
  const ask = useCallback(
    async (history: Entry[], systemPrompt: string, topicText: string) => {
      const signal = lifetime.current?.signal;
      if (!signal) return;
      setStatus('waiting');
      setError(null);
      let ai: typeof import('../../ai/claude') | null = null;
      try {
        ai = await import('../../ai/claude');
        const turns: ChatTurn[] = history.map((e) => ({ from: e.from, text: e.text }));
        const raw = await ai.requestChat({
          apiKey: getApiKey(),
          model: prefs.ai.model,
          system: systemPrompt,
          messages: chatMessages(turns, state.player.name, topicText),
          signal,
        });
        const reply = parseChatReply(raw);
        if (!reply) throw new ai.UnusableReplyError('invalid');
        if (signal.aborted) return;
        const id = nextId.current++;
        setEntries((list) => {
          // The correction belongs to the player's latest message.
          const lastPlayer = [...list].reverse().find((e) => e.from === 'player');
          const updated = list.map((e) =>
            e === lastPlayer && reply.correction && normalize(reply.correction.better) !== normalize(e.text)
              ? { ...e, correction: reply.correction }
              : e,
          );
          return [...updated, { id, from: 'partner', text: reply.reply, words: reply.words }];
        });
        setStatus('idle');
        if (voiceRef.current) {
          say(`chat-${id}`, reply.reply, {
            // Hands-free: once they finish talking, it's your turn to speak.
            onEnd: (completed) => {
              if (completed && voiceRef.current && !signal.aborted) listenRef.current();
            },
          });
        }
      } catch (err) {
        if (signal.aborted || (ai && ai.isAbort(err))) return;
        setError(ai ? ai.classifyError(err) : 'network');
        setStatus('error');
      }
    },
    [prefs.ai.model, state.player.name, say],
  );

  const send = (raw: string) => {
    const text = raw.trim().slice(0, 600);
    if (!text || status === 'waiting') return;
    const rewarded = countsForReward(text) && todayRewarded < CHAT_DAILY_CAP;
    recordChatMessage(text);
    if (rewarded) setRewardedCount((n) => n + 1);
    const entry: Entry = { id: nextId.current++, from: 'player', text, rewarded };
    const history = [...entries, entry];
    setEntries(history);
    setDraft('');
    void ask(history, system, chosenTopic);
  };

  useEffect(() => {
    sendRef.current = send;
    listenRef.current = () => mic.start((text) => (voiceRef.current ? sendRef.current(text) : setDraft((d) => (d ? `${d} ${text}` : text))));
  });

  const startChat = () => {
    if (!prefs.hasKey || !navigator.onLine) return;
    const prompt = chatSystemPrompt(persona, state.player.name || 'the player', state.player.tier, chosenTopic);
    setSystem(prompt);
    setEntries([]);
    setRewardedCount(0);
    setPhase('chat');
    void ask([], prompt, chosenTopic);
  };

  const leaveChat = () => {
    tts.stop();
    mic.stop();
    setPhase('summary');
  };

  const earned = rewardedCount ? { coins: rewardedCount * CHAT_COINS_PER_MESSAGE, xp: rewardedCount * CHAT_XP_PER_MESSAGE } : null;
  const requestClose = () => {
    if (phase === 'chat' && playerCount > 0) return leaveChat();
    onClose(earned);
  };
  useModalBehavior(requestClose);

  const toggleVoice = () => {
    const on = !voiceMode;
    setVoiceMode(on);
    if (!on) {
      tts.stop();
      mic.stop();
    }
  };

  const retry = () => {
    // Re-ask with the same history (the last player message is still there).
    void ask(entries, system, chosenTopic);
  };

  return (
    <div className="ui-overlay fixed inset-0 z-50 flex items-stretch justify-center bg-ink/50 backdrop-blur-sm lg:items-center lg:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-title"
        className="ui-panel flex h-dvh w-full flex-col bg-cream lg:h-[min(860px,94dvh)] lg:max-w-3xl lg:overflow-hidden lg:rounded-3xl lg:shadow-2xl"
      >
        <header className="flex items-center gap-2 border-b border-line bg-white px-3 py-2.5 sm:gap-3 sm:px-4">
          <button
            type="button"
            onClick={requestClose}
            className="rounded-xl px-2.5 py-1.5 text-sm font-black text-muted hover:bg-sand hover:text-ink focus-visible:outline-2 focus-visible:outline-xp"
          >
            ← <span className="sr-only sm:not-sr-only">{phase === 'chat' ? 'End chat' : 'Home'}</span>
          </button>
          {phase === 'chat' ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-xl" aria-hidden="true">
                {persona.avatar}
              </span>
              <div className="min-w-0">
                <h2 id="chat-title" className="truncate font-black leading-tight">
                  {persona.name}
                </h2>
                <p className="truncate text-xs font-semibold text-muted">
                  {status === 'waiting' ? 'typing…' : mic.listening ? 'listening to you…' : `${persona.role} · ${chosenTopic}`}
                </p>
              </div>
            </div>
          ) : (
            <h2 id="chat-title" className="flex-1 font-black">
              💬 Free conversation
            </h2>
          )}
          {phase === 'chat' && voiceAvailable && (
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={voiceMode}
              className={`rounded-full px-2.5 py-1 text-xs font-black transition ${voiceMode ? 'bg-xp text-white' : 'bg-sand text-muted hover:text-ink'}`}
            >
              📞 <span className="hidden sm:inline">Voice call</span>
            </button>
          )}
          <SpanishToggle on={spanish} onChange={(on) => prefsStore.update({ spanishHelp: on })} />
        </header>

        {phase === 'setup' && (
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <p className="text-sm text-muted">
              Chat about anything with a friendly English speaker — by text or out loud. They adapt to your level ({state.player.tier}), keep the
              conversation going like a real person, and quietly suggest a more natural way to say things.
            </p>

            {!online && (
              <div role="status" className="mt-4 rounded-2xl border border-line bg-sand/70 p-4">
                <p className="font-black">📴 You&apos;re offline</p>
                <p className="mt-1 text-sm text-ink/80">
                  Free conversation needs internet. Meanwhile, the quests, the Lab and the Daily Review all work offline.
                </p>
                {spanish && <p className="mt-1 text-sm italic text-ink/70">Sin conexión: el chat con IA necesita internet; el resto del juego funciona offline.</p>}
              </div>
            )}

            {online && !prefs.hasKey && (
              <div className="mt-4 rounded-2xl border border-xp/30 bg-xp-soft/70 p-4">
                <p className="font-black text-xp-ink">✦ Free conversation runs on Claude AI</p>
                <p className="mt-1 text-sm text-ink/80">
                  Add your Claude API key in Settings to start chatting. It stays in this browser and is sent only to api.anthropic.com.
                </p>
                {spanish && (
                  <p className="mt-1 text-sm italic text-ink/70">Agrega tu clave de API de Claude en Configuración para conversar con la IA.</p>
                )}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="mt-3 rounded-xl bg-ink px-4 py-2 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5"
                >
                  ⚙️ Open Settings
                </button>
              </div>
            )}

            <h3 className="mt-5 text-xs font-black uppercase tracking-wider text-muted">Who do you want to talk to?</h3>
            <div role="radiogroup" aria-label="Conversation partner" className="mt-2 grid gap-2 sm:grid-cols-2">
              {PERSONAS.map((p) => {
                const selected = p.id === persona.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setPersona(p);
                      setTopic(p.topics[0]);
                    }}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                      selected ? 'border-xp bg-xp-soft/60 ring-2 ring-xp/20' : 'border-line bg-white hover:border-ink/30'
                    }`}
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sand text-2xl" aria-hidden="true">
                      {p.avatar}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-black">{p.name}</span>
                      <span className="block text-xs font-semibold text-muted">{p.role}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <h3 className="mt-5 text-xs font-black uppercase tracking-wider text-muted">What about?</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {persona.topics.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={!customTopic.trim() && topic === t}
                  onClick={() => {
                    setTopic(t);
                    setCustomTopic('');
                  }}
                  className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${
                    !customTopic.trim() && topic === t ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-line hover:bg-sand'
                  }`}
                >
                  {t}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setTopic(SURPRISE_TOPICS[Math.floor(Math.random() * SURPRISE_TOPICS.length)]);
                  setCustomTopic('');
                }}
                className="rounded-full bg-coin-soft px-3 py-1.5 text-sm font-bold text-coin-ink hover:brightness-95"
              >
                🎲 Surprise me
              </button>
            </div>
            {!persona.topics.includes(topic) && !customTopic.trim() && (
              <p className="mt-2 text-sm font-bold text-coin-ink">Topic: {topic}</p>
            )}
            <label className="mt-3 block">
              <span className="text-xs font-semibold text-muted">…or your own topic (work, your patients, your Airbnb guests, the markets…)</span>
              <input
                value={customTopic}
                maxLength={80}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="e.g. How to explain a meal plan to a patient"
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-base outline-none sm:text-sm focus:border-xp focus:ring-2 focus:ring-xp/20"
              />
            </label>

            <h3 className="mt-5 text-xs font-black uppercase tracking-wider text-muted">How?</h3>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={!voiceMode}
                onClick={() => setVoiceMode(false)}
                className={`rounded-2xl border px-3 py-2.5 text-left transition ${!voiceMode ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}
              >
                <span className="block font-black">⌨️ Text chat</span>
                <span className={`text-xs ${!voiceMode ? 'text-white/80' : 'text-muted'}`}>Type (or dictate) at your own pace.</span>
              </button>
              <button
                type="button"
                aria-pressed={voiceMode}
                disabled={!voiceAvailable}
                onClick={() => setVoiceMode(true)}
                className={`rounded-2xl border px-3 py-2.5 text-left transition disabled:opacity-50 ${voiceMode ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}
              >
                <span className="block font-black">📞 Voice call</span>
                <span className={`text-xs ${voiceMode ? 'text-white/80' : 'text-muted'}`}>
                  {voiceAvailable ? 'They talk, you answer out loud — hands-free.' : 'Needs Chrome, Edge or Safari with a mic.'}
                </span>
              </button>
            </div>

            <p className="mt-4 text-xs font-semibold text-muted">
              Each message of 4+ words earns +{CHAT_XP_PER_MESSAGE} XP and +{CHAT_COINS_PER_MESSAGE} coins (up to {CHAT_DAILY_CAP} a day · today{' '}
              {Math.min(todayRewarded, CHAT_DAILY_CAP)}/{CHAT_DAILY_CAP}). Useful words can be saved to your Codex for review.
            </p>

            <button
              type="button"
              disabled={!prefs.hasKey || !online}
              onClick={startChat}
              className="mt-4 w-full rounded-2xl bg-coral-strong px-5 py-3 font-black text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40 disabled:hover:translate-y-0 sm:w-auto"
            >
              Start chatting with {persona.short} →
            </button>
          </div>
        )}

        {phase === 'chat' && (
          <>
            <div ref={scrollRef} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5">
              <p className="mx-auto max-w-md rounded-full bg-ink/5 px-3.5 py-1.5 text-center text-xs font-bold text-muted">
                {persona.avatar} You&apos;re chatting with {persona.name} (AI) · {chosenTopic}
              </p>
              {entries.map((e) =>
                e.from === 'partner' ? (
                  <PartnerBubble
                    key={e.id}
                    entry={e}
                    persona={persona}
                    spanish={spanish}
                    isSaved={(term) => codexHasTerm(state.codex, term)}
                    onSave={saveWord}
                  />
                ) : (
                  <PlayerBubble key={e.id} entry={e} />
                ),
              )}
              {status === 'waiting' && <TypingBubble avatar={persona.avatar} />}
              {status === 'error' && error && (
                <div role="alert" className="ui-rise mx-auto max-w-md rounded-2xl bg-coral-soft px-4 py-3 text-sm text-coral-ink">
                  <p className="font-black">{ERROR_TEXT[error]}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={retry} className="rounded-lg bg-white px-3 py-1.5 font-black text-ink ring-1 ring-line">
                      ↻ Try again
                    </button>
                    {(error === 'auth' || error === 'permission') && (
                      <button type="button" onClick={onOpenSettings} className="rounded-lg bg-ink px-3 py-1.5 font-black text-white">
                        ⚙️ Settings
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-line bg-white p-3 sm:p-4">
              {voiceMode && (
                <div className="mb-2 flex items-center gap-3 rounded-2xl bg-xp-soft/60 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => (mic.listening ? mic.stop() : listenRef.current())}
                    disabled={status === 'waiting'}
                    aria-pressed={mic.listening}
                    aria-label={mic.listening ? 'Stop listening' : 'Talk'}
                    className={`relative grid size-14 shrink-0 place-items-center rounded-full text-2xl shadow-sm transition disabled:opacity-40 ${
                      mic.listening ? 'bg-coral-strong text-white' : 'bg-white ring-1 ring-line'
                    }`}
                  >
                    {mic.listening && <span className="absolute inset-0 animate-ping rounded-full bg-coral/40" aria-hidden="true" />}
                    <span className="relative" aria-hidden="true">
                      {mic.listening ? '■' : '🎙️'}
                    </span>
                  </button>
                  <p className="min-w-0 flex-1 text-sm font-semibold text-ink/80" aria-live="polite">
                    {mic.listening
                      ? mic.interim || 'Listening… speak naturally.'
                      : status === 'waiting'
                        ? `${persona.name} is thinking…`
                        : tts.speakingId?.startsWith('chat-')
                          ? `${persona.name} is talking…`
                          : 'Tap the mic and answer out loud.'}
                  </p>
                </div>
              )}
              {mic.error && (
                <p role="alert" className="mb-2 text-xs font-semibold text-coral-ink">
                  {STT_ERROR_TEXT[mic.error]}
                </p>
              )}
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(draft);
                }}
              >
                <label htmlFor="chat-input" className="sr-only">
                  Your message in English
                </label>
                <textarea
                  id="chat-input"
                  ref={inputRef}
                  autoFocus={!voiceMode}
                  rows={2}
                  maxLength={600}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  placeholder={voiceMode ? 'Or type here…' : `Message ${persona.short}…`}
                  className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-line bg-cream px-3 py-2.5 leading-snug outline-none transition focus:border-xp focus:bg-white focus:ring-2 focus:ring-xp/20"
                />
                {!voiceMode && sttSupported() && (
                  <button
                    type="button"
                    onClick={() => (mic.listening ? mic.stop() : listenRef.current())}
                    aria-pressed={mic.listening}
                    aria-label={mic.listening ? 'Stop recording' : 'Dictate your message'}
                    className={`relative grid size-12 shrink-0 place-items-center rounded-full font-black transition ${
                      mic.listening ? 'bg-coral-strong text-white' : 'bg-coral-soft text-coral-ink hover:brightness-95'
                    }`}
                  >
                    {mic.listening && <span className="absolute inset-0 animate-ping rounded-full bg-coral/40" aria-hidden="true" />}
                    <span className="relative" aria-hidden="true">
                      {mic.listening ? '■' : '🎙️'}
                    </span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!draft.trim() || status === 'waiting'}
                  className="h-12 rounded-xl bg-ink px-4 font-black text-white shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/40 disabled:shadow-none disabled:hover:translate-y-0"
                >
                  Send
                </button>
              </form>
              <p className="mt-1.5 text-[11px] font-semibold text-muted">
                Today: {Math.min(todayRewarded, CHAT_DAILY_CAP)}/{CHAT_DAILY_CAP} rewarded messages
                {!voiceMode && mic.listening && mic.interim ? ` · 🎙️ ${mic.interim}` : ''}
              </p>
            </div>
          </>
        )}

        {phase === 'summary' && (
          <ChatSummary
            entries={entries}
            persona={persona}
            earned={earned}
            onContinue={() => setPhase('chat')}
            onNew={() => setPhase('setup')}
            onClose={() => onClose(earned)}
          />
        )}
      </div>
    </div>
  );
}

function PartnerBubble({
  entry,
  persona,
  spanish,
  isSaved,
  onSave,
}: {
  entry: Entry;
  persona: Persona;
  spanish: boolean;
  isSaved: (term: string) => boolean;
  onSave: (word: ChatWord) => void;
}) {
  return (
    <div className="ui-rise flex max-w-[88%] items-end gap-2">
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-lg shadow-sm ring-1 ring-line" aria-hidden="true">
        {persona.avatar}
      </div>
      <div className="min-w-0">
        <div className="flex items-end gap-1.5">
          <p className="rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 leading-snug shadow-sm">{entry.text}</p>
          <SpeakButton id={`chat-${entry.id}`} text={entry.text} className="mb-1 shrink-0" />
        </div>
        {entry.words && entry.words.length > 0 && (
          <ul className="mt-1.5 space-y-1">
            {entry.words.map((w) => {
              const saved = isSaved(w.term);
              return (
                <li key={w.term} className="flex flex-wrap items-center gap-1.5 rounded-xl bg-xp-soft/60 px-2.5 py-1.5 text-xs">
                  <span className="font-black text-xp-ink">✦ {w.term}</span>
                  <span className="text-ink/80">
                    {w.meaning}
                    {spanish && w.meaningEs ? <i className="text-coral-ink"> · {w.meaningEs}</i> : null}
                  </span>
                  <button
                    type="button"
                    disabled={saved}
                    onClick={() => onSave(w)}
                    className={`ml-auto rounded-full px-2 py-0.5 font-black ${saved ? 'bg-qol-soft text-qol-ink' : 'bg-white text-ink ring-1 ring-line hover:bg-sand'}`}
                  >
                    {saved ? '✓ In Codex' : '+ Codex'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function PlayerBubble({ entry }: { entry: Entry }) {
  return (
    <div className="ui-rise ml-auto flex max-w-[85%] flex-col items-end">
      <p className="rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 leading-snug text-white shadow-sm">{entry.text}</p>
      {entry.rewarded && (
        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-black text-xp-ink">
          <BoltIcon className="size-3" />+{CHAT_XP_PER_MESSAGE} XP
        </span>
      )}
      {entry.correction && (
        <div className="ui-rise mt-1.5 max-w-full rounded-xl bg-white px-3 py-2 text-left text-xs leading-snug ring-1 ring-coral/30">
          <p>
            <span className="font-black text-coral-ink">✎ More natural:</span> “{entry.correction.better}”
          </p>
          {entry.correction.note && <p className="mt-0.5 text-muted">{entry.correction.note}</p>}
        </div>
      )}
    </div>
  );
}

function ChatSummary({
  entries,
  persona,
  earned,
  onContinue,
  onNew,
  onClose,
}: {
  entries: Entry[];
  persona: Persona;
  earned: ChatEarned | null;
  onContinue: () => void;
  onNew: () => void;
  onClose: () => void;
}) {
  const sent = entries.filter((e) => e.from === 'player');
  const corrections = sent.filter((e) => e.correction);
  const words = entries.flatMap((e) => e.words ?? []);
  return (
    <div className="ui-fade min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="text-center">
        <p className="text-5xl" aria-hidden="true">
          {persona.avatar}
        </p>
        <h3 className="mt-2 text-xl font-black">Nice chat with {persona.name}!</h3>
        <p className="text-sm text-muted">
          {sent.length} message{sent.length === 1 ? '' : 's'} sent · {corrections.length} suggestion{corrections.length === 1 ? '' : 's'} ·{' '}
          {words.length} new expression{words.length === 1 ? '' : 's'}
        </p>
        {earned && (
          <div className="mx-auto mt-3 grid max-w-xs grid-cols-2 gap-2">
            <div className="rounded-2xl bg-coin-soft px-3 py-2 font-black text-coin-ink">
              <span className="inline-flex items-center gap-1">
                <CoinIcon /> +{earned.coins}
              </span>
            </div>
            <div className="rounded-2xl bg-xp-soft px-3 py-2 font-black text-xp-ink">
              <span className="inline-flex items-center gap-1">
                <BoltIcon className="size-4" /> +{earned.xp} XP
              </span>
            </div>
          </div>
        )}
      </div>

      {corrections.length > 0 && (
        <section className="mt-5">
          <h4 className="text-xs font-black uppercase tracking-wider text-muted">Say it more naturally</h4>
          <ul className="mt-2 space-y-2">
            {corrections.map((e) => (
              <li key={e.id} className="rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-line">
                <p className="text-muted line-through decoration-coral/60">{e.text}</p>
                <p className="font-bold text-qol-ink">✓ {e.correction?.better}</p>
                {e.correction?.note && <p className="mt-0.5 text-xs text-muted">{e.correction.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={onContinue} className="rounded-xl bg-white px-4 py-2.5 font-black ring-1 ring-line hover:bg-sand">
          ← Keep chatting
        </button>
        <button type="button" onClick={onNew} className="rounded-xl bg-white px-4 py-2.5 font-black ring-1 ring-line hover:bg-sand">
          New conversation
        </button>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="rounded-xl bg-coral-strong px-5 py-2.5 font-black text-white shadow-sm transition hover:-translate-y-0.5"
        >
          Back home →
        </button>
      </div>
    </div>
  );
}
