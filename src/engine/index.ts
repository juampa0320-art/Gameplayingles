// Evaluation engines are pluggable. The offline, rule-based coach always runs;
// when the player adds a Claude API key, the AI engine layers live NPC replies
// and personalised phrasing feedback on top — and falls back to the offline
// result on any error, so the game never stalls.
import { evaluateTurn, type AiErrorKind, type TurnEvaluation, type TurnRequest } from './evaluate';
import { buildTurnPrompt, mergeAiTurn, parseAiReply, SYSTEM_PROMPT } from '../ai/prompt';
import type { AiModelId } from '../ai/models';
import { modelInfo } from '../ai/models';

export interface EvaluationEngine {
  id: 'offline' | 'ai';
  label: string;
  /** `signal` cancels an in-flight AI request (e.g. when the encounter closes). */
  evaluateTurn(request: TurnRequest, signal?: AbortSignal): Promise<TurnEvaluation>;
}

export const offlineCoach: EvaluationEngine = {
  id: 'offline',
  label: 'Built-in coach · works offline',
  evaluateTurn: (request) => Promise.resolve(evaluateTurn(request)),
};

/** Errors after which AI is switched off for the rest of the encounter. */
const FATAL: AiErrorKind[] = ['auth', 'permission'];
const MAX_FAILURES = 2;

export function createAiEngine(apiKey: string, model: AiModelId): EvaluationEngine {
  let failures = 0;
  let disabled = false;

  return {
    id: 'ai',
    label: `AI coach · ${modelInfo(model).label}`,
    async evaluateTurn(request, signal) {
      const offline = evaluateTurn(request);
      if (disabled || signal?.aborted) return offline;

      let claude: typeof import('../ai/claude') | null = null;
      try {
        claude = await import('../ai/claude');
        const text = await claude.requestTurn({
          apiKey,
          model,
          system: SYSTEM_PROMPT,
          prompt: buildTurnPrompt(request, offline),
          signal,
        });
        const ai = parseAiReply(text);
        if (!ai) throw new claude.UnusableReplyError('invalid');
        failures = 0;
        return mergeAiTurn(offline, ai);
      } catch (err) {
        if (signal?.aborted || claude?.isAbort(err)) return offline;
        const kind: AiErrorKind = claude ? claude.classifyError(err) : 'network';
        failures += 1;
        if (FATAL.includes(kind) || failures >= MAX_FAILURES) disabled = true;
        return { ...offline, aiError: kind };
      }
    },
  };
}

/** Picks the engine for a new encounter from the player's settings. */
export function createEngine(settings: { enabled: boolean; model: AiModelId }, apiKey: string): EvaluationEngine {
  return settings.enabled && apiKey ? createAiEngine(apiKey, settings.model) : offlineCoach;
}

/** Back-compat: the default engine. */
export const activeEngine = offlineCoach;
