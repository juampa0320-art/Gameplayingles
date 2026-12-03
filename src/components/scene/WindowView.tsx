import { Pop } from './Pop';

export function WindowView({ owned, fresh }: { owned: boolean; fresh: boolean }) {
  return owned ? (
    <Pop active={fresh}>
      <Balcony />
    </Pop>
  ) : (
    <SmallWindow />
  );
}

/** Starter: a small window facing the brick wall next door. */
function SmallWindow() {
  return (
    <g>
      <rect x="226" y="98" width="148" height="154" rx="4" fill="#f5f0e7" stroke="#d8cdbb" />
      <rect x="236" y="108" width="128" height="134" fill="url(#fl-grey-sky)" />
      <rect x="236" y="138" width="128" height="104" fill="url(#fl-bricks)" />
      <rect x="250" y="158" width="26" height="34" fill="#5d3a2f" />
      <rect x="320" y="158" width="26" height="34" fill="#5d3a2f" />
      <rect x="297" y="108" width="6" height="134" fill="#f5f0e7" />
      <rect x="236" y="170" width="128" height="6" fill="#f5f0e7" />
      <rect x="218" y="248" width="164" height="10" rx="3" fill="#ebe3d6" stroke="#d8cdbb" />
    </g>
  );
}

const BACK_SKYLINE =
  'M214 384V250H232V214H256V238H276V168H300V228H322V204H346V244H366V222H386V384Z';
const FRONT_SKYLINE =
  'M214 384V288H242V236H266V268H286V190H312V258H330V218H354V276H386V384Z';

const LIT_WINDOWS = [
  { x0: 242, top: 236 },
  { x0: 286, top: 190 },
  { x0: 330, top: 218 },
].flatMap((b, bi) =>
  [5, 14].flatMap((dx, col) =>
    Array.from({ length: Math.floor((296 - b.top - 8) / 12) }, (_, row) => ({
      x: b.x0 + dx,
      y: b.top + 8 + row * 12,
      lit: (col + row * 3 + bi) % 3 !== 0,
    })),
  ),
);

const BALUSTERS = Array.from({ length: 14 }, (_, i) => 222 + i * 12);

/** Upgrade: glass doors onto a balcony with a sunset skyline. */
function Balcony() {
  return (
    <g>
      <rect x="206" y="56" width="188" height="332" rx="6" fill="#3d3b5e" />
      <rect x="214" y="64" width="172" height="320" fill="url(#fl-sunset)" />
      <circle cx="336" cy="196" r="46" fill="url(#fl-glow)" />
      <circle cx="336" cy="196" r="22" fill="#fff0c2" />
      <path d={BACK_SKYLINE} fill="#c09ccc" />
      <path d={FRONT_SKYLINE} fill="#5d4f8a" />
      {LIT_WINDOWS.map((w) => (
        <rect key={`${w.x}-${w.y}`} x={w.x} y={w.y} width="5" height="6" fill={w.lit ? '#ffd27a' : '#4b3f78'} />
      ))}

      <rect x="214" y="298" width="172" height="5" fill="#23264a" />
      {BALUSTERS.map((x) => (
        <rect key={x} x={x} y="303" width="3" height="75" fill="#23264a" />
      ))}
      <rect x="214" y="376" width="172" height="8" fill="#2f2d4d" />

      <rect x="296" y="64" width="8" height="320" fill="#3d3b5e" />
      <path d="M224 76h26l-34 60v-26Z" fill="#fff" opacity="0.2" />
      <path d="M312 76h16l-24 42v-16Z" fill="#fff" opacity="0.15" />
      <rect x="286" y="220" width="4" height="22" rx="2" fill="#d4b45a" />
      <rect x="310" y="220" width="4" height="22" rx="2" fill="#d4b45a" />

      {/* Curtains */}
      <rect x="186" y="44" width="228" height="7" rx="3.5" fill="#7a5638" />
      <path d="M190 50H232C226 140 240 200 226 250C218 300 232 350 226 388H194C200 300 186 200 190 50Z" fill="#f08a6a" />
      <path d="M410 50H368C374 140 360 200 374 250C382 300 368 350 374 388H406C400 300 414 200 410 50Z" fill="#f08a6a" />
      <path d="M204 60C202 160 210 260 204 380M396 60C398 160 390 260 396 380" stroke="#d96a4c" strokeWidth="2" fill="none" opacity="0.6" />
      <rect x="193" y="236" width="34" height="6" rx="3" fill="#d96a4c" />
      <rect x="373" y="236" width="34" height="6" rx="3" fill="#d96a4c" />
    </g>
  );
}
