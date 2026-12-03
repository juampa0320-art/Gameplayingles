import { Pop } from './Pop';

interface LayerProps {
  owned: boolean;
  fresh: boolean;
}

// ── Plants ───────────────────────────────────────────────────

function Leaf({ x, y, r, rot, fill }: { x: number; y: number; r: number; rot: number; fill: string }) {
  const d = `M0 0C${r * 0.7} ${-r * 0.5} ${r * 0.7} ${-r * 1.4} 0 ${-r * 1.75}C${-r * 0.7} ${-r * 1.4} ${-r * 0.7} ${-r * 0.5} 0 0Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={d} fill={fill} />
      <path d={`M0 0V${-r * 1.6}`} stroke="#1f5e38" strokeWidth="1.2" opacity="0.45" />
    </g>
  );
}

const MONSTERA = [
  { rot: -58, r: 30, fill: '#2f7f4f' },
  { rot: -28, r: 38, fill: '#3f9b62' },
  { rot: 2, r: 42, fill: '#2f7f4f' },
  { rot: 30, r: 36, fill: '#3f9b62' },
  { rot: 58, r: 28, fill: '#358a56' },
];

const VINES = [
  { d: 'M154 84C148 110 156 130 148 160', leaves: [[152, 104, -150], [151, 126, 160], [148, 148, -160]] },
  { d: 'M178 84C186 104 178 126 186 150', leaves: [[182, 102, 150], [180, 122, -160], [185, 142, 165]] },
  { d: 'M166 88C166 104 170 118 166 132', leaves: [[167, 110, 175], [167, 128, -175]] },
] as const;

export function Plants({ owned, fresh }: LayerProps) {
  if (!owned) return null;
  return (
    <g>
      {/* Hanging pothos */}
      <Pop active={fresh}>
        <g>
          <path d="M166 14L152 64M166 14L180 64" stroke="#c8b08a" strokeWidth="1.5" />
          {VINES.map((v) => (
            <g key={v.d}>
              <path d={v.d} stroke="#3f8f5a" strokeWidth="2" fill="none" />
              {v.leaves.map(([x, y, rot]) => (
                <Leaf key={`${x}-${y}`} x={x} y={y} r={7} rot={rot} fill="#4caf6e" />
              ))}
            </g>
          ))}
          <Leaf x={158} y={66} r={9} rot={-30} fill="#4caf6e" />
          <Leaf x={174} y={66} r={9} rot={30} fill="#3d9a5d" />
          <path d="M150 64H182L177 88H155Z" fill="#f1e4cf" stroke="#d8c6a6" />
        </g>
      </Pop>

      {/* Trailing plant on top of the cabinet */}
      <Pop active={fresh}>
        <g>
          <path d="M114 110C110 120 114 128 110 136M126 110C130 118 126 126 130 132" stroke="#3f8f5a" strokeWidth="2" fill="none" />
          <Leaf x={110} y={132} r={6} rot={170} fill="#4caf6e" />
          <Leaf x={130} y={128} r={6} rot={-170} fill="#3d9a5d" />
          <Leaf x={114} y={94} r={8} rot={-25} fill="#4caf6e" />
          <Leaf x={126} y={94} r={8} rot={25} fill="#3d9a5d" />
          <rect x="110" y="92" width="22" height="16" rx="3" fill="#f6f2ea" stroke="#ddd3c3" />
        </g>
      </Pop>

      {/* Floor monstera */}
      <Pop active={fresh}>
        <g>
          {MONSTERA.map((l) => (
            <Leaf key={l.rot} x={190} y={334} r={l.r} rot={l.rot} fill={l.fill} />
          ))}
          <path d="M170 336H210L205 384H175Z" fill="#e07a5f" />
          <rect x="166" y="330" width="48" height="9" rx="3" fill="#c9654b" />
        </g>
      </Pop>
    </g>
  );
}

// ── Wall above the bed ──────────────────────────────────────

export function WallArt({ owned, fresh }: LayerProps) {
  if (!owned) {
    // Starter: a hopeful sticky note.
    return (
      <g transform="rotate(-4 870 150)">
        <rect x="843" y="124" width="56" height="52" rx="2" fill="#ffe27a" />
        <rect x="860" y="118" width="22" height="10" fill="#fff" opacity="0.65" />
        <text x="871" y="148" textAnchor="middle" fontSize="12" fontWeight="900" fill="#6b5a1e">
          Goal: C2!
        </text>
        <text x="871" y="164" textAnchor="middle" fontSize="8" fontWeight="700" fill="#8a7630">
          day by day
        </text>
      </g>
    );
  }
  return (
    <Pop active={fresh}>
      <g>
        <rect x="782" y="88" width="156" height="104" rx="4" fill="#2b2d5c" />
        <rect x="788" y="94" width="144" height="92" fill="#cfeaf5" />
        <g fill="#8fd19e">
          <path d="M798 108q14-8 30-2q6 8-2 16q-8 4-6 12q-6 8-14 2q-4-10-10-14q-4-8 2-14Z" />
          <path d="M824 140q8 0 10 8q-2 12-8 22q-4-6-5-14q-2-10 3-16Z" />
          <path d="M858 110q10-6 18 0q-2 8-8 10q10 4 12 16q-4 16-12 26q-6-10-8-22q-8-4-4-14q-6-6 2-16Z" />
          <path d="M884 104q22-6 40 4q4 10-6 18q-10 2-12 10q-10 2-14-6q-10-4-8-12q-4-10 0-14Z" />
          <path d="M906 156q10-4 16 2q0 8-8 10q-10 0-8-12Z" />
        </g>
        <path d="M812 122Q840 98 866 118Q890 140 914 160" stroke="#ff7a59" strokeWidth="2" strokeDasharray="4 4" fill="none" />
        {[
          [812, 122],
          [866, 118],
          [914, 160],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="4" fill="#ff4d4d" stroke="#fff" strokeWidth="1.5" />
        ))}
        <rect x="776" y="84" width="20" height="8" fill="#fff" opacity="0.7" transform="rotate(-30 786 88)" />
        <rect x="924" y="84" width="20" height="8" fill="#fff" opacity="0.7" transform="rotate(30 934 88)" />
      </g>
    </Pop>
  );
}

// ── Travel suitcase ─────────────────────────────────────────

export function Suitcase({ owned, fresh }: LayerProps) {
  if (!owned) return null;
  return (
    <Pop active={fresh}>
      <g>
        <ellipse cx="600" cy="502" rx="40" ry="5" fill="#000" opacity="0.12" />
        <path d="M585 420V398H611V420" stroke="#4b4f7d" strokeWidth="4" fill="none" strokeLinejoin="round" />
        <rect x="566" y="418" width="64" height="78" rx="9" fill="#1fa98f" />
        <path d="M582 424V490M598 424V490M614 424V490" stroke="#178a75" strokeWidth="2.5" />
        <circle cx="584" cy="442" r="8" fill="#f2b01e" />
        <rect x="598" y="452" width="20" height="12" rx="2" fill="#ff7a59" transform="rotate(-10 608 458)" />
        <circle cx="590" cy="476" r="6" fill="#fff" />
        <circle cx="576" cy="499" r="4" fill="#23264a" />
        <circle cx="620" cy="499" r="4" fill="#23264a" />
        <g transform="rotate(8 642 484)">
          <rect x="634" y="472" width="16" height="24" rx="2" fill="#2b2d5c" />
          <circle cx="642" cy="482" r="3.5" fill="none" stroke="#e6c27a" strokeWidth="1.2" />
        </g>
      </g>
    </Pop>
  );
}

// ── City bike ───────────────────────────────────────────────

const SPOKES = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

function Wheel({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      {SPOKES.map((a) => (
        <line
          key={a}
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(a) * 35}
          y2={cy + Math.sin(a) * 35}
          stroke="#9aa0b4"
          strokeWidth="1"
        />
      ))}
      <circle cx={cx} cy={cy} r="37" fill="none" stroke="#23264a" strokeWidth="5" />
      <circle cx={cx} cy={cy} r="33" fill="none" stroke="#4b4f7d" strokeWidth="1" />
      <circle cx={cx} cy={cy} r="3.5" fill="#23264a" />
    </g>
  );
}

export function Bike({ owned, fresh }: LayerProps) {
  if (!owned) return null;
  return (
    <Pop active={fresh}>
      <g>
        <ellipse cx="118" cy="504" rx="92" ry="6" fill="#000" opacity="0.12" />
        <Wheel cx={64} cy={464} />
        <Wheel cx={172} cy={464} />
        <g stroke="#ff7a59" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M64 464L100 418L112 466Z" />
          <path d="M100 418L160 412M112 466L164 426" />
          <path d="M160 412L164 426L172 464" />
        </g>
        <path d="M100 418L96 402" stroke="#23264a" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="95" cy="400" rx="13" ry="4.5" fill="#23264a" />
        <path d="M160 412L158 398Q156 392 146 392" stroke="#23264a" strokeWidth="4" fill="none" strokeLinecap="round" />
        <circle cx="112" cy="466" r="7" fill="none" stroke="#23264a" strokeWidth="3" />
        <path d="M112 466L122 476" stroke="#23264a" strokeWidth="3" strokeLinecap="round" />
        {/* Basket with a baguette */}
        <rect x="172" y="378" width="6" height="26" rx="3" fill="#e3b26b" transform="rotate(18 175 391)" />
        <rect x="164" y="394" width="30" height="20" rx="3" fill="#c99a62" />
        <path d="M164 401H194M164 408H194M174 394V414M184 394V414" stroke="#a87c48" strokeWidth="1.2" />
      </g>
    </Pop>
  );
}
