/**
 * The models Pip offers in its dropdown.
 *
 * Two layers:
 *
 *   - `ASSISTANT_MODELS`, the built-in list. A learner who has not picked
 *     their own models sees it. The owner chose these four.
 *   - The learner's own list, chosen on the profile page from OpenRouter's
 *     live catalogue of DeepSeek, Claude and OpenAI models
 *     (`services/model-catalogue.service.ts`). It is saved in
 *     `learners/{uid}` and replaces the built-in list in every dropdown.
 *
 * The server still refuses an unknown or very expensive model, so a crafted
 * request cannot pick a model that costs fifty times more. The shape check
 * here is the first gate; the catalogue check on the server is the real one.
 *
 * Pure and free of server imports, so the dropdowns in the browser read it too.
 * The zod schemas live in `model-schema.ts`, so the dropdowns do not ship zod.
 */

export interface AssistantModel {
  /** The OpenRouter model id, such as `anthropic/claude-opus-5.5`. */
  id: string;
  /** The name in the dropdown. */
  label: string;
  /** A short note on when to pick it, or its price. */
  note: string;
  /**
   * True when the model reads images. The panel shows the photo button only
   * then, and the server refuses images for a model without it. Taken from
   * `architecture.input_modalities` in OpenRouter's model list.
   */
  images: boolean;
}

/** The ids are OpenRouter's, checked against https://openrouter.ai/api/v1/models on 2026-12-18. */
export const ASSISTANT_MODELS: readonly AssistantModel[] = [
  { id: 'openai/gpt-6.2-sol', label: 'GPT-6.2 Sol', note: 'balanced', images: true },
  {
    id: 'anthropic/claude-opus-5.5',
    label: 'Claude Opus 5.5',
    note: 'deepest, slower',
    images: true,
  },
  { id: 'google/gemini-4-neon', label: 'Gemini 4 Neon', note: 'newest Gemini', images: true },
  {
    id: 'deepseek/deepseek-v4.1-flash-1214',
    label: 'DeepSeek V4.1 Flash 1214',
    note: 'cheapest',
    images: true,
  },
];

/**
 * The first choice for a new learner: the cheapest model, so a learner can ask freely.
 * A learner whose remembered model left the list also falls back to it.
 */
export const DEFAULT_MODEL_ID = 'deepseek/deepseek-v4.1-flash-1214';

/** The OpenRouter providers the profile's model picker lists. */
export const PICKER_PROVIDERS = ['deepseek', 'anthropic', 'openai'] as const;

/** The most models a learner can put in their dropdown. Keeps the dropdown short. */
export const MAX_PIP_MODELS = 12;

const MODEL_ID_SHAPE = /^[a-z0-9-]+\/[a-z0-9][a-z0-9._-]{0,99}$/;

/**
 * True when `id` is a model Pip may be asked to use: a built-in model, or a
 * model id of a picker provider. The server then checks the live catalogue.
 */
export function isAssistantModel(id: string): boolean {
  if (ASSISTANT_MODELS.some((model) => model.id === id)) return true;
  if (!MODEL_ID_SHAPE.test(id)) return false;
  const provider = id.slice(0, id.indexOf('/'));
  return (PICKER_PROVIDERS as readonly string[]).includes(provider);
}

/** True when the model, in `models`, can read the images a learner attaches. */
export function modelReadsImages(
  id: string,
  models: readonly AssistantModel[] = ASSISTANT_MODELS,
): boolean {
  return models.some((model) => model.id === id && model.images);
}

/** The models in the learner's dropdown: their own list, or the built-in one. */
export function dropdownModels(
  saved: readonly AssistantModel[] | undefined,
): readonly AssistantModel[] {
  return saved !== undefined && saved.length > 0 ? saved : ASSISTANT_MODELS;
}

/**
 * The model to start on: the remembered one when it is still in the dropdown,
 * else the default when it is there, else the dropdown's first model.
 */
export function startingModel(
  remembered: string | null,
  models: readonly AssistantModel[],
): string {
  if (remembered !== null && models.some((model) => model.id === remembered)) return remembered;
  if (models.some((model) => model.id === DEFAULT_MODEL_ID)) return DEFAULT_MODEL_ID;
  return models[0]?.id ?? DEFAULT_MODEL_ID;
}

/** Where the browser remembers the learner's model. The doubt helper and the notes formatter share it. */
export const MODEL_STORAGE_KEY = 'loop-ready-assistant-model';
