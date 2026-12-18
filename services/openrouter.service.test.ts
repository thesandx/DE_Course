// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = `sk-or-v1-${'f0'.repeat(32)}`;
const envMock = vi.hoisted(() => ({
  env: { openrouterApiKey: '', appUrl: 'http://localhost:3000', appName: 'Loop Ready' },
}));
vi.mock('@/lib/env', () => envMock);
vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));
const findCatalogueModel = vi.hoisted(() =>
  vi.fn(async (id: string) =>
    id === 'unknown/model' ? null : { id, label: id, note: '', images: id !== 'text/only' },
  ),
);
vi.mock('@/services/model-catalogue.service', () => ({ findCatalogueModel }));

const {
  AssistantError,
  deltaFromEvent,
  sourcesFromEvent,
  streamAnswer,
  textFromTranscription,
  TRANSCRIBE_MODELS,
  transcribeSpeech,
} = await import('./openrouter.service');
const { splitSources } = await import('@/lib/assistant/sources');

function sse(lines: readonly string[]): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      // Split mid-line on purpose: the parser must join lines across chunks.
      const text = lines.join('\n');
      const middle = Math.floor(text.length / 2);
      controller.enqueue(encoder.encode(text.slice(0, middle)));
      controller.enqueue(encoder.encode(text.slice(middle)));
      controller.close();
    },
  });
  return new Response(body, { status: 200 });
}

async function readAll(stream: ReadableStream<Uint8Array>): Promise<string> {
  return new Response(stream).text();
}

const MESSAGES = [{ role: 'user' as const, content: 'Hi' }];

describe('deltaFromEvent', () => {
  it('reads the text of a chunk and skips everything else', () => {
    expect(deltaFromEvent('{"choices":[{"delta":{"content":"Hi"}}]}')).toBe('Hi');
    expect(deltaFromEvent('{"choices":[{"delta":{}}]}')).toBeNull();
    expect(deltaFromEvent('[DONE]')).toBeNull();
    expect(deltaFromEvent('not json')).toBeNull();
  });

  it('throws on an error inside the stream', () => {
    expect(() => deltaFromEvent('{"error":{"message":"overloaded"}}')).toThrow(AssistantError);
  });
});

describe('sourcesFromEvent', () => {
  it('reads citations from a delta or a final message, and never throws', () => {
    const citation = {
      type: 'url_citation',
      url_citation: { url: 'https://docs.getdbt.com/', title: 'dbt Docs' },
    };
    const sources = [{ url: 'https://docs.getdbt.com/', title: 'dbt Docs' }];
    expect(
      sourcesFromEvent(JSON.stringify({ choices: [{ delta: { annotations: [citation] } }] })),
    ).toEqual(sources);
    expect(
      sourcesFromEvent(JSON.stringify({ choices: [{ message: { annotations: [citation] } }] })),
    ).toEqual(sources);
    expect(sourcesFromEvent('{"choices":[{"delta":{"content":"x"}}]}')).toEqual([]);
    expect(sourcesFromEvent('[DONE]')).toEqual([]);
    expect(sourcesFromEvent('not json')).toEqual([]);
  });
});

describe('streamAnswer', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    envMock.env.openrouterApiKey = KEY;
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('refuses to call out without a key', async () => {
    envMock.env.openrouterApiKey = '';
    await expect(streamAnswer('m', MESSAGES, new AbortController().signal)).rejects.toMatchObject({
      reason: 'not_configured',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a model that is not in the catalogue, before any call', async () => {
    await expect(
      streamAnswer('unknown/model', MESSAGES, new AbortController().signal),
    ).rejects.toMatchObject({ reason: 'model_unavailable' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses images for a model that cannot read them', async () => {
    const withImage = [
      {
        role: 'user' as const,
        content: [
          { type: 'text' as const, text: 'What is this?' },
          { type: 'image_url' as const, image_url: { url: 'data:image/jpeg;base64,AAAA' } },
        ],
      },
    ];
    await expect(
      streamAnswer('text/only', withImage, new AbortController().signal),
    ).rejects.toMatchObject({ reason: 'images_unsupported' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('streams the text and sends the key only in the header', async () => {
    fetchMock.mockResolvedValue(
      sse([
        ': OPENROUTER PROCESSING',
        'data: {"choices":[{"delta":{"content":"Window "}}]}',
        'data: {"choices":[{"delta":{"content":"functions"}}]}',
        'data: [DONE]',
        '',
      ]),
    );
    const stream = await streamAnswer(
      'deepseek/deepseek-v4.1-flash-1214',
      MESSAGES,
      new AbortController().signal,
    );
    expect(await readAll(stream)).toBe('Window functions');

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${KEY}`);
    expect(String(init?.body)).not.toContain(KEY);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: 'deepseek/deepseek-v4.1-flash-1214',
      stream: true,
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('asks for no web search unless the learner turned it on', async () => {
    fetchMock.mockResolvedValue(sse(['data: {"choices":[{"delta":{"content":"Hi"}}]}', '']));
    await streamAnswer('m', MESSAGES, new AbortController().signal);
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).not.toHaveProperty('plugins');
  });

  it('adds the web plugin and ends the stream with the cited sources', async () => {
    const citation = (url: string, title: string) => ({
      type: 'url_citation',
      url_citation: { url, title, content: 'excerpt' },
    });
    fetchMock.mockResolvedValue(
      sse([
        'data: {"choices":[{"delta":{"content":"Use merge."}}]}',
        `data: ${JSON.stringify({
          choices: [
            {
              delta: {
                annotations: [
                  citation('https://docs.getdbt.com/a', 'Incremental models'),
                  citation('https://docs.getdbt.com/a', 'Incremental models'),
                  citation('https://www.getdbt.com/blog', 'dbt blog'),
                ],
              },
            },
          ],
        })}`,
        'data: [DONE]',
        '',
      ]),
    );
    const stream = await streamAnswer('m', MESSAGES, new AbortController().signal, true);
    expect(splitSources(await readAll(stream))).toEqual({
      text: 'Use merge.',
      sources: [
        { url: 'https://docs.getdbt.com/a', title: 'Incremental models' },
        { url: 'https://www.getdbt.com/blog', title: 'dbt blog' },
      ],
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      plugins: [{ id: 'web', engine: 'exa', max_results: 5 }],
    });
  });

  it.each([
    [401, 'not_configured'],
    [403, 'model_blocked'],
    [402, 'out_of_credits'],
    [429, 'busy'],
    [500, 'upstream'],
  ])('maps an OpenRouter %i to %s', async (status, reason) => {
    fetchMock.mockResolvedValue(new Response('{"error":{}}', { status }));
    await expect(streamAnswer('m', MESSAGES, new AbortController().signal)).rejects.toMatchObject({
      reason,
    });
  });
});

describe('transcribeSpeech', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const AUDIO = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3]);
  const [first, fallback] = TRANSCRIBE_MODELS;

  function bodyOf(call: number): Record<string, unknown> {
    return JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body)) as Record<string, unknown>;
  }

  beforeEach(() => {
    envMock.env.openrouterApiKey = KEY;
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the text of an answer, and nothing else', () => {
    expect(textFromTranscription({ text: 'Um, hello.', usage: { seconds: 2 } })).toBe('Um, hello.');
    expect(textFromTranscription({ words: [] })).toBeNull();
    expect(textFromTranscription(null)).toBeNull();
  });

  it('refuses to call out without a key', async () => {
    envMock.env.openrouterApiKey = '';
    await expect(
      transcribeSpeech(AUDIO, 'webm', new AbortController().signal),
    ).rejects.toMatchObject({ reason: 'not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the sound as base64 to the speech-to-text endpoint, with the key only in the header', async () => {
    fetchMock.mockResolvedValue(Response.json({ text: 'Um, I build data platforms.' }));
    const result = await transcribeSpeech(AUDIO, 'webm', new AbortController().signal);
    expect(result).toEqual({ text: 'Um, I build data platforms.', model: first?.model });

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://openrouter.ai/api/v1/audio/transcriptions');
    expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${KEY}`);
    expect(String(init?.body)).not.toContain(KEY);
    expect(bodyOf(0)).toEqual({
      model: 'elevenlabs/scribe-v2',
      input_audio: { data: Buffer.from(AUDIO).toString('base64'), format: 'webm' },
      language: 'en',
      temperature: 0,
    });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('tries the fallback model, with its filler prompt, when the first is refused or fails', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{"error":{"message":"banned"}}', { status: 403 }))
      .mockResolvedValueOnce(Response.json({ text: 'Uh, hello.' }));
    const result = await transcribeSpeech(AUDIO, 'm4a', new AbortController().signal);
    expect(result).toEqual({ text: 'Uh, hello.', model: fallback?.model });
    expect(bodyOf(1)).toMatchObject({
      model: 'openai/whisper-large-v3-turbo',
      input_audio: { format: 'm4a' },
      prompt: expect.stringContaining('Um'),
    });
  });

  it('moves on from a dropped connection, but not from a learner who left', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(Response.json({ text: 'Hello.' }));
    await expect(
      transcribeSpeech(AUDIO, 'ogg', new AbortController().signal),
    ).resolves.toMatchObject({ text: 'Hello.' });

    const left = new AbortController();
    left.abort();
    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new DOMException('aborted', 'AbortError'));
    await expect(transcribeSpeech(AUDIO, 'ogg', left.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [401, 'not_configured'],
    [402, 'out_of_credits'],
  ])(
    'stops at once on a %i (%s): the next model would meet the same answer',
    async (status, reason) => {
      fetchMock.mockResolvedValue(new Response('{"error":{}}', { status }));
      await expect(
        transcribeSpeech(AUDIO, 'webm', new AbortController().signal),
      ).rejects.toMatchObject({ reason });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('reports the last failure when every model fails, or answers without text', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('{}', { status: 429 }))
      .mockResolvedValueOnce(Response.json({ words: [] }));
    const failure = transcribeSpeech(AUDIO, 'webm', new AbortController().signal);
    await expect(failure).rejects.toBeInstanceOf(AssistantError);
    await expect(failure).rejects.toMatchObject({ reason: 'upstream' });
    expect(fetchMock).toHaveBeenCalledTimes(TRANSCRIBE_MODELS.length);
  });
});
