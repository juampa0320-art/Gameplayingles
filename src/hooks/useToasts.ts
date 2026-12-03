import { useCallback, useEffect, useRef, useState } from 'react';

export interface Toast {
  id: number;
  icon: string;
  title: string;
  detail?: string;
}

const TOAST_MS = 3200;
const MAX_VISIBLE = 3;

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Set<number>());

  const push = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = ++nextId.current;
    setToasts((list) => [...list.slice(-(MAX_VISIBLE - 1)), { ...toast, id }]);
    const timer = window.setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
      timers.current.delete(timer);
    }, TOAST_MS);
    timers.current.add(timer);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  return { toasts, push };
}
