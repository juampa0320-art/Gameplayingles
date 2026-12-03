import type { UpgradeId } from '../../types/game';
import { Pop } from './Pop';

interface CharacterProps {
  has: (id: UpgradeId) => boolean;
  fresh: UpgradeId | null;
  /** Bumps on every purchase so the hop animation restarts. */
  hopKey: number | null;
  qol: number;
}

const SKIN = '#e0a982';
const HAIR = '#3a2a22';

type Outfit = 'starter' | 'smart' | 'blazer';

const PANTS: Record<Outfit, string> = { starter: '#7d8597', smart: '#c8a97e', blazer: '#2f3b66' };
const SLEEVES: Record<Outfit, string> = { starter: '#9aa3b5', smart: '#9ec5f0', blazer: '#2f3b66' };

const TORSO = 'M-36 -170Q-36 -180 -26 -180H26Q36 -180 36 -170L34 -98Q34 -92 28 -92H-28Q-34 -92 -34 -98Z';

/** Mouth gets happier as quality of life improves. */
function mouthFor(qol: number) {
  if (qol >= 75) return <path d="M-10 -200Q0 -185 10 -200Z" fill="#8a3a3a" />;
  const d =
    qol >= 50 ? 'M-9 -199Q0 -190 9 -199' : qol >= 25 ? 'M-8 -198Q0 -193 8 -198' : 'M-7 -196Q0 -195 7 -196';
  return <path d={d} stroke="#5a2e2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />;
}

export function Character({ has, fresh, hopKey, qol }: CharacterProps) {
  const outfit: Outfit = has('blazer') ? 'blazer' : has('smartCasual') ? 'smart' : 'starter';
  const outfitFresh = fresh === 'smartCasual' || fresh === 'blazer';

  return (
    <g transform="translate(440 505)">
      <ellipse cx="0" cy="2" rx="42" ry="6" fill="#000" opacity="0.15" />
      <g className="char-idle">
        <g key={hopKey ?? 'still'} className={hopKey ? 'char-hop' : undefined}>
          {/* Legs + shoes */}
          <Pop active={outfitFresh}>
            <Legs outfit={outfit} />
          </Pop>
          <Pop active={fresh === 'sneakers'}>
            <Shoes clean={has('sneakers')} />
          </Pop>

          {/* Upper body */}
          <Pop active={outfitFresh}>
            <g>
              <rect x="-50" y="-174" width="14" height="72" rx="7" fill={SLEEVES[outfit]} />
              <rect x="36" y="-174" width="14" height="72" rx="7" fill={SLEEVES[outfit]} />
              <circle cx="-43" cy="-98" r="8" fill={SKIN} />
              <circle cx="43" cy="-98" r="8" fill={SKIN} />
              {outfit === 'starter' ? <Hoodie /> : <Shirt />}
              {outfit === 'blazer' && <Blazer />}
            </g>
          </Pop>

          {/* Head */}
          <rect x="-7" y="-192" width="14" height="16" fill={SKIN} />
          <circle cx="-28" cy="-212" r="6" fill={SKIN} />
          <circle cx="28" cy="-212" r="6" fill={SKIN} />
          <circle cx="0" cy="-214" r="28" fill={SKIN} />
          <path
            d="M-29 -212Q-31 -247 0 -247Q31 -247 29 -212Q25 -230 12 -232Q2 -224 -10 -233Q-22 -229 -29 -212Z"
            fill={HAIR}
          />
          <path d="M-15 -222q5-3 9 0M6 -222q5-3 9 0" stroke={HAIR} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse cx="-10" cy="-211" rx="3" ry="4" fill="#23264a" />
          <ellipse cx="10" cy="-211" rx="3" ry="4" fill="#23264a" />
          <circle cx="-9" cy="-212.5" r="1" fill="#fff" />
          <circle cx="11" cy="-212.5" r="1" fill="#fff" />
          <circle cx="-18" cy="-200" r="5" fill="#ff8f7a" opacity="0.4" />
          <circle cx="18" cy="-200" r="5" fill="#ff8f7a" opacity="0.4" />
          {mouthFor(qol)}

          {has('headphones') && (
            <Pop active={fresh === 'headphones'}>
              <g>
                <path d="M-30 -214Q-33 -256 0 -256Q33 -256 30 -214" stroke="#2b2d5c" strokeWidth="5" fill="none" />
                <rect x="-37" y="-226" width="13" height="24" rx="5" fill="#ff7a59" />
                <rect x="24" y="-226" width="13" height="24" rx="5" fill="#ff7a59" />
              </g>
            </Pop>
          )}
        </g>
      </g>
    </g>
  );
}

function Legs({ outfit }: { outfit: Outfit }) {
  const color = PANTS[outfit];
  return (
    <g>
      <rect x="-23" y="-102" width="20" height="90" rx="6" fill={color} />
      <rect x="3" y="-102" width="20" height="90" rx="6" fill={color} />
      {outfit === 'starter' ? (
        <g>
          <rect x="-23" y="-22" width="20" height="8" rx="3" fill="#6b7385" />
          <rect x="3" y="-22" width="20" height="8" rx="3" fill="#6b7385" />
          <rect x="6" y="-60" width="12" height="11" rx="2" fill="#8d95a8" transform="rotate(-8 12 -55)" />
        </g>
      ) : (
        <path d="M-13 -96V-16M13 -96V-16" stroke="#000" strokeOpacity="0.12" strokeWidth="1.5" />
      )}
    </g>
  );
}

function Shoes({ clean }: { clean: boolean }) {
  if (!clean) {
    // Starter: worn-out shoes.
    return (
      <g>
        <rect x="-32" y="-16" width="30" height="16" rx="6" fill="#8a7d6e" />
        <rect x="2" y="-16" width="30" height="16" rx="6" fill="#8a7d6e" />
        <rect x="-32" y="-4" width="30" height="4" rx="2" fill="#6b6056" />
        <rect x="2" y="-4" width="30" height="4" rx="2" fill="#6b6056" />
        <path d="M-24 -10l4 2M14 -11l5 1" stroke="#6b6056" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <rect x="-33" y="-17" width="31" height="17" rx="7" fill="#fff" stroke="#d5d9e0" />
      <rect x="2" y="-17" width="31" height="17" rx="7" fill="#fff" stroke="#d5d9e0" />
      <rect x="-33" y="-5" width="31" height="5" rx="2.5" fill="#e4e7ec" />
      <rect x="2" y="-5" width="31" height="5" rx="2.5" fill="#e4e7ec" />
      <path d="M-28 -9q8-6 18-2M8 -9q8-6 18-2" stroke="#ff7a59" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Hoodie() {
  return (
    <g>
      <path d="M-18 -182Q0 -170 18 -182Q12 -168 0 -166Q-12 -168 -18 -182Z" fill="#8790a3" />
      <path d={TORSO} fill="#9aa3b5" />
      <path d="M-20 -128H20L26 -102H-26Z" fill="#8790a3" />
      <rect x="-34" y="-102" width="68" height="9" rx="3" fill="#8790a3" />
      <path d="M-6 -174V-152M6 -174V-150" stroke="#f1f1f1" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="14" cy="-142" rx="4.5" ry="3" fill="#7d8597" opacity="0.6" />
    </g>
  );
}

function Shirt() {
  return (
    <g>
      <path d={TORSO} fill="#9ec5f0" />
      <path d="M-14 -180L0 -168L-6 -160Z M14 -180L0 -168L6 -160Z" fill="#d7e8fb" />
      <path d="M0 -168V-104" stroke="#7fa8d6" strokeWidth="1.5" />
      {[-156, -140, -124].map((y) => (
        <circle key={y} cx="0" cy={y} r="1.8" fill="#fff" />
      ))}
      <rect x="-34" y="-104" width="68" height="7" fill="#5a3e2b" />
      <rect x="-5" y="-105" width="10" height="9" rx="2" fill="none" stroke="#d4b45a" strokeWidth="2" />
    </g>
  );
}

function Blazer() {
  return (
    <g>
      <path d="M-36 -170Q-36 -180 -26 -180H-13L-2 -120V-88H-30Q-36 -88 -36 -94Z" fill="#2f3b66" />
      <path d="M36 -170Q36 -180 26 -180H13L2 -120V-88H30Q36 -88 36 -94Z" fill="#2f3b66" />
      <path d="M-13 -180L-22 -166L-7 -138Z M13 -180L22 -166L7 -138Z" fill="#3e4c80" />
      <path d="M-30 -150L-20 -150L-24 -142Z" fill="#ff7a59" />
      <circle cx="-4" cy="-108" r="2.2" fill="#1c2445" />
      <path d="M-30 -118H-14M14 -118H30" stroke="#1c2445" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}
