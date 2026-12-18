import { z } from 'zod';

import { isAssistantModel, MAX_PIP_MODELS } from '@/lib/assistant/models';

/**
 * The schemas for the learner's own Pip models. Apart from `models.ts`, so the
 * dropdowns in the browser do not load zod (about 90 KB gzip).
 */

/** One saved model in `learners/{uid}.pipModels`. */
export const assistantModelSchema = z.object({
  id: z.string().max(120).refine(isAssistantModel, 'Not a model Pip can use.'),
  label: z.string().trim().min(1).max(80),
  note: z.string().max(60),
  images: z.boolean(),
});

/** The learner's own dropdown. Empty, or no field, means the built-in list. */
export const pipModelsSchema = z
  .array(assistantModelSchema)
  .max(MAX_PIP_MODELS)
  .refine((models) => new Set(models.map((model) => model.id)).size === models.length, {
    message: 'A model is listed twice.',
  });

/** The body of `PUT /api/profile/pip-models`: the ids the learner ticked, in order. */
export const pipModelChoiceSchema = z.object({
  ids: z
    .array(z.string().max(120).refine(isAssistantModel, 'Not a model Pip can use.'))
    .max(MAX_PIP_MODELS),
});
