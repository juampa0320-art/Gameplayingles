// Walls, floor and the ambient details that react to the overall QoL score.

const PLANK_ROWS = [
  { y: 390, h: 30, joints: [120, 330, 560, 780] },
  { y: 420, h: 38, joints: [40, 250, 470, 700, 900] },
  { y: 458, h: 40, joints: [160, 400, 640, 860] },
  { y: 498, h: 42, joints: [80, 300, 540, 760] },
];

export function RoomShell({ qol, day }: { qol: number; day: number }) {
  return (
    <g>
      <rect width="960" height="390" fill="url(#fl-wall)" />
      <rect width="960" height="14" fill="#dccfba" />
      <rect y="14" width="960" height="3" fill="#000" opacity="0.05" />

      <rect y="385" width="960" height="155" fill="url(#fl-floor)" />
      {PLANK_ROWS.map((row) => (
        <g key={row.y} stroke="#8f5f38" strokeOpacity="0.35" strokeWidth="1.5">
          <line x1="0" x2="960" y1={row.y} y2={row.y} />
          {row.joints.map((x) => (
            <line key={x} x1={x} x2={x} y1={row.y} y2={row.y + row.h} />
          ))}
        </g>
      ))}
      <rect y="378" width="960" height="11" fill="#f4ede2" />
      <rect y="389" width="960" height="4" fill="#000" opacity="0.07" />

      {qol < 25 && <WearAndTear />}
      <Calendar day={day} />
      {qol >= 50 ? <PendantLamp /> : <BareBulb />}
      {qol >= 75 && <FairyLights />}
    </g>
  );
}

/** Warm light grows and gloom fades as QoL rises. Drawn above everything. */
export function RoomLighting({ qol }: { qol: number }) {
  const warm = 0.06 + (qol / 100) * 0.3;
  const gloom = Math.max(0, (40 - qol) / 40) * 0.14;
  return (
    <g pointerEvents="none">
      <rect
        width="960"
        height="540"
        fill="url(#fl-warm)"
        style={{ opacity: warm, transition: 'opacity 900ms ease' }}
      />
      <rect
        width="960"
        height="540"
        fill="#3b3f63"
        style={{ opacity: gloom, transition: 'opacity 900ms ease' }}
      />
    </g>
  );
}

function WearAndTear() {
  return (
    <g fill="none" stroke="#b5a387" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="770" cy="46" rx="36" ry="16" fill="#d6c4a5" stroke="none" opacity="0.55" />
      <path d="M604 18l7 20-8 14 11 17-5 20" />
      <path d="M611 38l12 6" />
      <path d="M948 236l-9 16 6 12-10 18" />
    </g>
  );
}

function Calendar({ day }: { day: number }) {
  return (
    <g transform="translate(446 96)">
      <rect x="-32" y="0" width="64" height="76" rx="7" fill="#fff" stroke="#d9cdb9" />
      <path d="M-32 7a7 7 0 0 1 7-7h50a7 7 0 0 1 7 7v14h-64Z" fill="#ff7a59" />
      <text x="0" y="15" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff" letterSpacing="1">
        DAY
      </text>
      <text x="0" y="60" textAnchor="middle" fontSize={day > 99 ? 24 : 32} fontWeight="900" fill="#23264a">
        {day}
      </text>
      <circle cx="-16" cy="0" r="3" fill="#8a7f70" />
      <circle cx="16" cy="0" r="3" fill="#8a7f70" />
    </g>
  );
}

function BareBulb() {
  return (
    <g>
      <line x1="660" y1="14" x2="660" y2="62" stroke="#4a4a4a" strokeWidth="2" />
      <rect x="654" y="60" width="12" height="10" rx="2" fill="#5b5b5b" />
      <circle cx="660" cy="80" r="26" fill="url(#fl-glow)" />
      <circle cx="660" cy="79" r="9" fill="#fff6cf" stroke="#e8d999" />
    </g>
  );
}

function PendantLamp() {
  return (
    <g className="scene-fade">
      <path d="M628 94H692L742 296H578Z" fill="url(#fl-cone)" />
      <line x1="660" y1="14" x2="660" y2="58" stroke="#2b2d5c" strokeWidth="2" />
      <path d="M626 92Q630 58 660 56Q690 58 694 92Z" fill="#1f8f84" />
      <rect x="624" y="90" width="72" height="4" rx="2" fill="#17766d" />
      <ellipse cx="660" cy="95" rx="14" ry="4" fill="#fff3c4" />
    </g>
  );
}

const FAIRY_COLORS = ['#ffd166', '#ff7a59', '#7bdff2', '#b8f2a0'];
const FAIRY_BULBS = Array.from({ length: 4 }, (_, s) =>
  [0.17, 0.5, 0.83].map((t) => ({ x: 20 + s * 230 + 230 * t, y: 22 + 66 * t * (1 - t) })),
).flat();

function FairyLights() {
  return (
    <g className="scene-fade">
      <path
        d="M20 22Q135 55 250 22Q365 55 480 22Q595 55 710 22Q825 55 940 22"
        fill="none"
        stroke="#5b4b3a"
        strokeWidth="1.5"
      />
      {FAIRY_BULBS.map((b, i) => {
        const color = FAIRY_COLORS[i % FAIRY_COLORS.length];
        return (
          <g key={i} className="scene-twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }}>
            <circle cx={b.x} cy={b.y + 5} r="10" fill={color} opacity="0.25" />
            <circle cx={b.x} cy={b.y + 5} r="4.5" fill={color} />
          </g>
        );
      })}
    </g>
  );
}
