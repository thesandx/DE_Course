'use client';

import { PipModelsContext } from '@/hooks/usePipModels';
import { type AssistantModel, dropdownModels } from '@/lib/assistant/models';

export interface PipModelsProviderProps {
  /** The learner's saved models. Absent or empty means the built-in list. */
  models?: readonly AssistantModel[] | undefined;
  children: React.ReactNode;
}

/**
 * Hands the learner's Pip models to every dropdown under it: the doubt
 * helper, the notes formatter. The list arrives from the server with the
 * page, from `learners/{uid}`, so it needs no request of its own.
 */
export function PipModelsProvider({ models, children }: PipModelsProviderProps) {
  return <PipModelsContext value={dropdownModels(models)}>{children}</PipModelsContext>;
}
