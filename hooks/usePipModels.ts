'use client';

import { createContext, useContext } from 'react';

import { ASSISTANT_MODELS, type AssistantModel } from '@/lib/assistant/models';

/**
 * The models in the learner's Pip dropdown. `AppShell` provides the learner's
 * own list through `PipModelsProvider`; outside it, the built-in list.
 */
export const PipModelsContext = createContext<readonly AssistantModel[]>(ASSISTANT_MODELS);

export function usePipModels(): readonly AssistantModel[] {
  return useContext(PipModelsContext);
}
