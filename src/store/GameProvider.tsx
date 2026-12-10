import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { UpgradeId } from '../types/game';
import { computeQol } from '../data/qol';
import { GameContext } from './gameContext';
import type { GameState } from '../types/game';
import type { ChatWord } from '../ai/chat';
import { gameReducer, type DrillCompletion, type ReviewCompletion, type ScenarioCompletion } from './gameReducer';
import { clearSave, loadGame, sanitize, saveGame } from './storage';
import {
  markRestoredFromBackup,
  pickNewest,
  readBackupCopy,
  readLocalCopy,
  requestPersistentStorage,
  trackLaunch,
} from './persistence';

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadGame);
  // With a local save we can show the game at once; otherwise wait briefly for the backup copy.
  const [ready, setReady] = useState(() => readLocalCopy() !== null);
  const hydrated = useRef(false);
  const latest = useRef(state);
  latest.current = state;

  // Startup: if the backup copy (IndexedDB) is newer than localStorage, restore it.
  useEffect(() => {
    let cancelled = false;
    const local = readLocalCopy();
    readBackupCopy().then((backup) => {
      if (cancelled) return;
      let restored = false;
      if (pickNewest(local, backup) === 'backup' && backup) {
        try {
          const next = sanitize(backup.raw);
          if (next.player.name) {
            dispatch({ type: 'IMPORT_SAVE', state: next });
            markRestoredFromBackup();
            restored = true;
          }
        } catch {
          // Unreadable backup: keep what we have.
        }
      }
      hydrated.current = true;
      // Make sure both copies exist now (a restored state is saved by the autosave below).
      if (!restored && latest.current.player.name) saveGame(latest.current, true);
      setReady(true);
      void trackLaunch();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Autosave on every change (only once we know which copy is the newest).
  useEffect(() => {
    if (hydrated.current) saveGame(state);
  }, [state]);

  // Phones close apps in the background without warning: save when the game is hidden.
  useEffect(() => {
    const flush = () => {
      if (hydrated.current) saveGame(latest.current, true);
    };
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  // Once there is real progress, ask the browser to protect it from automatic cleanup.
  const named = Boolean(state.player.name);
  useEffect(() => {
    if (named) void requestPersistentStorage();
  }, [named]);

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

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading your progress">
        <span className="size-10 animate-spin rounded-full border-4 border-ink/15 border-t-ink" />
      </div>
    );
  }
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
