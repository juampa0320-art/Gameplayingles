// Pure state machine for one dialogue encounter. The UI dispatches actions;
// the evaluation itself happens outside (it may be async in the future).
import type { Scenario, Speaker } from '../types/scenario';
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

export function createSession(scenario: Scenario, playerName: string): Session {
  const first = scenario.steps[0];
  return {
    scenario,
    playerName,
    stepIndex: 0,
    messages: [{ id: 1, from: 'npc', text: interpolate(first.npc, playerName), speaker: first.speaker ?? scenario.npc }],
    turns: [],
    attempts: 0,
    bestAttempt: null,
    hintLevel: 0,
    hintsUsed: 0,
    status: 'idle',
    nextId: 2,
  };
}

/** NPC reaction: a content-specific branch if one matches, otherwise by rating. */
function reactionFor(s: Session, input: string, evaluation: TurnEvaluation): string {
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
  next = push(next, { from: 'npc', text: interpolate(nextStep.npc, s.playerName), speaker: speakerFor(s, nextIndex) });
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
      const base: Session = { ...s, messages, status: 'idle' };

      if (evaluation.language === 'es') {
        return push(base, { from: 'npc', text: NOT_ENGLISH, speaker: speakerFor(s, s.stepIndex) });
      }

      if (!evaluation.passed) {
        const step = s.scenario.steps[s.stepIndex];
        const better = !s.bestAttempt || evaluation.score > s.bestAttempt.evaluation.score;
        const tip = evaluation.missed[0]?.tip;
        let next = push(
          { ...base, attempts: s.attempts + 1, bestAttempt: better ? { input: text, evaluation } : s.bestAttempt },
          // Alternate between the clarification line and simply asking again.
          { from: 'npc', text: interpolate(s.attempts % 2 === 0 ? step.retry : step.npc, s.playerName), speaker: speakerFor(s, s.stepIndex) },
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
