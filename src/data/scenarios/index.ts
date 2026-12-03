import type { Scenario, ScenarioId } from '../../types/scenario';
import { cornerStore } from './cornerStore';
import { airportImmigration } from './airportImmigration';
import { apartmentNegotiation } from './apartmentNegotiation';
import { networkingCurveball } from './networkingCurveball';

/** Ordered from easiest to hardest. Add new scenarios here. */
export const SCENARIOS: readonly Scenario[] = [cornerStore, airportImmigration, apartmentNegotiation, networkingCurveball];

export const SCENARIOS_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s])) as Record<ScenarioId, Scenario>;

export const isScenarioId = (value: unknown): value is ScenarioId =>
  typeof value === 'string' && value in SCENARIOS_BY_ID;

/** Every lexicon item across scenarios, for spotting Codex reuse and building reviews. */
export const LEXICON_INDEX = Object.fromEntries(
  SCENARIOS.flatMap((s) => s.lexicon.map((seed) => [seed.id, { seed, scenarioId: s.id }])),
) as Record<string, { seed: Scenario['lexicon'][number]; scenarioId: ScenarioId }>;

export const PATTERN_INDEX = Object.fromEntries(
  SCENARIOS.flatMap((s) => s.patterns.map((seed) => [seed.id, { seed, scenarioId: s.id }])),
) as Record<string, { seed: Scenario['patterns'][number]; scenarioId: ScenarioId }>;
