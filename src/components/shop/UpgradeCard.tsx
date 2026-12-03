import type { Upgrade } from '../../types/game';
import type { PurchaseStatus } from '../../store/rules';
import { TIER_LABELS, UPGRADES_BY_ID } from '../../data/upgrades';
import { CheckIcon, CoinIcon, LockIcon } from '../ui/icons';

const TINT: Record<Upgrade['category'], string> = {
  style: 'bg-xp-soft',
  space: 'bg-coral-soft',
  lifestyle: 'bg-qol-soft',
};

const TIER_STYLE: Record<Upgrade['tier'], string> = {
  1: 'bg-sand text-muted',
  2: 'bg-xp-soft text-xp-ink',
  3: 'bg-coin-soft text-coin-ink',
};

interface UpgradeCardProps {
  upgrade: Upgrade;
  status: PurchaseStatus;
  coins: number;
  onBuy: () => void;
}

export function UpgradeCard({ upgrade, status, coins, onBuy }: UpgradeCardProps) {
  const owned = status === 'owned';
  const required = upgrade.requires ? UPGRADES_BY_ID[upgrade.requires] : null;

  return (
    <li
      className={`flex gap-3 rounded-2xl border p-3 transition-colors ${
        owned ? 'border-qol/30 bg-qol-soft/40' : 'border-line bg-white'
      }`}
    >
      <div
        className={`grid size-12 shrink-0 place-items-center rounded-xl text-2xl ${TINT[upgrade.category]}`}
        aria-hidden="true"
      >
        {upgrade.icon}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="font-extrabold leading-tight">{upgrade.name}</h3>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-black uppercase tracking-wide ${TIER_STYLE[upgrade.tier]}`}>
            {TIER_LABELS[upgrade.tier]}
          </span>
        </div>
        <p className="mt-0.5 text-sm leading-snug text-muted">{upgrade.description}</p>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-qol-soft px-2 py-0.5 text-xs font-black text-qol-ink">
            +{upgrade.qol} QoL
          </span>

          {owned ? (
            <span className="inline-flex items-center gap-1 text-sm font-black text-qol-ink">
              <CheckIcon /> Owned
            </span>
          ) : status === 'locked' ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-ink/5 px-3 py-2 text-xs font-bold text-muted">
              <LockIcon className="size-3.5" />
              Needs {required?.name}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              {status === 'insufficient' && (
                <span className="text-xs font-bold text-muted">Need {upgrade.price - coins} more</span>
              )}
              <button
                type="button"
                onClick={onBuy}
                disabled={status !== 'available'}
                aria-label={`Buy ${upgrade.name} for ${upgrade.price} coins`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:bg-ink/10 disabled:text-ink/45 disabled:shadow-none disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-xp"
              >
                Buy
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CoinIcon className="size-4" />
                  {upgrade.price}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
