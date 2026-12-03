import { useCallback, useEffect, useRef } from 'react';
import type { Upgrade } from './types/game';
import { useGame } from './store/useGame';
import { getPurchaseStatus } from './store/rules';
import { computeQol, qolLevel } from './data/qol';
import { getTier, tierIndex } from './data/tiers';
import { useToasts } from './hooks/useToasts';
import { Header } from './components/layout/Header';
import { DevDock } from './components/layout/DevDock';
import { Welcome } from './components/layout/Welcome';
import { Scene } from './components/scene/Scene';
import { UpgradeShop } from './components/shop/UpgradeShop';
import { QuestBoard } from './components/quests/QuestBoard';
import { ToastStack } from './components/ui/Toasts';

export default function App() {
  const { state, qol, buyUpgrade } = useGame();
  const { toasts, push } = useToasts();

  const handleBuy = useCallback(
    (upgrade: Upgrade) => {
      if (getPurchaseStatus(state, upgrade) !== 'available') return;
      buyUpgrade(upgrade.id);

      const before = qolLevel(qol);
      const after = qolLevel(computeQol([...state.inventory.owned, upgrade.id]));
      push({
        icon: upgrade.icon,
        title: `${upgrade.name} unlocked!`,
        detail:
          after.label !== before.label
            ? `+${upgrade.qol} QoL · You're now “${after.label}”`
            : `+${upgrade.qol} Quality of Life`,
      });
    },
    [state, qol, buyUpgrade, push],
  );

  // Celebrate CEFR tier promotions.
  const prevTier = useRef(state.player.tier);
  useEffect(() => {
    const tier = state.player.tier;
    if (tierIndex(tier) > tierIndex(prevTier.current)) {
      push({ icon: '🎓', title: `Level up! You reached ${tier}`, detail: getTier(tier).label });
    }
    prevTier.current = tier;
  }, [state.player.tier, push]);

  return (
    <div className="min-h-dvh">
      <Header />

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 pb-28 pt-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-6">
        <section
          aria-label="Your home"
          className="z-20 -mx-4 bg-cream/95 px-4 pb-1 pt-1 backdrop-blur tall-mobile:sticky tall-mobile:top-0 lg:col-start-1 lg:row-start-1 lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
        >
          <Scene />
        </section>

        <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <UpgradeShop onBuy={handleBuy} />
        </aside>

        <div className="lg:col-start-1 lg:row-start-2">
          <QuestBoard />
        </div>
      </main>

      <DevDock />
      <ToastStack toasts={toasts} />
      {!state.player.name && <Welcome />}
    </div>
  );
}
