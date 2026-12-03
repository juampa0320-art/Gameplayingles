import { useState } from 'react';
import type { Upgrade, UpgradeCategory } from '../../types/game';
import { useGame } from '../../store/useGame';
import { getPurchaseStatus } from '../../store/rules';
import { CATEGORIES, UPGRADES } from '../../data/upgrades';
import { CoinIcon } from '../ui/icons';
import { UpgradeCard } from './UpgradeCard';

export function UpgradeShop({ onBuy }: { onBuy: (upgrade: Upgrade) => void }) {
  const { state } = useGame();
  const [tab, setTab] = useState<UpgradeCategory>('style');
  const { owned } = state.inventory;
  const { coins } = state.player;
  const items = UPGRADES.filter((u) => u.category === tab);

  return (
    <section aria-labelledby="shop-title" className="rounded-3xl border border-line bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="shop-title" className="text-lg font-black leading-tight">
            Upgrade Shop
          </h2>
          <p className="text-sm text-muted">Spend coins, upgrade your life.</p>
        </div>
        <div className="text-right">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-coin-soft px-3 py-1 text-sm font-black text-coin-ink">
            <CoinIcon />
            <span key={coins} className="ui-bump tabular-nums">
              {coins}
            </span>
          </p>
          <p className="mt-1 text-xs font-bold text-muted">
            {owned.length}/{UPGRADES.length} owned
          </p>
        </div>
      </div>

      <div role="tablist" aria-label="Upgrade categories" className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-sand p-1">
        {CATEGORIES.map((c) => {
          const inCategory = UPGRADES.filter((u) => u.category === c.id);
          const ownedCount = inCategory.filter((u) => owned.includes(u.id)).length;
          const selected = tab === c.id;
          return (
            <button
              key={c.id}
              id={`tab-${c.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="shop-panel"
              title={c.label}
              onClick={() => setTab(c.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-sm font-black transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-xp ${
                selected ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true">{c.icon}</span>
                <span className="sm:hidden lg:inline">{c.short}</span>
                <span className="hidden sm:inline lg:hidden">{c.label}</span>
              </span>
              <span className="text-[11px] font-bold text-muted tabular-nums">
                {ownedCount}/{inCategory.length}
              </span>
            </button>
          );
        })}
      </div>

      <ul id="shop-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-3 space-y-2.5">
        {items.map((u) => (
          <UpgradeCard
            key={u.id}
            upgrade={u}
            status={getPurchaseStatus(state, u)}
            coins={coins}
            onBuy={() => onBuy(u)}
          />
        ))}
      </ul>
    </section>
  );
}
