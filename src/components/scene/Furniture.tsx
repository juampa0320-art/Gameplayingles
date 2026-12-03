import { Pop } from './Pop';

interface LayerProps {
  owned: boolean;
  fresh: boolean;
}

// ── Bookshelf ────────────────────────────────────────────────

const BOOK_COLORS = ['#ff7a59', '#2b2d5c', '#1fa98f', '#f2b01e', '#6d5dfc', '#e5e7eb', '#3b82f6', '#c0463c'];
const BOOK_W = [8, 10, 7, 12, 9, 8, 11];
const BOOK_H = [46, 40, 50, 38, 44, 48, 36, 42];
const SHELF_TOPS = [146, 206, 266, 326];

const BOOKS = (() => {
  const books: { x: number; y: number; w: number; h: number; color: string }[] = [];
  let k = 0;
  SHELF_TOPS.forEach((top, s) => {
    const limit = s === 1 ? 558 : 587; // leave room for the globe
    for (let x = 503; x + BOOK_W[k % BOOK_W.length] <= limit; k++) {
      const w = BOOK_W[k % BOOK_W.length];
      const h = BOOK_H[k % BOOK_H.length];
      books.push({ x, y: top + 54 - h, w, h, color: BOOK_COLORS[(k * 3 + s) % BOOK_COLORS.length] });
      x += w + 1;
    }
  });
  return books;
})();

export function Bookshelf({ owned, fresh }: LayerProps) {
  if (!owned) return <BookBox />;
  return (
    <Pop active={fresh}>
      <g>
        <rect x="495" y="140" width="100" height="245" rx="3" fill="#8a5a3c" />
        <rect x="501" y="146" width="88" height="233" fill="#5f3b26" />
        {SHELF_TOPS.slice(1).map((y) => (
          <rect key={y} x="501" y={y - 6} width="88" height="6" fill="#8a5a3c" />
        ))}
        {BOOKS.map((b) => (
          <g key={`${b.x}-${b.y}`}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="1" fill={b.color} />
            <rect x={b.x} y={b.y + 6} width={b.w} height="3" fill="#fff" opacity="0.45" />
          </g>
        ))}
        {/* Globe */}
        <path d="M563 258h22M574 258v-6" stroke="#8a5a3c" strokeWidth="3" />
        <circle cx="574" cy="236" r="12" fill="#7cc4e8" />
        <path d="M566 230q5-4 9 0t6 6q-4 6-9 3t-6-9Z" fill="#8fd19e" />
        <path d="M560 236a14 14 0 0 0 26 4" stroke="#c99a62" strokeWidth="2" fill="none" />
      </g>
    </Pop>
  );
}

/** Starter: a few books still in the moving box. */
function BookBox() {
  return (
    <g>
      <rect x="518" y="322" width="10" height="24" fill="#c0463c" transform="rotate(-8 523 334)" />
      <rect x="532" y="318" width="12" height="26" fill="#2b2d5c" />
      <rect x="548" y="324" width="9" height="22" fill="#1fa98f" transform="rotate(6 552 335)" />
      <rect x="506" y="336" width="78" height="48" rx="2" fill="#c99a62" />
      <path d="M506 336L496 326H520L528 336ZM584 336L594 326H570L562 336Z" fill="#b5864f" />
      <rect x="535" y="336" width="20" height="48" fill="#e3c38c" opacity="0.5" />
      <text x="545" y="366" textAnchor="middle" fontSize="12" fontWeight="900" fill="#7a5530" opacity="0.8">
        BOOKS
      </text>
    </g>
  );
}

// ── Desk ─────────────────────────────────────────────────────

export function Desk({ owned, fresh }: LayerProps) {
  if (!owned) return <FoldingTable />;
  return (
    <Pop active={fresh}>
      <g>
        {/* Lamp */}
        <circle cx="704" cy="252" r="18" fill="url(#fl-glow)" />
        <path d="M736 296L728 252L714 240" stroke="#2b2d5c" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M702 232L722 240L714 254L694 244Z" fill="#f2b01e" />
        <rect x="726" y="291" width="20" height="5" rx="2" fill="#2b2d5c" />

        {/* Desk */}
        <rect x="604" y="294" width="148" height="10" rx="2" fill="#8a5a3c" />
        <rect x="610" y="304" width="9" height="80" fill="#74482f" />
        <rect x="690" y="304" width="56" height="80" fill="#7a4e33" />
        <path d="M690 330H746M690 356H746" stroke="#5f3b26" strokeWidth="2" />
        <path d="M712 317h12M712 343h12M712 369h12" stroke="#e6c27a" strokeWidth="3" strokeLinecap="round" />

        {/* Laptop with an English lesson on screen */}
        <rect x="640" y="250" width="58" height="40" rx="3" fill="#2b2d5c" />
        <rect x="644" y="254" width="50" height="32" rx="1.5" fill="#eef3ff" />
        <rect x="648" y="258" width="26" height="7" rx="3.5" fill="#6d5dfc" />
        <rect x="664" y="268" width="26" height="7" rx="3.5" fill="#1fa98f" />
        <rect x="648" y="278" width="18" height="5" rx="2.5" fill="#c7d2fe" />
        <path d="M632 290H706L702 295H636Z" fill="#c9ced6" />

        {/* Pen mug */}
        <path d="M617 278l-3-12M622 278l2-13M626 278l5-10" stroke="#2b2d5c" strokeWidth="2" strokeLinecap="round" />
        <rect x="614" y="278" width="14" height="16" rx="2" fill="#ff7a59" />

        {/* Chair */}
        <rect x="646" y="304" width="58" height="52" rx="10" fill="#2b2d5c" />
        <rect x="640" y="352" width="70" height="12" rx="6" fill="#3a3d70" />
        <rect x="671" y="364" width="8" height="40" fill="#4b4f7d" />
        <path d="M640 410L675 402L710 410" stroke="#4b4f7d" strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="640" cy="413" r="4.5" fill="#23264a" />
        <circle cx="675" cy="410" r="4.5" fill="#23264a" />
        <circle cx="710" cy="413" r="4.5" fill="#23264a" />
      </g>
    </Pop>
  );
}

/** Starter: a wobbly folding table and a plastic stool. */
function FoldingTable() {
  return (
    <g>
      <path d="M628 324L712 384M712 324L628 384" stroke="#8d8577" strokeWidth="4" strokeLinecap="round" />
      <rect x="616" y="316" width="108" height="8" rx="2" fill="#cfc8ba" />
      <rect x="636" y="308" width="38" height="8" rx="1" fill="#fff" stroke="#d6d0c4" />
      <path d="M640 311h28M640 313.5h22" stroke="#9fb3d1" strokeWidth="1" />
      <rect x="680" y="310" width="22" height="3" rx="1.5" fill="#2b2d5c" transform="rotate(-8 691 312)" />
      <path d="M702 356L698 398M730 356L734 398M716 360V398" stroke="#c96a50" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="716" cy="354" rx="20" ry="6" fill="#e07a5f" />
    </g>
  );
}

// ── Bed & rug ────────────────────────────────────────────────

const MATTRESS_STRIPES = Array.from({ length: 15 }, (_, i) => 772 + i * 12);
const DUVET_DOTS = Array.from({ length: 12 }, (_, i) => ({
  x: 816 + (i % 6) * 24 + (Math.floor(i / 6) % 2) * 12,
  y: 364 + Math.floor(i / 6) * 14,
}));

export function Bed({ owned, fresh }: LayerProps) {
  if (!owned) return <FloorMattress />;
  return (
    <Pop active={fresh}>
      <g>
        <rect x="760" y="244" width="192" height="140" rx="16" fill="#8a5a3c" />
        <rect x="772" y="256" width="168" height="80" rx="10" fill="#9c6b4a" />
        {[
          [800, 280],
          [856, 280],
          [912, 280],
          [828, 306],
          [884, 306],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.5" fill="#74482f" />
        ))}
        <rect x="756" y="340" width="200" height="22" rx="6" fill="#fffdf8" />
        <rect x="772" y="318" width="64" height="30" rx="12" fill="#fffdf8" stroke="#e7e0d2" />
        <rect x="842" y="320" width="60" height="28" rx="12" fill="#9ec5f0" />
        <path d="M800 340H956V392Q880 400 800 392Z" fill="#f2b84b" />
        <path d="M800 340H956V353H800Z" fill="#f7cd73" />
        {DUVET_DOTS.map((d) => (
          <circle key={`${d.x}-${d.y}`} cx={d.x} cy={d.y} r="2.5" fill="#e59f2c" />
        ))}
        <rect x="752" y="388" width="206" height="20" rx="4" fill="#7a4e33" />
        <rect x="760" y="406" width="8" height="12" fill="#5f3b26" />
        <rect x="942" y="406" width="8" height="12" fill="#5f3b26" />
      </g>
    </Pop>
  );
}

/** Starter: a thin mattress on the floor. */
function FloorMattress() {
  return (
    <g>
      <rect x="764" y="350" width="188" height="26" rx="6" fill="#ece8df" />
      <rect x="764" y="372" width="188" height="28" rx="4" fill="#d9d2c4" />
      {MATTRESS_STRIPES.map((x) => (
        <rect key={x} x={x} y="374" width="4" height="24" fill="#c9c0af" />
      ))}
      <rect x="772" y="336" width="58" height="20" rx="8" fill="#f6f3ec" stroke="#ddd6c8" />
      <path d="M836 346Q870 330 900 344Q930 338 952 350V386Q900 392 850 384Q830 372 836 346Z" fill="#8e97aa" />
      <path d="M850 360q20-8 40 2M880 372q20-6 50 0" stroke="#7a8397" strokeWidth="2" fill="none" />
    </g>
  );
}

export function Rug({ owned, fresh }: LayerProps) {
  if (!owned) return null;
  return (
    <Pop active={fresh}>
      <g>
        <ellipse cx="452" cy="472" rx="232" ry="44" fill="#e0866b" />
        <ellipse cx="452" cy="472" rx="214" ry="36" fill="none" stroke="#f6d2b0" strokeWidth="3" strokeDasharray="10 8" />
        <ellipse cx="452" cy="472" rx="150" ry="22" fill="#ea9a7f" />
        <ellipse cx="452" cy="472" rx="70" ry="10" fill="none" stroke="#f6d2b0" strokeWidth="2" />
      </g>
    </Pop>
  );
}
