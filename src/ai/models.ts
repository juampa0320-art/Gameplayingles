/** Claude models offered in Settings. Opus 5.5 is the default. */
export const AI_MODELS = [
  {
    id: 'claude-opus-5-5',
    label: 'Claude Opus 5.5',
    note: 'Most natural characters and the sharpest feedback (default).',
    fallbacks: true,
  },
  {
    id: 'claude-sonnet-5-5',
    label: 'Claude Sonnet 5.5',
    note: 'Faster replies at a lower cost.',
    fallbacks: true,
  },
  {
    id: 'claude-haiku-5-5',
    label: 'Claude Haiku 5.5',
    note: 'Fastest and cheapest.',
    fallbacks: false,
  },
] as const;

export type AiModelId = (typeof AI_MODELS)[number]['id'];
export const DEFAULT_AI_MODEL: AiModelId = 'claude-opus-5-5';

export const modelInfo = (id: AiModelId) => AI_MODELS.find((m) => m.id === id) ?? AI_MODELS[0];
