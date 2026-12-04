import { useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type { UpgradeId } from '../types/game';
import { computeQol } from '../data/qol';
import { GameContext } from './gameContext';
import type { GameState } from '../types/game';
import type { ChatWord } from '../ai/chat';
import { gameReducer, type DrillCompletion, type ReviewCompletion, type ScenarioCompletion } from './gameReducer';
import { clearSave, loadGame, saveGame } from './storage';

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);

  // Autosave on every change.
  useEffect(() => saveGame(state), [state]);

  const actions = useMemo(
    () => ({
      setName: (name: string) => dispatch({ type: 'SET_NAME', name }),
      buyUpgrade: (id: UpgradeId) => dispatch({ type: 'BUY_UPGRADE', id }),
      addCoins: (amount: number) => dispatch({ type: 'ADD_COINS', amount }),
      addXp: (amount: number) => dispatch({ type: 'ADD_XP', amount }),
      completeScenario: (completion: ScenarioCompletion) => dispatch({ type: 'COMPLETE_SCENARIO', completion }),
      completeReview: (review: ReviewCompletion) => dispatch({ type: 'COMPLETE_REVIEW', review }),
      completeDrill: (drill: DrillCompletion) => dispatch({ type: 'COMPLETE_DRILL', drill }),
      recordChatMessage: (text: string) => dispatch({ type: 'CHAT_MESSAGE', text }),
      saveWord: (word: ChatWord) => dispatch({ type: 'SAVE_WORD', word }),
      endDay: () => dispatch({ type: 'END_DAY' }),
      importSave: (state: GameState) => dispatch({ type: 'IMPORT_SAVE', state }),
      resetProgress: () => {
        clearSave();
        dispatch({ type: 'RESET' });
      },
    }),
    [],
  );

  const qol = useMemo(() => computeQol(state.inventory.owned), [state.inventory.owned]);
  const value = useMemo(() => ({ state, qol, ...actions }), [state, qol, actions]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
