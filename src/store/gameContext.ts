import { createContext } from 'react';
import type { GameState, UpgradeId } from '../types/game';
import type { ReviewCompletion, ScenarioCompletion } from './gameReducer';

export interface GameContextValue {
  state: GameState;
  /** Derived from owned upgrades — never stored, so it can't drift. */
  qol: number;
  setName: (name: string) => void;
  buyUpgrade: (id: UpgradeId) => void;
  addCoins: (amount: number) => void;
  addXp: (amount: number) => void;
  completeScenario: (completion: ScenarioCompletion) => void;
  completeReview: (review: ReviewCompletion) => void;
  endDay: () => void;
  importSave: (state: GameState) => void;
  resetProgress: () => void;
}

export const GameContext = createContext<GameContextValue | null>(null);
