// Evaluation engines are pluggable. Phase 2 ships an offline, rule-based
// coach so the game works with no API keys; an AI-backed engine can later
// implement the same interface without any UI changes.
import { evaluateTurn, type TurnEvaluation, type TurnRequest } from './evaluate';

export interface EvaluationEngine {
  id: string;
  label: string;
  evaluateTurn(request: TurnRequest): Promise<TurnEvaluation>;
}

export const offlineCoach: EvaluationEngine = {
  id: 'offline',
  label: 'Built-in coach · works offline',
  evaluateTurn: (request) => Promise.resolve(evaluateTurn(request)),
};

export const activeEngine: EvaluationEngine = offlineCoach;
