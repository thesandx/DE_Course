// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  ASSISTANT_MODELS,
  DEFAULT_MODEL_ID,
  isAssistantModel,
  thinkingTokensFor,
} from '@/lib/assistant/models';

describe('assistant models', () => {
  it('offers the default model', () => {
    expect(isAssistantModel(DEFAULT_MODEL_ID)).toBe(true);
  });

  it('gives thinking room only to a model that needs it', () => {
    expect(thinkingTokensFor('google/gemini-4-hydrogen')).toBe(2_000);
    expect(thinkingTokensFor(DEFAULT_MODEL_ID)).toBe(0);
    expect(thinkingTokensFor('not/a-model')).toBe(0);
  });

  it('keeps every thinking allowance positive', () => {
    for (const model of ASSISTANT_MODELS) {
      expect(model.thinkingTokens ?? 1).toBeGreaterThan(0);
    }
  });
});
