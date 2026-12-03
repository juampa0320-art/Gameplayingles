import { Pop } from './Pop';

const CAB = '#b8b1a4';
const CAB_LINE = '#a0988a';
const TILE_LINES =
  'M12 206H162M12 226H162M12 246H162M12 266H162' +
  [36, 60, 84, 108, 132, 156].map((x) => `M${x} 186V282`).join('');

export function Kitchen({ owned, fresh }: { owned: boolean; fresh: boolean }) {
  return (
    <g>
      {/* Backsplash */}
      <rect x="12" y="186" width="150" height="96" fill="#f3eee6" />
      <path d={TILE_LINES} stroke="#e2dacd" strokeWidth="1.5" />

      {/* Upper cabinet */}
      <rect x="14" y="108" width="128" height="74" rx="4" fill={CAB} />
      <line x1="78" y1="112" x2="78" y2="178" stroke={CAB_LINE} strokeWidth="2" />
      <rect x="68" y="158" width="5" height="14" rx="2" fill="#7d776c" />
      <rect x="83" y="158" width="5" height="14" rx="2" fill="#7d776c" />

      {/* Counter + lower cabinet */}
      <rect x="12" y="292" width="148" height="90" fill={CAB} />
      <path d="M86 296V382M12 316H160" stroke={CAB_LINE} strokeWidth="2" />
      <rect x="44" y="302" width="16" height="4" rx="2" fill="#7d776c" />
      <rect x="112" y="302" width="16" height="4" rx="2" fill="#7d776c" />
      <rect x="76" y="336" width="4" height="16" rx="2" fill="#7d776c" />
      <rect x="92" y="336" width="4" height="16" rx="2" fill="#7d776c" />
      <rect x="6" y="280" width="160" height="12" rx="3" fill="#d9d1c4" />

      <Kettle />
      {owned ? (
        <Pop active={fresh}>
          <EspressoCorner />
        </Pop>
      ) : (
        <InstantCoffee />
      )}
    </g>
  );
}

function Kettle() {
  return (
    <g>
      <path d="M57 252q10 3 6 16" stroke="#555b66" strokeWidth="3" fill="none" />
      <path d="M30 252l-8-6" stroke="#c5cad1" strokeWidth="4" strokeLinecap="round" />
      <path d="M29 274L32 246Q43 240 54 246L57 274Z" fill="#e9ecef" stroke="#c5cad1" />
      <rect x="38" y="240" width="10" height="4" rx="2" fill="#555b66" />
      <rect x="26" y="274" width="34" height="6" rx="2" fill="#555b66" />
    </g>
  );
}

/** Starter: a jar of instant coffee and a chipped mug. */
function InstantCoffee() {
  return (
    <g>
      <rect x="72" y="256" width="24" height="24" rx="3" fill="#6e4528" />
      <rect x="70" y="251" width="28" height="7" rx="2" fill="#c0463c" />
      <rect x="75" y="263" width="18" height="10" rx="1" fill="#f7f1e3" />
      <text x="84" y="270.5" fontSize="6" fontWeight="900" textAnchor="middle" fill="#6e4528" textLength="15" lengthAdjust="spacingAndGlyphs">
        INSTANT
      </text>
      <rect x="106" y="266" width="14" height="14" rx="2" fill="#cdd5df" />
      <path d="M120 269q6 0 6 4q0 4-6 4" stroke="#cdd5df" strokeWidth="2.5" fill="none" />
      <path d="M108 266l3 3" stroke="#aab4c2" strokeWidth="1.5" />
    </g>
  );
}

/** Upgrade: espresso machine, floating shelf and a steaming flat white. */
function EspressoCorner() {
  return (
    <g>
      <rect x="20" y="206" width="64" height="5" rx="2" fill="#8a5a3c" />
      <rect x="26" y="195" width="11" height="11" rx="2" fill="#fff" stroke="#d0d4da" />
      <rect x="42" y="195" width="11" height="11" rx="2" fill="#ff7a59" />
      <rect x="62" y="186" width="16" height="20" rx="3" fill="#efe3cf" stroke="#cbb89a" />
      <path d="M66 196h1M71 193h1M73 200h1M67 201h1" stroke="#6e4528" strokeWidth="2.5" strokeLinecap="round" />

      <rect x="80" y="214" width="68" height="66" rx="7" fill="#d5dae1" />
      <path d="M80 221a7 7 0 0 1 7-7h54a7 7 0 0 1 7 7v7H80Z" fill="#2b2d5c" />
      <circle cx="93" cy="241" r="7" fill="#fff" stroke="#8a8f99" strokeWidth="1.5" />
      <path d="M93 241l4-3" stroke="#ff7a59" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="106" y="236" width="30" height="9" rx="2" fill="#6b7280" />
      <rect x="110" y="245" width="22" height="6" rx="2" fill="#4b5563" />
      <rect x="120" y="251" width="2" height="11" fill="#6e4528" opacity="0.8" />
      <rect x="114" y="262" width="14" height="12" rx="2" fill="#fff" stroke="#d0d4da" />
      <rect x="84" y="274" width="60" height="5" rx="1.5" fill="#8a8f99" />

      {/* Flat white on the counter */}
      <rect x="150" y="268" width="13" height="12" rx="2.5" fill="#fff" stroke="#d0d4da" />
      <ellipse cx="156.5" cy="269" rx="5" ry="1.6" fill="#c8a27a" />
      <g className="scene-steam">
        <path d="M153 262q-3-5 0-10q3-5 0-10M160 262q-3-5 0-10q3-5 0-10" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.9" />
      </g>
    </g>
  );
}
