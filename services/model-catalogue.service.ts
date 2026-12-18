import 'server-only';

import { ASSISTANT_MODELS, type AssistantModel, isAssistantModel } from '@/lib/assistant/models';
import { logger } from '@/lib/logger';

/**
 * OpenRouter's live model catalogue, for the profile's Pip model picker and
 * for the server's check on every model call.
 *
 * The catalogue is public (`GET /api/v1/models` needs no key). It is fetched
 * on demand and kept for `CACHE_MS`, so a burst of questions makes one call.
 * The picker's "Fetch latest" asks for a fresh copy, so a model launched an
 * hour ago shows at once.
 *
 * ## What the picker lists
 *
 * Chat models of the `PICKER_PROVIDERS` (DeepSeek, Anthropic, OpenAI), plus
 * the built-in models. Left out:
 *
 *   - variants with a `:` suffix (`:batch`, `:tee`, `:free`), which are the
 *     same model on another lane, and `batch` does not stream;
 *   - models that do not take and return text (audio, image makers);
 *   - models above `MAX_OUTPUT_USD_PER_MILLION`. Every signed-in learner can
 *     ask Pip, and the owner pays. The cap keeps the "pro" tiers ($150+ per
 *     million output tokens) out of reach of a crafted request.
 */

const CATALOGUE_URL = 'https://openrouter.ai/api/v1/models';

/** The catalogue is about 500 KB; a slow answer must not hold a question. */
const FETCH_TIMEOUT_MS = 10_000;

/** How long a fetched catalogue is used before it is fetched again. */
export const CACHE_MS = 10 * 60_000;

/** The most a picked model may cost, in US dollars per million output tokens. */
export const MAX_OUTPUT_USD_PER_MILLION = 60;

/** A model released within this many days is marked "new" in the picker. */
const NEW_DAYS = 30;

export interface CatalogueModel extends AssistantModel {
  /** `deepseek`, `anthropic`, `openai`, or a built-in model's provider. */
  provider: string;
  /** US dollars per million input tokens. */
  inputPrice: number;
  /** US dollars per million output tokens. */
  outputPrice: number;
  /** When OpenRouter added it, as an ISO date (`YYYY-MM-DD`). */
  added: string;
  /** True when OpenRouter added it in the last 30 days. */
  isNew: boolean;
}

export class CatalogueUnavailableError extends Error {
  constructor(detail: string) {
    super(detail);
    this.name = 'CatalogueUnavailableError';
  }
}

let cache: { at: number; models: CatalogueModel[] } | null = null;

/** Forgets the cached catalogue. For tests. */
export function resetCatalogueCache(): void {
  cache = null;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

function perMillion(value: unknown): number | null {
  const price = typeof value === 'string' ? Number(value) : NaN;
  // OpenRouter uses -1 for "varies" on router models; those are not picked.
  return Number.isFinite(price) && price >= 0 ? Math.round(price * 1e6 * 1000) / 1000 : null;
}

function formatPrice(usd: number): string {
  return usd >= 1
    ? `$${usd.toFixed(usd >= 10 ? 0 : 2).replace(/\.00$/, '')}`
    : `$${usd.toFixed(2)}`;
}

/** The picker's note: price in and out, per million tokens. */
export function priceNote(inputPrice: number, outputPrice: number): string {
  return `${formatPrice(inputPrice)} in · ${formatPrice(outputPrice)} out per M`;
}

/** The provider's prefix stripped from OpenRouter's name, such as "Anthropic: Claude Opus 5.5". */
function shortName(name: string): string {
  const colon = name.indexOf(': ');
  return (colon === -1 ? name : name.slice(colon + 2)).trim().slice(0, 80);
}

/**
 * One entry of OpenRouter's `data` array as a picker model, or null when the
 * picker leaves it out. Pure, so the rules are tested without the network.
 */
export function toCatalogueModel(entry: unknown, now: number): CatalogueModel | null {
  if (typeof entry !== 'object' || entry === null) return null;
  const record = entry as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id : '';
  const builtIn = ASSISTANT_MODELS.find((model) => model.id === id);
  if (id.includes(':') || !isAssistantModel(id)) return null;

  const architecture =
    typeof record.architecture === 'object' && record.architecture !== null
      ? (record.architecture as Record<string, unknown>)
      : {};
  const input = stringList(architecture.input_modalities);
  const output = stringList(architecture.output_modalities);
  if (!input.includes('text') || (output.length > 0 && !output.includes('text'))) return null;

  const pricing =
    typeof record.pricing === 'object' && record.pricing !== null
      ? (record.pricing as Record<string, unknown>)
      : {};
  const inputPrice = perMillion(pricing.prompt);
  const outputPrice = perMillion(pricing.completion);
  if (inputPrice === null || outputPrice === null) return null;
  if (outputPrice > MAX_OUTPUT_USD_PER_MILLION) return null;

  const created = typeof record.created === 'number' ? record.created * 1000 : 0;
  const name = typeof record.name === 'string' ? shortName(record.name) : '';
  return {
    id,
    label: builtIn?.label ?? (name === '' ? id : name),
    note: priceNote(inputPrice, outputPrice),
    images: input.includes('image'),
    provider: id.slice(0, id.indexOf('/')),
    inputPrice,
    outputPrice,
    added: new Date(created).toISOString().slice(0, 10),
    isNew: created > 0 && now - created < NEW_DAYS * 86_400_000,
  };
}

/** The picker's models from OpenRouter's answer, newest first. */
export function parseCatalogue(body: unknown, now: number): CatalogueModel[] {
  const data =
    typeof body === 'object' && body !== null && 'data' in body && Array.isArray(body.data)
      ? (body.data as unknown[])
      : null;
  if (data === null) throw new CatalogueUnavailableError('OpenRouter models answer had no data');
  return data
    .map((entry) => toCatalogueModel(entry, now))
    .filter((model): model is CatalogueModel => model !== null)
    .sort((a, b) => b.added.localeCompare(a.added) || a.id.localeCompare(b.id));
}

/**
 * The picker's models. Uses the cached copy unless `fresh`, or unless it is
 * older than `CACHE_MS`. Throws `CatalogueUnavailableError` when OpenRouter
 * cannot be reached and no copy is cached.
 */
export async function listCatalogue(options: { fresh?: boolean } = {}): Promise<CatalogueModel[]> {
  const now = Date.now();
  if (options.fresh !== true && cache !== null && now - cache.at < CACHE_MS) return cache.models;

  let response: Response;
  try {
    response = await fetch(CATALOGUE_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: 'no-store',
    });
  } catch (error) {
    if (cache !== null) return cache.models;
    throw new CatalogueUnavailableError(
      `OpenRouter models request failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!response.ok) {
    if (cache !== null) return cache.models;
    throw new CatalogueUnavailableError(`OpenRouter models answered ${response.status}`);
  }
  const models = parseCatalogue(await response.json().catch(() => null), now);
  cache = { at: now, models };
  return models;
}

/**
 * The catalogue entry for `id`, or null when Pip may not use it: not in the
 * catalogue, a left-out variant, or above the price cap.
 *
 * When the catalogue cannot be reached, a built-in model still passes (as a
 * catalogue-like entry), so the default dropdown keeps working through an
 * OpenRouter blip; any other model fails closed.
 */
export async function findCatalogueModel(id: string): Promise<AssistantModel | null> {
  try {
    const models = await listCatalogue();
    return models.find((model) => model.id === id) ?? null;
  } catch (error) {
    logger.warn('The model catalogue is unavailable; only built-in models pass', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return ASSISTANT_MODELS.find((model) => model.id === id) ?? null;
  }
}
