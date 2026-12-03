// Rule-based "polish": rewrites the player's own sentence into a more
// accurate and natural version, explaining every change. Many rules target
// typical Spanish → English transfer errors.
import type { Register } from '../types/scenario';
import { analyzeQuestions } from './questions';
import { splitSentences } from './text';

export type ChangeKind = 'grammar' | 'style' | 'register';

export interface PolishChange {
  from: string;
  to: string;
  why: string;
  kind: ChangeKind;
}

export interface PolishResult {
  text: string;
  changes: PolishChange[];
}

interface Ctx {
  isQuestion: boolean;
}

interface Rule {
  re: RegExp;
  /** `$1`-style template, or a function of the match groups. */
  to: string | ((m: string[], ctx: Ctx) => string);
  why: string;
  kind: ChangeKind;
  registers?: Register[];
  questionOnly?: boolean;
}

const UNCOUNTABLE: Record<string, string> = {
  informations: 'information', advices: 'advice', furnitures: 'furniture', luggages: 'luggage',
  baggages: 'baggage', equipments: 'equipment', evidences: 'evidence', feedbacks: 'feedback',
  knowledges: 'knowledge', homeworks: 'homework', researches: 'research',
};

const BASE: Record<string, string> = {
  went: 'go', saw: 'see', came: 'come', bought: 'buy', made: 'make', took: 'take', got: 'get',
  had: 'have', did: 'do', said: 'say', told: 'tell', gave: 'give', found: 'find', knew: 'know',
  thought: 'think', brought: 'bring', paid: 'pay', left: 'leave', ate: 'eat', drank: 'drink',
  wrote: 'write', spoke: 'speak', ran: 'run', sent: 'send', received: 'receive', arrived: 'arrive',
  worked: 'work', booked: 'book',
};

const THIRD_TO_BASE: Record<string, string> = {
  has: 'have', wants: 'want', needs: 'need', goes: 'go', likes: 'like', thinks: 'think', knows: 'know',
  lives: 'live', works: 'work', comes: 'come', gets: 'get', takes: 'take', opens: 'open', closes: 'close',
  sells: 'sell', means: 'mean', costs: 'cost', starts: 'start', finishes: 'finish', arrives: 'arrive',
  leaves: 'leave',
};

const COMPARATIVE: Record<string, string> = {
  cheap: 'cheaper', big: 'bigger', small: 'smaller', fast: 'faster', easy: 'easier', nice: 'nicer',
  cold: 'colder', hot: 'hotter', long: 'longer', short: 'shorter', quick: 'quicker', close: 'closer',
  near: 'nearer', good: 'better', bad: 'worse', late: 'later', early: 'earlier', busy: 'busier',
  happy: 'happier', safe: 'safer', young: 'younger', old: 'older', tall: 'taller', large: 'larger',
  clean: 'cleaner', warm: 'warmer',
};

const STRONG: Record<string, string> = {
  good: 'excellent', big: 'huge', small: 'tiny', tired: 'exhausted', important: 'crucial', bad: 'awful',
  happy: 'delighted', cold: 'freezing', hot: 'boiling', interesting: 'fascinating', hungry: 'starving',
  angry: 'furious', dirty: 'filthy', scared: 'terrified', surprised: 'amazed', difficult: 'really tough',
};

const JOBS =
  'nutritionist|doctor|teacher|engineer|nurse|lawyer|student|designer|developer|manager|architect|accountant|researcher|consultant|journalist|chef|dentist|psychologist|pharmacist|economist|scientist|entrepreneur|investor|writer|photographer|programmer|dietitian|analyst|biologist|physiotherapist';

const RULES: Rule[] = [
  // ── Grammar ──────────────────────────────────────────────
  {
    re: /\bsince (\d+|two|three|four|five|six|seven|eight|nine|ten|a few|several|many) (minutes?|hours?|days?|weeks?|months?|years?)\b/gi,
    to: 'for $1 $2',
    why: "Use 'for' with a period of time (for three days) and 'since' with a starting point (since Monday).",
    kind: 'grammar',
  },
  {
    re: /\b(is|are) (broken|not working|out of order|closed|empty|off) (for|since)\b/gi,
    to: (m) => {
      const aux = m[1].toLowerCase() === 'is' ? 'has' : 'have';
      return m[2].startsWith('not ') ? `${aux} not been ${m[2].slice(4)} ${m[3]}` : `${aux} been ${m[2]} ${m[3]}`;
    },
    why: "For something that started in the past and is still true, use the present perfect: 'has been broken for…'.",
    kind: 'grammar',
  },
  {
    re: /\bI have (\d{1,3}) years( old)?(?=\s*[.!?,]?\s*$)/gi,
    to: "I'm $1",
    why: "In English you ARE an age: 'I'm 30' — not 'I have 30 years'.",
    kind: 'grammar',
  },
  { re: /\b(he|she|it) don't\b/gi, to: "$1 doesn't", why: "With he/she/it, use 'doesn't'.", kind: 'grammar' },
  { re: /\bpeople is\b/gi, to: 'people are', why: "'People' is plural: 'people are'.", kind: 'grammar' },
  {
    re: /\b(informations|advices|furnitures|luggages|baggages|equipments|evidences|feedbacks|knowledges|homeworks|researches)\b/gi,
    to: (m) => UNCOUNTABLE[m[1].toLowerCase()],
    why: 'This noun is uncountable in English — it has no plural -s.',
    kind: 'grammar',
  },
  { re: /\bexplain me\b/gi, to: 'explain to me', why: "'Explain' needs 'to': 'explain to me'.", kind: 'grammar' },
  {
    re: /\b(say|said|says) me\b/gi,
    to: (m) => `${{ say: 'tell', said: 'told', says: 'tells' }[m[1].toLowerCase()]} me`,
    why: "You TELL someone something, but you SAY something.",
    kind: 'grammar',
  },
  { re: /\b(depends?|depending|depended) of\b/gi, to: '$1 on', why: "It's 'depend ON' in English, not 'of'.", kind: 'grammar' },
  { re: /\b(?:I am|I'm) agree\b/gi, to: 'I agree', why: "'Agree' is a verb: 'I agree', not 'I am agree'.", kind: 'grammar' },
  { re: /\bare you agree\b/gi, to: 'do you agree', why: "'Agree' is a verb: 'Do you agree?'", kind: 'grammar' },
  {
    re: /\bmake (a|one|some|a few) (questions?)\b/gi,
    to: 'ask $1 $2',
    why: "You ASK a question in English (not 'make').",
    kind: 'grammar',
  },
  {
    re: /\bI have (a|one|some|a few) (doubts?)\b/gi,
    to: (m) => `I have ${m[1]} ${m[2].toLowerCase().endsWith('s') ? 'questions' : 'question'}`,
    why: "'Tengo una duda' = 'I have a question'. 'Doubt' means you think something might not be true.",
    kind: 'grammar',
  },
  {
    re: new RegExp(`\\bdid(n't| not) (${Object.keys(BASE).join('|')})\\b`, 'gi'),
    to: (m) => `did${m[1]} ${BASE[m[2].toLowerCase()]}`,
    why: "After 'did / didn't', use the base verb: 'didn't go', not 'didn't went'.",
    kind: 'grammar',
  },
  {
    re: /\b(do you know|could you tell me|can you tell me|would you tell me|any idea|do you have any idea|I wonder|I was wondering) (where|what|when|how|why|who|which aisle) (is|are) ((?:the|my|your|this|that|these|those|a|an|our) [a-z' ]+?|it|this|that|they)(?=\s*[?.!,]|\s*$)/gi,
    to: '$1 $2 $4 $3',
    why: "In indirect questions the verb goes at the END: 'Do you know where the oat milk IS?'",
    kind: 'grammar',
  },
  { re: /\b(?:a|one) bread\b/gi, to: 'a loaf of bread', why: "'Bread' is uncountable: 'a loaf of bread' (or 'some bread').", kind: 'grammar' },
  { re: /\b(two|three|four|\d+) breads\b/gi, to: '$1 loaves of bread', why: "'Bread' is uncountable: 'two loaves of bread'.", kind: 'grammar' },
  {
    re: /^I (need|have) to (\w+)(?!.*,)/i,
    to: 'Do I $1 to $2',
    questionOnly: true,
    why: "Questions need an auxiliary: 'DO I need to…?'",
    kind: 'grammar',
  },
  { re: /\bdo you can\b/gi, to: 'can you', why: "'Can' doesn't need 'do': 'Can you…?'", kind: 'grammar' },
  {
    re: /\bthere is (many|several|\d{1,3}) /gi,
    to: 'there are $1 ',
    why: "Use 'there are' with plurals: 'there are many…'.",
    kind: 'grammar',
  },
  {
    re: /\b(I would|I'd) like that you\b/gi,
    to: '$1 like you to',
    why: "In English: 'I'd like you to + verb' (not 'that you…').",
    kind: 'grammar',
  },
  { re: /\bfor to\b/gi, to: 'to', why: "'Para + infinitivo' = 'to + verb' (not 'for to').", kind: 'grammar' },
  {
    re: /^is (possible|necessary|important|better|easier|easy|difficult|normal|true|okay|ok|free|open|closed|expensive|cheap|far|near|enough)\b/i,
    to: (m, ctx) => (ctx.isQuestion ? `Is it ${m[1]}` : `It is ${m[1]}`),
    why: "English always needs a subject: 'Is IT possible…?' / 'IT is important…'.",
    kind: 'grammar',
  },
  { re: /^is (?:a )?problem\b/i, to: 'Is that a problem', why: "Don't drop the subject: 'Is THAT a problem?'", kind: 'grammar' },
  { re: /\bhow (?:is|it's|is it) called\b/gi, to: 'what is it called', why: "'¿Cómo se llama?' = 'What is it called?'", kind: 'grammar' },
  {
    re: new RegExp(`\\bmore (${Object.keys(COMPARATIVE).join('|')})\\b`, 'gi'),
    to: (m) => COMPARATIVE[m[1].toLowerCase()],
    why: "Short adjectives take -er: 'cheaper', 'bigger' (not 'more cheap').",
    kind: 'grammar',
  },
  {
    re: /\bmore (better|worse|easier|cheaper|bigger|faster)\b/gi,
    to: '$1',
    why: "Don't double the comparative: 'better', not 'more better'.",
    kind: 'grammar',
  },
  {
    re: /\bassist(s|ed|ing)? (?:to|at) (?:(a|an|the|my|our|this) )?(meeting|conference|class|event|wedding|course|workshop|talk|summit)\b/gi,
    to: (m) => `attend${m[1] ?? ''} ${m[2] ? `${m[2]} ` : ''}${m[3]}`,
    why: "False friend: 'asistir a' = 'attend' ('assist' means 'help').",
    kind: 'grammar',
  },
  { re: /\bI(?: am|'m) boring\b/gi, to: "I'm bored", why: "'Bored' = how you feel; 'boring' = what makes people bored.", kind: 'grammar' },
  {
    re: new RegExp(`\\bI(?: am|'m) (${JOBS})\\b`, 'gi'),
    to: (m) => `I'm ${/^[aeiou]/i.test(m[1]) ? 'an' : 'a'} ${m[1]}`,
    why: "Jobs need 'a/an' in English: 'I'm a nutritionist' (= Soy nutricionista).",
    kind: 'grammar',
  },
  {
    re: /^(when|where|what|how|why) (you|they|we|i) (have|want|need|go|like|think|know|live|work|come|get|take|open|close|sell|recommend|mean|usually|prefer|find|pay|arrive|leave|start|finish|buy)\b(?!.*,)/i,
    to: (m) => `${m[1]} do ${m[2] === 'i' ? 'I' : m[2]} ${m[3]}`,
    questionOnly: true,
    why: "Questions need an auxiliary: 'When DO you have…?' / 'How DO I get…?'",
    kind: 'grammar',
  },
  {
    re: new RegExp(`^(when|where|what|how|why) (he|she|it) (${Object.keys(THIRD_TO_BASE).join('|')})\\b(?!.*,)`, 'i'),
    to: (m) => `${m[1]} does ${m[2]} ${THIRD_TO_BASE[m[3].toLowerCase()]}`,
    questionOnly: true,
    why: "Questions need an auxiliary: 'When DOES it open?'",
    kind: 'grammar',
  },
  {
    re: /^(when|where|what|how|why) (you|they|we|i|he|she|it) (will|can|could|would|should) /i,
    to: (m) => `${m[1]} ${m[3]} ${m[2] === 'i' ? 'I' : m[2]} `,
    questionOnly: true,
    why: "In questions, the modal goes before the subject: 'When WILL you…?'",
    kind: 'grammar',
  },
  {
    re: /\bhow much (?:it costs?|cost it)\b/gi,
    to: 'how much does it cost',
    why: "Questions need 'does': 'How much does it cost?'",
    kind: 'grammar',
  },
  {
    re: /\b(go|get|going|getting|went|got|come|coming|came) to (downtown|home|abroad)\b/gi,
    to: '$1 $2',
    why: "No 'to' before downtown, home or abroad: 'get downtown', 'go home'.",
    kind: 'grammar',
  },
  {
    re: /\b(work|works|working|worked) in (a|an|the|this|my|our) (project|programme|program|initiative|study|pilot)\b/gi,
    to: '$1 on $2 $3',
    why: "You work ON a project (not 'in').",
    kind: 'grammar',
  },
  {
    re: /(?<!\b(?:the|any|some|no|each|every|my|your|his|her|our|their|one|an|a|this|that) )\bother (technician|company|person|option|way|day|time|plumber|room|hotel|flight|solution|date)\b/gi,
    to: 'another $1',
    why: "With a singular noun, use 'another': otro técnico = another technician.",
    kind: 'grammar',
  },
  {
    re: /\bI come (?:here )?(for|to)\b/gi,
    to: "I'm here $1",
    why: "To explain the purpose of a trip, say 'I'm here to/for…' (not 'I come for…').",
    kind: 'grammar',
  },
  {
    re: /\bin (my|the|your) (phone|mobile|cell|laptop|computer|tablet|screen)\b/gi,
    to: 'on $1 $2',
    why: "Things are ON your phone or laptop (not 'in').",
    kind: 'grammar',
  },

  // ── Style & register ─────────────────────────────────────
  { re: /\bI want\b/gi, to: "I'd like", why: "'I'd like' sounds more polite than 'I want' when you ask for something.", kind: 'style' },
  { re: /\bwanna\b/gi, to: 'want to', why: "'Wanna' is very informal — write 'want to'.", kind: 'register', registers: ['neutral', 'formal'] },
  { re: /\bgonna\b/gi, to: 'going to', why: "'Gonna' is very informal — write 'going to'.", kind: 'register', registers: ['neutral', 'formal'] },
  { re: /\bgotta\b/gi, to: 'have to', why: "'Gotta' is very informal — write 'have to'.", kind: 'register', registers: ['neutral', 'formal'] },
  { re: /\bkinda\b/gi, to: 'kind of', why: "'Kinda' is very informal — write 'kind of'.", kind: 'register', registers: ['neutral', 'formal'] },
  { re: /\byeah\b/gi, to: 'yes', why: "'Yes' fits a formal situation better than 'yeah'.", kind: 'register', registers: ['formal'] },
  { re: /\bthanks\b/gi, to: 'thank you', why: "'Thank you' is more formal than 'thanks'.", kind: 'register', registers: ['formal'] },
  { re: /^can you\b/i, to: 'Could you', why: "'Could you…?' is softer than 'Can you…?'", kind: 'style', registers: ['neutral', 'formal'] },
  { re: /^give me\b/i, to: 'Could I have', why: "'Give me…' sounds like an order; 'Could I have…?' is polite.", kind: 'style' },
  { re: /^tell me\b/i, to: 'Could you tell me', why: "Soften commands into questions: 'Could you tell me…?'", kind: 'style' },
  {
    re: new RegExp(`\\bvery (${Object.keys(STRONG).join('|')})\\b`, 'gi'),
    to: (m) => STRONG[m[1].toLowerCase()],
    why: "Swap 'very + adjective' for one stronger, more precise word.",
    kind: 'style',
  },
  {
    re: /\bthe problem is\b/gi,
    to: 'the issue is',
    why: "'Issue' sounds calmer and more neutral than 'problem'.",
    kind: 'style',
    registers: ['neutral', 'formal'],
  },
  { re: /\bI need you to\b/gi, to: "I'd appreciate it if you could", why: 'Turn a demand into a polite request.', kind: 'style' },
  {
    re: /^you (?:must|have to|need to) /i,
    to: 'Would you be able to ',
    why: "'You must…' sounds like an order — invite instead: 'Would you be able to…?'",
    kind: 'style',
  },
  { re: /\bI (?:don't|do not) agree\b/gi, to: "I'm not sure I agree", why: "'I'm not sure I agree' disagrees tactfully.", kind: 'style' },
  {
    re: /\bno way\b/gi,
    to: "I'm afraid that won't work",
    why: "'No way' sounds blunt in a negotiation.",
    kind: 'style',
    registers: ['neutral', 'formal'],
  },
  {
    re: /\bwhat(?: is|'s) your job\b/gi,
    to: 'what do you do',
    why: "Natives usually ask 'What do you do?' rather than 'What is your job?'",
    kind: 'style',
  },
];

function fill(template: string, m: string[]): string {
  return template.replace(/\$(\d)/g, (_, i: string) => m[Number(i)] ?? '');
}

function matchCase(original: string, replacement: string): string {
  if (/^[A-Z]/.test(original) && /^[a-z]/.test(replacement)) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  // Keep lowercase mid-sentence ("Excuse me, could you…"), except for "I".
  if (/^[a-z]/.test(original) && /^[A-Z]/.test(replacement) && !/^I\b|^I'/.test(replacement)) {
    return replacement[0].toLowerCase() + replacement.slice(1);
  }
  return replacement;
}

/** Friendly openers that rules anchored to the sentence start should skip. */
const LEAD_IN = /^((?:excuse me|sorry|hi|hello|hey|and|also|ok|okay|well|yes|thanks|thank you|great|perfect|deal|of course|sure)[,!.]?\s+)+/i;

const STARTS_LIKE_QUESTION = /^(could|would|can|will|do|does|did|is|are|may|shall|should)\s+(you|i|it|we|that|this|there)\b/i;

function polishSentence(sentence: string, register: Register, changes: PolishChange[]): string {
  const isQuestion = analyzeQuestions(sentence).isQuestion;
  const ctx: Ctx = { isQuestion };
  const lead = sentence.match(LEAD_IN)?.[0] ?? '';
  let s = sentence.slice(lead.length);

  for (const rule of RULES) {
    if (rule.registers && !rule.registers.includes(register)) continue;
    if (rule.questionOnly && !isQuestion) continue;
    s = s.replace(rule.re, (...args: unknown[]) => {
      // replace() passes: match, ...groups, offset, input
      const m = args.slice(0, -2).map((a) => (typeof a === 'string' ? a : '')) as string[];
      const raw = typeof rule.to === 'string' ? fill(rule.to, m) : rule.to(m, ctx);
      const rep = matchCase(m[0], raw);
      if (rep !== m[0]) changes.push({ from: m[0], to: rep, why: rule.why, kind: rule.kind });
      return rep;
    });
  }

  // Mechanics (applied silently): capitals, "I", end punctuation.
  s = (lead + s).replace(/\bi\b/g, 'I').replace(/^\s*([a-z])/, (c) => c.toUpperCase());
  if (STARTS_LIKE_QUESTION.test(s) && s.endsWith('.')) s = `${s.slice(0, -1)}?`;
  if (!/[.!?]$/.test(s)) s += analyzeQuestions(s).isQuestion ? '?' : '.';
  return s;
}

/** Returns a corrected version of the text and the reasons for each change. */
export function polish(text: string, register: Register = 'neutral'): PolishResult {
  const changes: PolishChange[] = [];
  const sentences = splitSentences(text.trim()).map((s) => polishSentence(s, register, changes));
  const seen = new Set<string>();
  return {
    text: sentences.join(' '),
    changes: changes.filter((c) => {
      const key = `${c.from.toLowerCase()}→${c.to.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  };
}
