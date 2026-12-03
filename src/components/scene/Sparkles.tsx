import type { CSSProperties } from 'react';
import type { UpgradeId } from '../../types/game';

/** Where each upgrade appears in the scene (viewBox coordinates). */
const ANCHORS: Record<UpgradeId, [number, number]> = {
  sneakers: [440, 494],
  headphones: [440, 290],
  smartCasual: [440, 370],
  blazer: [440, 370],
  plants: [190, 290],
  bookshelf: [545, 262],
  espresso: [118, 246],
  cozyBed: [856, 330],
  balcony: [300, 210],
  bike: [118, 440],
  workstation: [672, 280],
  travelKit: [860, 150],
};

const STAR = 'M0-9Q2-2 9 0Q2 2 0 9Q-2 2-9 0Q-2-2 0-9Z';
const COLORS = ['#ffd166', '#ff7a59', '#7bdff2', '#ffffff'];
const RAYS = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2;
  const dist = i % 2 ? 52 : 74;
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist,
    color: COLORS[i % COLORS.length],
    delay: (i % 3) * 70,
  };
});

/** A one-shot burst of sparkles where a new upgrade just appeared. */
export function Sparkles({ id, burst }: { id: UpgradeId; burst: number }) {
  const [x, y] = ANCHORS[id];
  return (
    <g key={burst} transform={`translate(${x} ${y})`} pointerEvents="none">
      <circle r="44" fill="none" stroke="#ffd166" strokeWidth="4" className="scene-ring" />
      {RAYS.map((r, i) => (
        <path
          key={i}
          d={STAR}
          fill={r.color}
          stroke="#23264a"
          strokeOpacity="0.15"
          className="scene-sparkle"
          style={
            {
              '--dx': `${r.dx}px`,
              '--dy': `${r.dy}px`,
              animationDelay: `${r.delay}ms`,
            } as CSSProperties
          }
        />
      ))}
    </g>
  );
}
