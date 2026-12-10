import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Upgrade } from './types/game';
import type { Scenario, ScenarioId } from './types/scenario';
import type { EncounterSummary } from './engine/summary';
import type { Difficulty } from './engine/adaptive';
import { difficultyFor, skillProfile } from './engine/adaptive';
import { useGame } from './store/useGame';
import { usePrefs } from './store/prefs';
import { getPurchaseStatus } from './store/rules';
import { computeQol, qolLevel } from './data/qol';
import { getTier, tierIndex } from './data/tiers';
import { LEXICON_INDEX, SCENARIOS_BY_ID } from './data/scenarios';
import { useToasts } from './hooks/useToasts';
import { Header } from './components/layout/Header';
import { DevDock } from './components/layout/DevDock';
import { Welcome } from './components/layout/Welcome';
import { Scene } from './components/scene/Scene';
import { UpgradeShop } from './components/shop/UpgradeShop';
import { QuestBoard } from './components/quests/QuestBoard';
import { CodexPanel } from './components/codex/CodexPanel';
import { ProgressPanel } from './components/progress/ProgressPanel';
import { Segmented } from './components/ui/Segmented';
import { ToastStack } from './components/ui/Toasts';
import { AppBanners } from './components/pwa/AppBanners';
import { useSaveStatus } from './store/persistence';

// Modals are code-split: they load the first time they open.
const EncounterModal = lazy(() => import('./components/encounter/EncounterModal').then((m) => ({ default: m.EncounterModal })));
const ReviewModal = lazy(() => import('./components/review/ReviewModal').then((m) => ({ default: m.ReviewModal })));
const SettingsModal = lazy(() => import('./components/settings/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const PracticeLab = lazy(() => import('./components/practice/PracticeLab').then((m) => ({ default: m.PracticeLab })));
const FreeChat = lazy(() => import('./components/chat/FreeChat').then((m) => ({ default: m.FreeChat })));

type LeftTab = 'quests' | 'progress' | 'codex';
type MobileTab = LeftTab | 'shop';

interface ActiveEncounter {
  id: ScenarioId;
  practice: boolean;
  difficulty: Difficulty;
  /** Changes on "Practice again" so the encounter restarts fresh. */
  run: number;
}

function ModalFallback() {
  return (
    <div className="ui-overlay fixed inset-0 z-50 grid place-items-center bg-ink/40 backdrop-blur-sm" role="status" aria-label="Loading">
      <span className="size-10 animate-spin rounded-full border-4 border-white/40 border-t-white" />
    </div>
  );
}

export default function App() {
  const { state, qol, buyUpgrade, endDay } = useGame();
  const prefs = usePrefs();
  const { toasts, push } = useToasts();
  const [leftTab, setLeftTab] = useState<LeftTab>('quests');
  const [mobileShop, setMobileShop] = useState(false);
  const [encounter, setEncounter] = useState<ActiveEncounter | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const stickyRef = useRef<HTMLElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);

  const codexCount = Object.keys(state.codex.vocabulary).length + Object.keys(state.codex.questions).length;
  const profile = useMemo(() => skillProfile(state.stats.sessions), [state.stats.sessions]);

  /** What the adaptive engine would pick for a scenario right now. */
  const difficultyOf = useCallback(
    (scenario: Scenario) =>
      difficultyFor({
        profile,
        preference: prefs.difficulty,
        playerTier: state.player.tier,
        scenario,
        otherCodexWords: Object.keys(state.codex.vocabulary).filter((id) => LEXICON_INDEX[id]?.scenarioId !== scenario.id).length,
      }),
    [profile, prefs.difficulty, state.player.tier, state.codex.vocabulary],
  );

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

  // Tell the player when progress came back from the backup copy.
  const { restoredFromBackup } = useSaveStatus();
  useEffect(() => {
    if (restoredFromBackup) push({ icon: '💾', title: 'Progress restored', detail: 'Recovered from the backup copy on this device.' });
  }, [restoredFromBackup, push]);

  // Celebrate CEFR tier promotions.
  const prevTier = useRef(state.player.tier);
  useEffect(() => {
    const tier = state.player.tier;
    if (tierIndex(tier) > tierIndex(prevTier.current)) {
      push({ icon: '🎓', title: `Level up! You reached ${tier}`, detail: `${getTier(tier).label} — NPCs and challenges get richer.` });
    }
    prevTier.current = tier;
  }, [state.player.tier, push]);

  // Celebrate daily challenges as they complete.
  const doneChallenges = useRef(new Set(state.daily.challenges.filter((c) => c.done).map((c) => c.id)));
  useEffect(() => {
    for (const c of state.daily.challenges) {
      if (c.done && !doneChallenges.current.has(c.id)) {
        doneChallenges.current.add(c.id);
        push({ icon: '🎯', title: 'Challenge complete!', detail: `${c.label} · +${c.coins} coins · +${c.xp} XP` });
      }
    }
  }, [state.daily.challenges, push]);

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
    setEncounter({
      id,
      practice: state.progress.scenarios[id]?.lastPlayedDay === state.player.day,
      difficulty: difficultyOf(SCENARIOS_BY_ID[id]),
      run: Date.now(),
    });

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

  const closeReview = (result: { coins: number; xp: number } | null) => {
    setReviewOpen(false);
    if (result) push({ icon: '🧠', title: 'Review complete', detail: `+${result.coins} coins · +${result.xp} XP` });
  };

  const closeLab = (earned: { coins: number; xp: number } | null) => {
    setLabOpen(false);
    if (earned) push({ icon: '🎧', title: 'Lab practice complete', detail: `+${earned.coins} coins · +${earned.xp} XP` });
  };

  const closeChat = (earned: { coins: number; xp: number } | null) => {
    setChatOpen(false);
    if (earned) push({ icon: '💬', title: 'Great conversation!', detail: `+${earned.coins} coins · +${earned.xp} XP` });
  };

  const handleEndDay = () => {
    endDay();
    doneChallenges.current.clear();
    push({ icon: '☀️', title: `Good morning! Day ${state.player.day + 1}`, detail: 'New challenges, and full rewards are back.' });
  };

  const activeScenario = encounter ? SCENARIOS_BY_ID[encounter.id] : null;
  const leftLabels: Record<LeftTab, string> = {
    quests: '🗺️ Daily Quests',
    progress: '📈 Road to C2',
    codex: `📖 Codex${codexCount ? ` (${codexCount})` : ''}`,
  };

  return (
    <div className="min-h-dvh">
      <Header onOpenSettings={() => setSettingsOpen(true)} />
      <AppBanners />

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
              { id: 'progress', label: '📈 C2' },
              { id: 'codex', label: '📖 Codex' },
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
              options={(Object.keys(leftLabels) as LeftTab[]).map((id) => ({ id, label: leftLabels[id] }))}
            />
            <div key={leftTab} className="ui-fade">
              {leftTab === 'quests' && (
                <QuestBoard
                  onPlay={play}
                  onEndDay={handleEndDay}
                  onReview={() => setReviewOpen(true)}
                  onLab={() => setLabOpen(true)}
                  onChat={() => setChatOpen(true)}
                  difficultyFor={difficultyOf}
                />
              )}
              {leftTab === 'progress' && <ProgressPanel />}
              {leftTab === 'codex' && <CodexPanel onGoToQuests={() => setLeftTab('quests')} />}
            </div>
          </div>
        </div>
      </main>

      <DevDock />
      <Suspense fallback={<ModalFallback />}>
        {activeScenario && encounter && (
          <EncounterModal
            key={encounter.run}
            scenario={activeScenario}
            practice={encounter.practice}
            difficulty={encounter.difficulty}
            onClose={closeEncounter}
            onReplay={() => setEncounter({ ...encounter, practice: true, run: Date.now() })}
          />
        )}
        {reviewOpen && <ReviewModal onClose={closeReview} />}
        {labOpen && <PracticeLab onClose={closeLab} />}
        {chatOpen && (
          <FreeChat
            onClose={closeChat}
            onOpenSettings={() => {
              setChatOpen(false);
              setSettingsOpen(true);
            }}
          />
        )}
        {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      </Suspense>
      <ToastStack toasts={toasts} />
      {!state.player.name && <Welcome />}
    </div>
  );
}
