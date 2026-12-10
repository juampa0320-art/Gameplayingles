import { useEffect, useState } from 'react';
import { useSaveStatus } from '../../store/persistence';

/** A brief "✓ Saved" after every save, so the player can see progress is kept. */
export function SaveIndicator() {
  const { lastSavedAt } = useSaveStatus();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!lastSavedAt) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1800);
    return () => window.clearTimeout(timer);
  }, [lastSavedAt]);
  return (
    <span
      role="status"
      aria-live="polite"
      className={`text-xs font-black text-qol-ink transition-opacity duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      {visible ? '✓ Saved' : ''}
    </span>
  );
}
