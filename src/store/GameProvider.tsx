import { useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type { UpgradeId } from '../types/game';
import { computeQol } from '../data/qol';
import { GameContext } from './gameContext';
import { gameReducer, type ScenarioCompletion } from './gameReducer';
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
      endDay: () => dispatch({ type: 'END_DAY' }),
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
