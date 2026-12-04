// Claude API client for the optional AI engine. Loaded lazily, only when the
// player turns AI on, so the offline game never downloads the SDK.
import Anthropic from '@anthropic-ai/sdk';
import type { AiErrorKind } from '../engine/evaluate';
import { AI_REPLY_SCHEMA } from './prompt';
import { CHAT_SCHEMA } from './chat';
import { modelInfo, type AiModelId } from './models';

/** A reply the game can't use (refusal or truncated output). */
export class UnusableReplyError extends Error {
  constructor(readonly kind: 'refusal' | 'invalid') {
    super(kind);
  }
}

const clients = new Map<string, Anthropic>();

function clientFor(apiKey: string): Anthropic {
  let client = clients.get(apiKey);
  if (!client) {
    client = new Anthropic({
      apiKey,
      // The key is the player's own, pasted into their own browser; it is sent only to api.anthropic.com.
      dangerouslyAllowBrowser: true,
      timeout: 30_000,
      maxRetries: 1,
    });
    clients.set(apiKey, client);
  }
  return client;
}

interface TurnCall {
  apiKey: string;
  model: AiModelId;
  system: string;
  prompt: string;
  signal?: AbortSignal;
}

type Schema = typeof AI_REPLY_SCHEMA | typeof CHAT_SCHEMA;

/** Returns the JSON text of the model's structured reply. */
export function requestTurn({ apiKey, model, system, prompt, signal }: TurnCall): Promise<string> {
  return requestJson({ apiKey, model, system, messages: [{ role: 'user', content: prompt }], schema: AI_REPLY_SCHEMA, signal });
}

interface ChatCall {
  apiKey: string;
  model: AiModelId;
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  signal?: AbortSignal;
}

/** One reply from a free-conversation partner (multi-turn history). */
export function requestChat({ apiKey, model, system, messages, signal }: ChatCall): Promise<string> {
  return requestJson({ apiKey, model, system, messages, schema: CHAT_SCHEMA, signal });
}

async function requestJson({
  apiKey,
  model,
  system,
  messages,
  schema,
  signal,
}: ChatCall & { schema: Schema }): Promise<string> {
  const client = clientFor(apiKey);
  const base = {
    model,
    max_tokens: 16000,
    system,
    messages,
    // Short conversational turns: low effort keeps replies fast.
    output_config: { effort: 'low' as const, format: { type: 'json_schema' as const, schema } },
  };

  // Opus/Sonnet: a declined request is re-run server-side on the recommended fallback model.
  const response = modelInfo(model).fallbacks
    ? await client.beta.messages.create(
        { ...base, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' },
        { signal },
      )
    : await client.messages.create(base, { signal });

  if (response.stop_reason === 'refusal') throw new UnusableReplyError('refusal');
  if (response.stop_reason === 'max_tokens') throw new UnusableReplyError('invalid');

  let text = '';
  for (const block of response.content) {
    if (block.type === 'text') text += block.text;
  }
  if (!text) throw new UnusableReplyError('invalid');
  return text;
}

/** Most specific first: subclasses before their parents. */
export function classifyError(err: unknown): AiErrorKind {
  if (err instanceof UnusableReplyError) return err.kind;
  if (err instanceof Anthropic.AuthenticationError) return 'auth';
  if (err instanceof Anthropic.PermissionDeniedError || err instanceof Anthropic.NotFoundError) return 'permission';
  if (err instanceof Anthropic.RateLimitError) return 'rate';
  if (err instanceof Anthropic.APIConnectionTimeoutError) return 'timeout';
  if (err instanceof Anthropic.APIConnectionError) return 'network';
  return 'other';
}

export const isAbort = (err: unknown) => err instanceof Anthropic.APIUserAbortError;

/** A tiny real request used by "Test connection" in Settings. */
export async function testConnection(apiKey: string, model: AiModelId, signal?: AbortSignal): Promise<AiErrorKind | null> {
  try {
    const response = await clientFor(apiKey).messages.create(
      {
        model,
        max_tokens: 1024,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: 'Reply with the single word: ready' }],
      },
      { signal },
    );
    return response.stop_reason === 'refusal' ? 'refusal' : null;
  } catch (err) {
    return classifyError(err);
  }
}
