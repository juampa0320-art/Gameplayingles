import type { QuestionType } from '../types/scenario';
import { normalize, splitSentences } from './text';

// All patterns run on normalized text (lowercase, contractions expanded).

const LEAD_IN =
  /^(excuse me|sorry to bother you|sorry|hi|hello|hey|so|and|but|oh|ok|okay|well|also|just|actually|honestly|by the way|out of curiosity|one more thing|great|perfect|thanks|thank you|yes|no|sure|alright|right|of course|absolutely|deal|lovely|ah|um|uh|please)\s+/;

const WH = /^(what|where|when|why|who|whom|whose|which|how)\b/;
const WH_FOLLOWED_BY_AUX =
  /^(what|where|when|why|who|which|how)( \w+)? (is|are|was|were|do|does|did|can|could|will|would|should|has|have|time|much|many|long|far|often|soon|kind|sort|type|about)\b/;
const AUX =
  /^(do|does|did|is|are|was|were|am|can|could|will|would|should|shall|have|has|had|may|might|must)\s+(i|you|we|they|he|she|it|there|this|that|these|those|the|my|your|our|their|a|an|any|anyone|anybody|someone|everything|all)\b/;

const INDIRECT = [
  /\b(could|can|would|will) you (please )?(tell|show|let) me (know )?(where|what|when|why|who|which|how|if|whether)\b/,
  /\b(do|would) you (happen to )?know (where|what|when|why|who|which|how|if|whether)\b/,
  /\bi (was|am) wondering (if|whether|where|what|when|why|how|who|which)\b/,
  /\bi would (like|love) to know (if|whether|where|what|when|why|how|who|which)\b/,
  /\bwould you mind (telling|explaining|letting|showing)\b/,
  /\bany idea (where|what|when|why|who|which|how|if|whether)\b/,
  /\bdo you have any idea (where|what|when|why|who|which|how|if|whether)\b/,
];

const POLITE_REQUEST = [
  /\b(could|would|can|will) you\b/,
  /\bwould you mind\b/,
  /\b(could|can|may|might) i\b/,
  /\bwould it be possible\b/,
  /\bis it possible\b/,
  /\bwould you be (open|willing|able)\b/,
  /\bdo you mind if\b/,
  /\bi was wondering if\b/,
  /\b(would you like|do you want) (me )?to\b/,
];

const CLARIFYING = [
  /\b(do|did) you mean\b/,
  /\bwhat (do|did) you mean\b/,
  /\bdid you say\b/,
  /\bwhat exactly\b/,
  /\b(could|can|would) you (please )?(clarify|repeat|explain|confirm|spell)\b/,
  /\bjust to (clarify|confirm|be clear|check|make sure)\b/,
  /\bjust so we are on the same page\b/,
  /\bis that (right|correct)\b/,
  /\bso you are saying\b/,
  /\bcorrect me if\b/,
  /^pardon\b/,
  /\bdo you need\b/,
  /\bwhat (exactly )?(do|would) you need\b/,
  /\b(would|will|is) (that|this|it|a \w+|the \w+) be enough\b/,
  /\bis (that|this|it) enough\b/,
  /\bshould i\b/,
];

const CONDITIONAL = [
  /\bif\b.*\b(would|could|might|will|can)\b/,
  /\b(would|could|might)\b.*\bif\b/,
  /\b(as long as|provided that|providing that|on condition that|assuming that|in that case|only if|unless)\b/,
];

const FOLLOW_UP = [
  /\bwhat (drew|made|led|brought|inspired|got) you\b/,
  /\bhow (did|do|would|could) you\b/,
  /\bwhat would (it take|you say|you need|help|make)\b/,
  /\bwhat (tends|seems) to\b/,
  /\bfrom where you are sitting\b/,
  /\bin your (experience|view|opinion)\b/,
  /\bwhat do you think\b/,
  /\bhow come\b/,
  /\bwhat (is|are) (the|your) (biggest|main|key|hardest|most)\b/,
  /\bwhat (kind|sort|type) of\b/,
];

const HYPOTHETICAL = [/\bwhat if\b/, /\b(suppose|supposing|imagine|hypothetically)\b/, /\bwhat would happen\b/, /\bif you could\b/];

const TAG = /\b(is|are|was|were|do|does|did|will|would|can|could|have|has|should) (not )?(it|you|they|he|she|we|there|i|that)$/;

export interface QuestionAnalysis {
  isQuestion: boolean;
  types: QuestionType[];
  /** Number of sentences that are questions. */
  count: number;
}

const any = (patterns: RegExp[], s: string) => patterns.some((re) => re.test(s));

function stripLeadIns(s: string): string {
  let prev = '';
  let cur = s;
  for (let i = 0; i < 4 && cur !== prev; i++) {
    prev = cur;
    cur = cur.replace(LEAD_IN, '');
  }
  return cur;
}

/** Detects whether a reply contains questions, and of which kinds. */
export function analyzeQuestions(raw: string): QuestionAnalysis {
  const types = new Set<QuestionType>();
  let count = 0;

  for (const sentence of splitSentences(raw)) {
    const asked = sentence.endsWith('?');
    const endsAsStatement = /[.!]$/.test(sentence);
    const norm = normalize(sentence);
    const core = stripLeadIns(norm);

    const indirect = any(INDIRECT, norm);
    const polite = any(POLITE_REQUEST, norm);
    const clarifying = any(CLARIFYING, norm);
    const hypothetical = any(HYPOTHETICAL, norm);
    const wh = WH.test(core) && (asked || !endsAsStatement || WH_FOLLOWED_BY_AUX.test(core));
    const yesno = AUX.test(core);
    const isQuestion = asked || indirect || polite || clarifying || hypothetical || wh || yesno;
    if (!isQuestion) continue;

    count++;
    if (indirect) types.add('indirect');
    if (polite) types.add('polite-request');
    if (clarifying) types.add('clarifying');
    if (hypothetical) types.add('hypothetical');
    if (any(CONDITIONAL, norm)) types.add('conditional');
    if (any(FOLLOW_UP, norm)) types.add('follow-up');
    if (wh || WH.test(core)) types.add('wh');
    if (yesno) types.add('yesno');
    if (asked && sentence.includes(',') && TAG.test(norm)) types.add('tag');
  }

  return { isQuestion: count > 0, types: [...types], count };
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  wh: 'Wh- question',
  yesno: 'Yes/No question',
  indirect: 'Indirect question',
  'polite-request': 'Polite request',
  clarifying: 'Clarifying question',
  conditional: 'Conditional',
  'follow-up': 'Open follow-up',
  hypothetical: 'Hypothetical',
  tag: 'Question tag',
};
