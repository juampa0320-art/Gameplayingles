import { useCallback, useEffect, useRef, useState } from 'react';
import type { Upgrade } from './types/game';
import type { ScenarioId } from './types/scenario';
import type { EncounterSummary } from './engine/summary';
import { useGame } from './store/useGame';
import { getPurchaseStatus } from './store/rules';
import { computeQol, qolLevel } from './data/qol';
import { getTier, tierIndex } from './data/tiers';
import { SCENARIOS_BY_ID } from './data/scenarios';
import { useToasts } from './hooks/useToasts';
import { Header } from './components/layout/Header';
import { DevDock } from './components/layout/DevDock';
import { Welcome } from './components/layout/Welcome';
import { Scene } from './components/scene/Scene';
import { UpgradeShop } from './components/shop/UpgradeShop';
import { QuestBoard } from './components/quests/QuestBoard';
import { CodexPanel } from './components/codex/CodexPanel';
import { EncounterModal } from './components/encounter/EncounterModal';
import { Segmented } from './components/ui/Segmented';
import { ToastStack } from './components/ui/Toasts';

type LeftTab = 'quests' | 'codex';
type MobileTab = LeftTab | 'shop';

interface ActiveEncounter {
  id: ScenarioId;
  practice: boolean;
  /** Changes on "Practice again" so the encounter restarts fresh. */
  run: number;
}

export default function App() {
  const { state, qol, buyUpgrade, endDay } = useGame();
  const { toasts, push } = useToasts();
  const [leftTab, setLeftTab] = useState<LeftTab>('quests');
  const [mobileShop, setMobileShop] = useState(false);
  const [encounter, setEncounter] = useState<ActiveEncounter | null>(null);
  const stickyRef = useRef<HTMLElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);

  const codexCount = Object.keys(state.codex.vocabulary).length + Object.keys(state.codex.questions).length;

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

  /** On phones, switching tabs keeps the new panel's top in view below the pinned scene. */
  const showMobileTab = (tab: MobileTab) => {
    setMobileShop(tab === 'shop');
    if (tab !== 'shop') setLeftTab(tab);
    const panels = panelsRef.current;
    if (!panels) return;
    const offset = (stickyRef.current?.offsetHeight ?? 0) + 8;
    const top = panels.getBoundingClientRect().top + window.scrollY - offset;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  };

  const play = (id: ScenarioId) =>
    setEncounter({ id, practice: state.progress.scenarios[id]?.lastPlayedDay === state.player.day, run: Date.now() });

  const closeEncounter = (summary: EncounterSummary | null) => {
    setEncounter(null);
    if (!summary) return;
    push({
      icon: '🪙',
      title: `+${summary.reward.coins} coins · +${summary.reward.xp} XP`,
      detail: 'Spend your coins in the Upgrade Shop!',
    });
    showMobileTab('shop');
  };

  const handleEndDay = () => {
    endDay();
    push({ icon: '☀️', title: `Good morning! Day ${state.player.day + 1}`, detail: 'Fresh quests — full rewards are back.' });
  };

  const activeScenario = encounter ? SCENARIOS_BY_ID[encounter.id] : null;

  return (
    <div className="min-h-dvh">
      <Header />

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 pb-28 pt-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-6">
        <section
          ref={stickyRef}
          aria-label="Your home"
          className="z-20 -mx-4 bg-cream/95 px-4 pb-2 pt-1 backdrop-blur tall-mobile:sticky tall-mobile:top-0 lg:col-start-1 lg:row-start-1 lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
        >
          <Scene />
          <Segmented
            label="Sections"
            className="mt-2 lg:hidden"
            value={mobileShop ? 'shop' : leftTab}
            onChange={showMobileTab}
            options={[
              { id: 'quests', label: '🗺️ Quests' },
              { id: 'shop', label: '🛍️ Shop' },
              { id: 'codex', label: `📖 Codex${codexCount ? ` (${codexCount})` : ''}` },
            ]}
          />
        </section>

        <aside
          className={`lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start ${mobileShop ? '' : 'max-lg:hidden'}`}
        >
          <UpgradeShop onBuy={handleBuy} />
        </aside>

        <div ref={panelsRef} className={`lg:col-start-1 lg:row-start-2 ${mobileShop ? 'max-lg:hidden' : ''}`}>
          <div className="rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-5">
            <Segmented
              label="Panels"
              className="mb-4 hidden lg:flex"
              value={leftTab}
              onChange={setLeftTab}
              options={[
                { id: 'quests', label: '🗺️ Daily Quests' },
                { id: 'codex', label: `📖 Lexicon & Question Codex${codexCount ? ` (${codexCount})` : ''}` },
              ]}
            />
            {leftTab === 'quests' ? (
              <QuestBoard onPlay={play} onEndDay={handleEndDay} />
            ) : (
              <CodexPanel onGoToQuests={() => setLeftTab('quests')} />
            )}
          </div>
        </div>
      </main>

      <DevDock />
      {activeScenario && encounter && (
        <EncounterModal
          key={encounter.run}
          scenario={activeScenario}
          practice={encounter.practice}
          onClose={closeEncounter}
          onReplay={() => setEncounter({ ...encounter, practice: true, run: Date.now() })}
        />
      )}
      <ToastStack toasts={toasts} />
      {!state.player.name && <Welcome />}
    </div>
  );
}
