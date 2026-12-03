import { useEffect, useState } from 'react';
import type { UpgradeId } from '../../types/game';
import { useGame } from '../../store/useGame';
import { qolLevel } from '../../data/qol';
import { UPGRADES_BY_ID } from '../../data/upgrades';
import { CoinIcon, SparkIcon } from '../ui/icons';
import { SceneDefs } from './SceneDefs';
import { RoomLighting, RoomShell } from './Room';
import { WindowView } from './WindowView';
import { Kitchen } from './Kitchen';
import { Bed, Bookshelf, Desk, Rug } from './Furniture';
import { Bike, Plants, Suitcase, WallArt } from './Decor';
import { Character } from './Character';
import { Sparkles } from './Sparkles';

type Fresh = { id: UpgradeId; n: number } | null;
const FRESH_MS = 1600;

/**
 * Detects the upgrade that was just bought. State is adjusted during
 * render (not in an effect) so the new item never flashes in un-animated.
 */
function useFreshUpgrade(owned: readonly UpgradeId[]): Fresh {
  const [prevOwned, setPrevOwned] = useState(owned);
  const [fresh, setFresh] = useState<Fresh>(null);

  if (owned !== prevOwned) {
    setPrevOwned(owned);
    const added = owned.find((id) => !prevOwned.includes(id));
    setFresh(added ? { id: added, n: (fresh?.n ?? 0) + 1 } : null);
  }

  useEffect(() => {
    if (!fresh) return;
    const t = window.setTimeout(() => setFresh(null), FRESH_MS);
    return () => window.clearTimeout(t);
  }, [fresh]);

  return fresh;
}

export function Scene() {
  const { state, qol } = useGame();
  const { owned } = state.inventory;
  const { name, coins, day } = state.player;
  const fresh = useFreshUpgrade(owned);
  const level = qolLevel(qol);

  const has = (id: UpgradeId) => owned.includes(id);
  const layer = (id: UpgradeId) => ({ owned: has(id), fresh: fresh?.id === id });

  const ownedNames = owned.map((id) => UPGRADES_BY_ID[id].name);
  const description = ownedNames.length
    ? `Owned upgrades: ${ownedNames.join(', ')}.`
    : 'A small, bare studio with a mattress on the floor and a window facing a brick wall.';

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
        <svg viewBox="0 0 960 540" role="img" aria-labelledby="scene-title scene-desc" className="block h-auto w-full">
          <title id="scene-title">{`${name || 'Your'}'s ${level.home}`}</title>
          <desc id="scene-desc">{description}</desc>
          <SceneDefs />

          {/* Back to front */}
          <RoomShell qol={qol} day={day} />
          <WindowView {...layer('balcony')} />
          <Kitchen {...layer('espresso')} />
          <Bookshelf {...layer('bookshelf')} />
          <WallArt {...layer('travelKit')} />
          <Desk {...layer('workstation')} />
          <Bed {...layer('cozyBed')} />
          <Plants {...layer('plants')} />
          <Rug {...layer('cozyBed')} />
          <Suitcase {...layer('travelKit')} />
          <Bike {...layer('bike')} />
          <Character has={has} fresh={fresh?.id ?? null} hopKey={fresh?.n ?? null} qol={qol} />

          <RoomLighting qol={qol} />
          {fresh && <Sparkles id={fresh.id} burst={fresh.n} />}
        </svg>

        {/* Compact HUD — the header holds these on large screens. */}
        <div className="pointer-events-none absolute left-2 top-2 flex gap-1.5 lg:hidden">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-black shadow-sm">
            <CoinIcon className="size-3.5" />
            <span key={coins} className="ui-bump tabular-nums">
              {coins}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-black text-qol-ink shadow-sm">
            <SparkIcon className="size-3.5" />
            QoL {qol}
          </span>
        </div>
        <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-ink/80 px-2.5 py-0.5 text-xs font-extrabold text-white sm:right-3 sm:top-3 sm:text-sm">
          {level.home}
        </span>
      </div>

      <p className="mt-2 hidden px-1 text-sm text-muted lg:block">
        <span className="font-extrabold text-ink">{level.label}.</span> {level.mood}
      </p>
    </div>
  );
}
