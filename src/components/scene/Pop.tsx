import type { ReactNode } from 'react';

/** Wraps a scene layer; plays the pop-in animation while `active`. */
export function Pop({ active, children }: { active: boolean; children: ReactNode }) {
  return <g className={active ? 'scene-pop' : undefined}>{children}</g>;
}
