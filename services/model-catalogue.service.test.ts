// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const {
  findCatalogueModel,
  listCatalogue,
  MAX_OUTPUT_USD_PER_MILLION,
  parseCatalogue,
  priceNote,
  resetCatalogueCache,
  toCatalogueModel,
} = await import('./model-catalogue.service');

const NOW = Date.UTC(2026, 11, 18);
const DAY = 86_400;

function entry(
  id: string,
  options: {
    prompt?: string;
    completion?: string;
    input?: string[];
    output?: string[];
    daysAgo?: number;
  } = {},
) {
  return {
    id,
    name: `Maker: ${id.split('/')[1] ?? id}`,
    created: NOW / 1000 - (options.daysAgo ?? 100) * DAY,
    architecture: {
      input_modalities: options.input ?? ['text', 'image'],
      output_modalities: options.output ?? ['text'],
    },
    pricing: { prompt: options.prompt ?? '0.000002', completion: options.completion ?? '0.00001' },
  };
}

describe('toCatalogueModel', () => {
  it('keeps a chat model of a picker provider, with its price and image flag', () => {
    const model = toCatalogueModel(entry('anthropic/claude-new', { daysAgo: 3 }), NOW);
    expect(model).toMatchObject({
      id: 'anthropic/claude-new',
      label: 'claude-new',
      provider: 'anthropic',
      images: true,
      inputPrice: 2,
      outputPrice: 10,
      isNew: true,
      note: '$2 in · $10 out per M',
    });
  });

  it('uses the built-in label for a built-in model, even of another provider', () => {
    expect(toCatalogueModel(entry('google/gemini-4-neon'), NOW)?.label).toBe('Gemini 4 Neon');
  });

  it('leaves out other providers, variants, non-chat models and models over the cap', () => {
    const over = String(((MAX_OUTPUT_USD_PER_MILLION + 1) * 1e-6).toFixed(8));
    for (const left of [
      entry('mistral/large'),
      entry('deepseek/deepseek-v4.1-flash-1214:batch'),
      entry('openai/gpt-audio', { input: ['text', 'audio'], output: ['audio'] }),
      entry('openai/gpt-6.4-pro', { completion: over }),
      entry('openai/router', { prompt: '-1' }),
      { id: 42 },
      null,
    ]) {
      expect(toCatalogueModel(left, NOW)).toBeNull();
    }
  });
});

describe('parseCatalogue', () => {
  it('sorts newest first and throws on an answer with no data', () => {
    const models = parseCatalogue(
      {
        data: [
          entry('openai/old', { daysAgo: 300 }),
          entry('deepseek/new', { daysAgo: 1, input: ['text'] }),
        ],
      },
      NOW,
    );
    expect(models.map((model) => model.id)).toEqual(['deepseek/new', 'openai/old']);
    expect(models[0]?.images).toBe(false);
    expect(() => parseCatalogue({ nope: true }, NOW)).toThrow();
  });
});

describe('priceNote', () => {
  it('reads well for cheap and dear models', () => {
    expect(priceNote(0.034, 0.5)).toBe('$0.03 in · $0.50 out per M');
    expect(priceNote(4, 20)).toBe('$4 in · $20 out per M');
    expect(priceNote(1.25, 10)).toBe('$1.25 in · $10 out per M');
  });
});

describe('listCatalogue and findCatalogueModel', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    resetCatalogueCache();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches once and serves the copy until asked for a fresh one', async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ data: [entry('deepseek/deepseek-v4.1-flash-1214')] }),
    );
    await listCatalogue();
    await listCatalogue();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await listCatalogue({ fresh: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await findCatalogueModel('deepseek/deepseek-v4.1-flash-1214')).not.toBeNull();
    expect(await findCatalogueModel('openai/not-listed')).toBeNull();
  });

  it('keeps the cached copy when a fresh fetch fails', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ data: [entry('openai/gpt-6.2-sol')] }));
    await listCatalogue();
    fetchMock.mockResolvedValueOnce(new Response('down', { status: 503 }));
    expect((await listCatalogue({ fresh: true })).map((model) => model.id)).toEqual([
      'openai/gpt-6.2-sol',
    ]);
  });

  it('lets only built-in models through while OpenRouter is down', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));
    await expect(listCatalogue()).rejects.toThrow('network down');
    expect(await findCatalogueModel('anthropic/claude-opus-5.5')).not.toBeNull();
    expect(await findCatalogueModel('anthropic/claude-sonnet-5.5')).toBeNull();
  });
});
