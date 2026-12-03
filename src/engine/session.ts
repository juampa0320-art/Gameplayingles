// Pure state machine for one dialogue encounter. The UI dispatches actions;
// the evaluation itself happens outside (it may be async in the future).
import type { Scenario, ScenarioStep, Speaker } from '../types/scenario';
import type { TurnEvaluation } from './evaluate';
import { findPhrase, interpolate, tokenize } from './text';

export const MAX_HINT_LEVEL = 2;
/** Failed attempts on a step before "show example & continue" is offered. */
export const ATTEMPTS_BEFORE_EXAMPLE = 2;
/** Score cap for a step the player skipped with the example. */
const SKIPPED_SCORE_CAP = 40;

export interface ChatMessage {
  id: number;
  from: 'npc' | 'player' | 'system';
  text: string;
  speaker?: Speaker;
  evaluation?: TurnEvaluation;
  tone?: 'tip' | 'example' | 'info';
}

export interface TurnRecord {
  stepId: string;
  input: string;
  evaluation: TurnEvaluation;
  attempts: number;
  skipped: boolean;
  hintsUsed: number;
}

export interface Session {
  scenario: Scenario;
  playerName: string;
  stepIndex: number;
  messages: ChatMessage[];
  turns: TurnRecord[];
  /** Failed attempts on the current step. */
  attempts: number;
  bestAttempt: { input: string; evaluation: TurnEvaluation } | null;
  /** Hints revealed on the current step (0–2). */
  hintLevel: number;
  hintsUsed: number;
  status: 'idle' | 'waiting' | 'done';
  nextId: number;
  /** 'advanced' = faster, more idiomatic NPC lines (adaptive difficulty). */
  npcStyle: 'base' | 'advanced';
  /** The "AI unavailable" notice has been shown. */
  aiNoticeShown: boolean;
}

export type SessionAction =
  | { type: 'SUBMIT'; text: string }
  | { type: 'EVALUATED'; text: string; evaluation: TurnEvaluation }
  | { type: 'REVEAL_HINT' }
  | { type: 'SKIP_WITH_EXAMPLE' };

const NOT_ENGLISH = "Sorry — I only speak English! Could you try that in English?";

function push(s: Session, msg: Omit<ChatMessage, 'id'>): Session {
  return { ...s, messages: [...s.messages, { ...msg, id: s.nextId }], nextId: s.nextId + 1 };
}

const speakerFor = (s: Session, index: number) => s.scenario.steps[index].speaker ?? s.scenario.npc;

/** The opening line of a step in the session's NPC style. */
export const npcLine = (step: ScenarioStep, style: Session['npcStyle'], playerName: string) =>
  interpolate(style === 'advanced' ? step.npcAdvanced : step.npc, playerName);

const AI_NOTICES: Record<NonNullable<TurnEvaluation['aiError']>, string> = {
  auth: 'AI unavailable: the API key was rejected. The built-in coach is taking over.',
  permission: "AI unavailable: this key can't use the selected model. The built-in coach is taking over.",
  rate: 'AI is busy (rate limit). The built-in coach is answering for now.',
  network: "AI unavailable: couldn't reach the server. The built-in coach is taking over.",
  timeout: 'AI took too long to answer. The built-in coach replied instead.',
  refusal: 'AI declined that reply. The built-in coach answered instead.',
  invalid: 'AI sent an unexpected answer. The built-in coach replied instead.',
  other: 'AI unavailable right now. The built-in coach is taking over.',
};

export function createSession(
  scenario: Scenario,
  playerName: string,
  npcStyle: Session['npcStyle'] = 'base',
): Session {
  const first = scenario.steps[0];
  return {
    scenario,
    playerName,
    npcStyle,
    aiNoticeShown: false,
    stepIndex: 0,
    messages: [{ id: 1, from: 'npc', text: npcLine(first, npcStyle, playerName), speaker: first.speaker ?? scenario.npc }],
    turns: [],
    attempts: 0,
    bestAttempt: null,
    hintLevel: 0,
    hintsUsed: 0,
    status: 'idle',
    nextId: 2,
  };
}

/** NPC reaction: the AI's line, a content-specific branch, or one picked by rating. */
function reactionFor(s: Session, input: string, evaluation: TurnEvaluation): string {
  if (evaluation.npcReply) return evaluation.npcReply;
  const step = s.scenario.steps[s.stepIndex];
  const tokens = tokenize(input);
  const branch = step.branches?.find((b) => findPhrase(tokens, b.any));
  return interpolate(branch?.reply ?? step.replies[evaluation.rating], s.playerName);
}

function completeStep(s: Session, turn: TurnRecord, reaction: string): Session {
  let next: Session = push({ ...s, turns: [...s.turns, turn] }, {
    from: 'npc',
    text: reaction,
    speaker: speakerFor(s, s.stepIndex),
  });

  const nextIndex = s.stepIndex + 1;
  if (nextIndex >= s.scenario.steps.length) return { ...next, status: 'done' };

  const nextStep = s.scenario.steps[nextIndex];
  next = push(next, { from: 'npc', text: npcLine(nextStep, s.npcStyle, s.playerName), speaker: speakerFor(s, nextIndex) });
  return { ...next, stepIndex: nextIndex, attempts: 0, bestAttempt: null, hintLevel: 0, status: 'idle' };
}

export function sessionReducer(s: Session, action: SessionAction): Session {
  switch (action.type) {
    case 'SUBMIT': {
      if (s.status !== 'idle' || !action.text.trim()) return s;
      return { ...push(s, { from: 'player', text: action.text.trim() }), status: 'waiting' };
    }

    case 'EVALUATED': {
      if (s.status !== 'waiting') return s;
      const { evaluation, text } = action;
      // Attach the evaluation to the player's last message.
      const messages = s.messages.map((m, i) => (i === s.messages.length - 1 && m.from === 'player' ? { ...m, evaluation } : m));
      let base: Session = { ...s, messages, status: 'idle' };
      if (evaluation.aiError && !s.aiNoticeShown) {
        base = push({ ...base, aiNoticeShown: true }, { from: 'system', text: AI_NOTICES[evaluation.aiError], tone: 'info' });
      }

      if (evaluation.language === 'es') {
        return push(base, { from: 'npc', text: evaluation.npcReply ?? NOT_ENGLISH, speaker: speakerFor(s, s.stepIndex) });
      }

      if (!evaluation.passed) {
        const step = s.scenario.steps[s.stepIndex];
        const better = !s.bestAttempt || evaluation.score > s.bestAttempt.evaluation.score;
        const tip = evaluation.missed[0]?.tip ?? evaluation.ai?.note;
        // The AI's own clarification, or alternate between the retry line and asking again.
        const line =
          evaluation.npcReply ??
          (s.attempts % 2 === 0 ? interpolate(step.retry, s.playerName) : npcLine(step, s.npcStyle, s.playerName));
        let next = push(
          { ...base, attempts: s.attempts + 1, bestAttempt: better ? { input: text, evaluation } : s.bestAttempt },
          { from: 'npc', text: line, speaker: speakerFor(s, s.stepIndex) },
        );
        if (tip) next = push(next, { from: 'system', text: tip, tone: 'tip' });
        return next;
      }

      const turn: TurnRecord = {
        stepId: s.scenario.steps[s.stepIndex].id,
        input: text,
        evaluation,
        attempts: s.attempts + 1,
        skipped: false,
        hintsUsed: s.hintLevel,
      };
      return completeStep(base, turn, reactionFor(s, text, evaluation));
    }

    case 'REVEAL_HINT': {
      if (s.status === 'done' || s.hintLevel >= MAX_HINT_LEVEL) return s;
      return { ...s, hintLevel: s.hintLevel + 1, hintsUsed: s.hintsUsed + 1 };
    }

    case 'SKIP_WITH_EXAMPLE': {
      if (s.status !== 'idle' || s.attempts < ATTEMPTS_BEFORE_EXAMPLE || !s.bestAttempt) return s;
      const step = s.scenario.steps[s.stepIndex];
      const { input, evaluation } = s.bestAttempt;
      const turn: TurnRecord = {
        stepId: step.id,
        input,
        evaluation: { ...evaluation, score: Math.min(evaluation.score, SKIPPED_SCORE_CAP), rating: 'okay' },
        attempts: s.attempts,
        skipped: true,
        hintsUsed: s.hintLevel,
      };
      const withExample = push(s, {
        from: 'system',
        text: interpolate(step.ladder.b2, s.playerName),
        tone: 'example',
      });
      return completeStep(withExample, turn, interpolate(step.replies.okay, s.playerName));
    }
  }
}
