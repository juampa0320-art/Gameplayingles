import { useCallback, useState } from 'react';

/** A boolean UI preference remembered in this browser (e.g. the ES toggle). */
export function usePersistentToggle(key: string, initial = false) {
  const [value, setValue] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? initial : stored === '1';
    } catch {
      return initial;
    }
  });

  const set = useCallback(
    (next: boolean) => {
      setValue(next);
      try {
        localStorage.setItem(key, next ? '1' : '0');
      } catch {
        // Preference just won't persist.
      }
    },
    [key],
  );

  return [value, set] as const;
}
