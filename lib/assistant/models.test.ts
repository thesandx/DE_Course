import { describe, expect, it } from 'vitest';

import { pipModelChoiceSchema, pipModelsSchema } from './model-schema';
import {
  ASSISTANT_MODELS,
  DEFAULT_MODEL_ID,
  dropdownModels,
  isAssistantModel,
  modelReadsImages,
  startingModel,
} from './models';

const SONNET = {
  id: 'anthropic/claude-sonnet-5.5',
  label: 'Claude Sonnet 5.5',
  note: '$2 in · $10 out per M',
  images: true,
};

describe('isAssistantModel', () => {
  it('passes built-in models and picker provider ids, nothing else', () => {
    expect(isAssistantModel('google/gemini-4-neon')).toBe(true);
    expect(isAssistantModel('deepseek/deepseek-v4.1-flash-1214')).toBe(true);
    expect(isAssistantModel('openai/gpt-6.3-astra')).toBe(true);
    for (const id of ['google/gemini-4-carbon', 'x-ai/grok-5', 'openai', '', 'openai/a b']) {
      expect(isAssistantModel(id)).toBe(false);
    }
  });
});

describe('the default', () => {
  it('is DeepSeek V4.1 Flash 1214, in the built-in list', () => {
    expect(DEFAULT_MODEL_ID).toBe('deepseek/deepseek-v4.1-flash-1214');
    expect(ASSISTANT_MODELS.some((model) => model.id === DEFAULT_MODEL_ID)).toBe(true);
  });
});

describe('dropdownModels and startingModel', () => {
  it("uses the learner's list when there is one", () => {
    expect(dropdownModels(undefined)).toBe(ASSISTANT_MODELS);
    expect(dropdownModels([])).toBe(ASSISTANT_MODELS);
    expect(dropdownModels([SONNET])).toEqual([SONNET]);
  });

  it('keeps a remembered model only while it is in the list', () => {
    expect(startingModel('google/gemini-4-neon', ASSISTANT_MODELS)).toBe('google/gemini-4-neon');
    expect(startingModel('deepseek/deepseek-v4.1-flash', ASSISTANT_MODELS)).toBe(DEFAULT_MODEL_ID);
    expect(startingModel('google/gemini-4-neon', [SONNET])).toBe(SONNET.id);
    expect(startingModel(null, [])).toBe(DEFAULT_MODEL_ID);
  });

  it('reads the image flag from the given list', () => {
    expect(modelReadsImages(SONNET.id, [SONNET])).toBe(true);
    expect(modelReadsImages(SONNET.id)).toBe(false);
  });
});

describe('the schemas', () => {
  it('accepts up to twelve distinct models and refuses a repeat', () => {
    expect(pipModelsSchema.safeParse([]).success).toBe(true);
    expect(pipModelsSchema.safeParse([SONNET]).success).toBe(true);
    expect(pipModelsSchema.safeParse([SONNET, SONNET]).success).toBe(false);
    const many = Array.from({ length: 13 }, (_, index) => ({ ...SONNET, id: `openai/m${index}` }));
    expect(pipModelsSchema.safeParse(many).success).toBe(false);
  });

  it('refuses a choice of another provider', () => {
    expect(pipModelChoiceSchema.safeParse({ ids: [SONNET.id] }).success).toBe(true);
    expect(pipModelChoiceSchema.safeParse({ ids: ['x-ai/grok-5'] }).success).toBe(false);
  });
});
