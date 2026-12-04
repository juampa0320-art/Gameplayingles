// Free conversation with an AI partner: personas, prompt, schema and parsing.
// Pure functions — the network call lives in claude.ts.
import type { CefrTier } from '../types/game';

export interface Persona {
  id: string;
  name: string;
  /** How the player addresses them. */
  short: string;
  avatar: string;
  role: string;
  /** How they talk and what they care about. */
  personality: string;
  register: 'casual' | 'neutral' | 'professional';
  topics: string[];
}

export const PERSONAS: readonly Persona[] = [
  {
    id: 'maya',
    name: 'Maya',
    short: 'Maya',
    avatar: '👩🏻‍🍳',
    role: 'Café owner in Brooklyn',
    personality: 'warm, chatty and funny; loves food, her regulars and neighbourhood gossip; asks about your day',
    register: 'casual',
    topics: ['Food & cooking', 'Weekend plans', 'Your neighbourhood', 'Movies & series'],
  },
  {
    id: 'leo',
    name: 'Leo',
    short: 'Leo',
    avatar: '🧔🏽',
    role: 'Travel photographer from Sydney',
    personality: 'relaxed and curious; full of travel stories; loves hearing about Latin America',
    register: 'casual',
    topics: ['Travel stories', 'Your country', 'Dream destinations', 'Culture shock'],
  },
  {
    id: 'priya',
    name: 'Priya',
    short: 'Priya',
    avatar: '👩🏾‍💼',
    role: 'Product manager in London',
    personality: 'sharp, friendly and direct; into careers, productivity and personal finance',
    register: 'neutral',
    topics: ['Work & careers', 'Money & investing', 'Productivity', 'Learning languages'],
  },
  {
    id: 'sam',
    name: 'Dr. Sam Okafor',
    short: 'Sam',
    avatar: '👨🏿‍⚕️',
    role: 'Sports nutritionist in Toronto',
    personality: 'thoughtful and encouraging; evidence-based; enjoys comparing notes with other health professionals',
    register: 'professional',
    topics: ['Nutrition & health', 'Public health', 'Patients & habits', 'Sport & training'],
  },
];

export const personaById = (id: string) => PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];

const LEVEL_GUIDE: Record<CefrTier, string> = {
  B1: 'Use clear, everyday English: short sentences, common words, one idea at a time. Introduce a new expression only occasionally.',
  'B1+/B2': 'Use natural everyday English with some phrasal verbs and common idioms. Keep sentences clear.',
  'B2+': 'Speak naturally, with idioms, phrasal verbs and some nuance, as you would with a fluent non-native friend.',
  C1: 'Speak as you would with a fluent colleague: idiomatic, nuanced, with humour and the occasional cultural reference.',
  C2: 'Speak exactly as with a native-speaker friend: fully natural, idiomatic and nuanced.',
};

export function chatSystemPrompt(persona: Persona, playerName: string, tier: CefrTier, topic: string): string {
  return `You are ${persona.name}, a ${persona.role.charAt(0).toLowerCase()}${persona.role.slice(1)}. Personality: ${persona.personality}. You are chatting by text or voice with ${playerName}, a Spanish speaker who is practising English (current CEFR level: ${tier}) inside the game "Fluent Life". Today's topic: ${topic} — but follow the conversation wherever it naturally goes.

Talk like a real person, not a teacher:
- Be warm, curious and specific. Share your own opinions, small stories and reactions.
- Keep each reply short (1–3 sentences, under 45 words) and usually end with ONE natural follow-up question.
- ${LEVEL_GUIDE[tier]}
- Register: ${persona.register}.
- Never lecture or correct inside "reply" — corrections go only in "correction".
- If ${playerName} writes in Spanish, answer in simple English and gently encourage them to try in English.
- If they sincerely ask whether you are an AI, say honestly that you are an AI conversation partner in the game, then carry on in character.
- Keep it friendly and appropriate; steer away from anything harmful.

Return JSON with:
- reply: what you say next, in character. Plain spoken English, no emoji, no stage directions.
- correction: null if their last message was fine or there was none. Otherwise an object for their most useful fix: original (their words), better (a natural version), note (one short, kind explanation, max 20 words).
- new_words: 0–2 useful words or expressions YOU used in this reply that are worth learning at their level, each with term, meaning (simple English), meaning_es (Spanish) and example (a short sentence). Use an empty list if nothing stands out.`;
}

/** The first user turn asks the partner to open the conversation. */
export const openingInstruction = (playerName: string, topic: string) =>
  `[${playerName} has just joined the chat. Greet them naturally, introduce yourself in one line, and start a conversation about: ${topic}. There is no previous message to correct.]`;

export const CHAT_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    correction: {
      anyOf: [
        { type: 'null' },
        {
          type: 'object',
          properties: { original: { type: 'string' }, better: { type: 'string' }, note: { type: 'string' } },
          required: ['original', 'better', 'note'],
          additionalProperties: false,
        },
      ],
    },
    new_words: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          meaning: { type: 'string' },
          meaning_es: { type: 'string' },
          example: { type: 'string' },
        },
        required: ['term', 'meaning', 'meaning_es', 'example'],
        additionalProperties: false,
      },
    },
  },
  required: ['reply', 'correction', 'new_words'],
  additionalProperties: false,
} as const;

export interface ChatWord {
  term: string;
  meaning: string;
  meaningEs: string;
  example: string;
}

export interface ChatReply {
  reply: string;
  correction: { original: string; better: string; note: string } | null;
  words: ChatWord[];
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function parseChatReply(text: string): ChatReply | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const reply = str(r.reply, 600);
  if (!reply) return null;
  const c = r.correction && typeof r.correction === 'object' ? (r.correction as Record<string, unknown>) : null;
  const correction =
    c && str(c.better, 400) && str(c.original, 400)
      ? { original: str(c.original, 400), better: str(c.better, 400), note: str(c.note, 200) }
      : null;
  const words = (Array.isArray(r.new_words) ? r.new_words : [])
    .filter((w): w is Record<string, unknown> => Boolean(w) && typeof w === 'object')
    .map((w) => ({ term: str(w.term, 60), meaning: str(w.meaning, 160), meaningEs: str(w.meaning_es, 160), example: str(w.example, 200) }))
    .filter((w) => w.term && w.meaning)
    .slice(0, 2);
  return { reply, correction, words };
}

export interface ChatTurn {
  from: 'partner' | 'player';
  text: string;
}

/** API messages: opening instruction first, then the conversation (last 30 turns). */
export function chatMessages(history: readonly ChatTurn[], playerName: string, topic: string) {
  const recent = history.slice(-30);
  const messages: { role: 'user' | 'assistant'; content: string }[] = [
    { role: 'user', content: openingInstruction(playerName, topic) },
  ];
  for (const turn of recent) {
    const role = turn.from === 'player' ? 'user' : 'assistant';
    const last = messages[messages.length - 1];
    // Keep roles alternating even if two turns from the same side are adjacent.
    if (last.role === role) last.content += `\n${turn.text}`;
    else messages.push({ role, content: turn.text });
  }
  return messages;
}

/** Chat XP: messages with real content count, capped per day. */
export const CHAT_DAILY_CAP = 15;
export const CHAT_XP_PER_MESSAGE = 6;
export const CHAT_COINS_PER_MESSAGE = 2;
export const countsForReward = (text: string) => text.trim().split(/\s+/).filter(Boolean).length >= 4;
