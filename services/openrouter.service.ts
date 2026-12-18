import 'server-only';

import type { ModelMessage } from '@/lib/assistant/chat';
import {
  mergeSources,
  sourcesFromAnnotations,
  sourcesTrailer,
  type WebSource,
} from '@/lib/assistant/sources';
import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { findCatalogueModel } from '@/services/model-catalogue.service';

/**
 * OpenRouter, for the AI doubt assistant and the Spotlight studio. Two calls:
 * stream a chat answer, and turn a recording into text.
 *
 * The key never leaves this file. It is read from `env` (Secret Manager in
 * production), sent in the `Authorization` header, and never logged. The
 * browser talks only to the app's own routes, never to OpenRouter.
 */

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const TRANSCRIBE_ENDPOINT = 'https://openrouter.ai/api/v1/audio/transcriptions';

/** The whole answer must arrive within this. A stuck model must not hold a Cloud Run request. */
const ANSWER_TIMEOUT_MS = 90_000;

/** Caps one answer's length, which caps its cost. About 900 words. */
const MAX_ANSWER_TOKENS = 1_200;

/**
 * Web search, when the learner turns it on. OpenRouter runs one Exa search
 * before the model answers and puts the results in the prompt. Exa, not the
 * model's native search, so every model in the dropdown can search and each
 * search costs the same: about $0.007 for up to 10 results (OpenRouter
 * pricing, 2026-11). Five results keep the extra prompt tokens small.
 */
const WEB_SEARCH_PLUGIN = { id: 'web', engine: 'exa', max_results: 5 } as const;

/** Why the assistant could not answer. The route maps `reason` to a status and a message. */
export type AssistantFailure =
  | 'not_configured'
  | 'model_blocked'
  | 'model_unavailable'
  | 'images_unsupported'
  | 'out_of_credits'
  | 'busy'
  | 'upstream';

export class AssistantError extends Error {
  readonly reason: AssistantFailure;

  constructor(reason: AssistantFailure, detail: string) {
    super(detail);
    this.name = 'AssistantError';
    this.reason = reason;
  }
}

function failureFor(status: number): AssistantFailure {
  if (status === 401) return 'not_configured';
  // A 403 refuses this model, not the key: a guardrail, a moderation block or
  // a model the account may not use. The learner can still pick another model.
  if (status === 403) return 'model_blocked';
  if (status === 402) return 'out_of_credits';
  if (status === 429) return 'busy';
  return 'upstream';
}

/** The text in one `data:` line of OpenRouter's stream, or `null` for none. */
export function deltaFromEvent(data: string): string | null {
  if (data === '[DONE]') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    // A partial or non-JSON line carries no text; the stream goes on.
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  if ('error' in parsed) {
    throw new AssistantError(
      'upstream',
      `OpenRouter stream error: ${JSON.stringify(parsed.error)}`,
    );
  }
  if (!('choices' in parsed) || !Array.isArray(parsed.choices)) return null;
  const choice: unknown = parsed.choices[0];
  if (typeof choice !== 'object' || choice === null || !('delta' in choice)) return null;
  const delta: unknown = choice.delta;
  if (typeof delta !== 'object' || delta === null || !('content' in delta)) return null;
  return typeof delta.content === 'string' ? delta.content : null;
}

/** The web sources in one `data:` line of OpenRouter's stream. Never throws. */
export function sourcesFromEvent(data: string): WebSource[] {
  if (data === '[DONE]') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return [];
  }
  if (typeof parsed !== 'object' || parsed === null) return [];
  if (!('choices' in parsed) || !Array.isArray(parsed.choices)) return [];
  const choice: unknown = parsed.choices[0];
  if (typeof choice !== 'object' || choice === null) return [];
  // A stream puts annotations on the delta; some providers send a final message instead.
  const sources: WebSource[] = [];
  const parts: unknown[] = [
    'delta' in choice ? choice.delta : null,
    'message' in choice ? choice.message : null,
  ];
  for (const part of parts) {
    if (typeof part === 'object' && part !== null && 'annotations' in part) {
      mergeSources(sources, sourcesFromAnnotations(part.annotations));
    }
  }
  return sources;
}

function hasImage(message: ModelMessage): boolean {
  return (
    Array.isArray(message.content) && message.content.some((part) => part.type === 'image_url')
  );
}

export interface StreamOptions {
  /** Caps the answer. Default `MAX_ANSWER_TOKENS`. */
  maxTokens?: number;
  /** The whole answer must arrive within this. Default `ANSWER_TIMEOUT_MS`. */
  timeoutMs?: number;
  /**
   * How long a reasoning model may think before it writes. Its thinking
   * counts against `maxTokens`, so a long task asks for `low`. OpenRouter
   * maps it for each provider and ignores it for a model that does not reason.
   */
  reasoningEffort?: 'low' | 'medium' | 'high';
}

/**
 * Asks a model and returns a stream of the answer's text, as UTF-8 bytes.
 *
 * Throws `AssistantError` before the stream starts when OpenRouter refuses
 * the request. `signal` is the browser's request: when the learner closes the
 * panel or presses Stop, the call to OpenRouter stops too, and so does the bill.
 *
 * With `webSearch`, the model answers with web results too, and the stream
 * ends with the sources trailer from `lib/assistant/sources.ts`.
 */
export async function streamAnswer(
  model: string,
  messages: readonly ModelMessage[],
  signal: AbortSignal,
  webSearch = false,
  options: StreamOptions = {},
): Promise<ReadableStream<Uint8Array>> {
  if (env.openrouterApiKey === '') {
    throw new AssistantError('not_configured', 'OPENROUTER_API_KEY is not set');
  }

  // Every model call passes here, so this is the one place that holds the
  // line on which models Pip may use: in OpenRouter's catalogue, a picker
  // provider or a built-in model, and under the price cap.
  const choice = await findCatalogueModel(model);
  if (choice === null) {
    throw new AssistantError('model_unavailable', `Model ${model} is not in the catalogue`);
  }
  if (!choice.images && messages.some(hasImage)) {
    throw new AssistantError('images_unsupported', `Model ${model} does not read images`);
  }

  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openrouterApiKey}`,
      'Content-Type': 'application/json',
      // OpenRouter shows these on its dashboard, so the spend is easy to trace.
      'HTTP-Referer': env.appUrl,
      'X-Title': env.appName,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      max_tokens: options.maxTokens ?? MAX_ANSWER_TOKENS,
      ...(options.reasoningEffort !== undefined && {
        reasoning: { effort: options.reasoningEffort },
      }),
      ...(webSearch && { plugins: [WEB_SEARCH_PLUGIN] }),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(options.timeoutMs ?? ANSWER_TIMEOUT_MS)]),
  });

  if (!response.ok || response.body === null) {
    const detail = await response.text().catch(() => '');
    throw new AssistantError(
      failureFor(response.status),
      `OpenRouter answered ${response.status}: ${detail.slice(0, 300)}`,
    );
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  const reader = response.body.getReader();
  let buffer = '';
  const sources: WebSource[] = [];

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) {
            const trailer = sourcesTrailer(sources);
            if (trailer !== '') controller.enqueue(encoder.encode(trailer));
            controller.close();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          let text = '';
          for (const line of lines) {
            // Lines starting with ":" are OpenRouter's keep-alive comments.
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            text += deltaFromEvent(data) ?? '';
            if (webSearch) mergeSources(sources, sourcesFromEvent(data));
          }
          if (text !== '') {
            controller.enqueue(encoder.encode(text));
            return;
          }
        }
      } catch (error) {
        logger.warn('The assistant stream stopped early', {
          error: error instanceof Error ? error.message : String(error),
        });
        controller.error(error);
      }
    },
    cancel() {
      void reader.cancel();
    },
  });
}

/**
 * The speech-to-text models for a Mic Lab take, tried in order (ADR-0023).
 *
 * ElevenLabs Scribe v2 writes what was said word for word, "um" and "uh"
 * included, which the filler count needs. About $0.22 an hour of audio, so a
 * two-minute take costs under one US cent (OpenRouter pricing, 2026-12).
 *
 * Whisper Large v3 Turbo is the fallback when the first model is refused or
 * fails: it is cheaper, and it tends to leave fillers out, so a prompt that is
 * full of them asks it to keep them.
 */
export const TRANSCRIBE_MODELS = [
  { model: 'elevenlabs/scribe-v2', prompt: null },
  {
    model: 'openai/whisper-large-v3-turbo',
    prompt: 'Um, so, uh, I was, like, you know, thinking about it. Hmm, okay.',
  },
] as const;

/** OpenRouter's providers stop at 60 seconds; a little more covers the upload. Per model. */
export const TRANSCRIBE_TIMEOUT_MS = 65_000;

/** The `format` OpenRouter wants for each recording type the Mic Lab sends. */
export type SpeechFormat = 'webm' | 'm4a' | 'ogg';

export interface Transcript {
  text: string;
  /** The model that made the text. */
  model: string;
}

/** The text of OpenRouter's transcription answer, or null when it has none. */
export function textFromTranscription(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('text' in body)) return null;
  return typeof body.text === 'string' ? body.text : null;
}

async function transcribeWith(
  choice: (typeof TRANSCRIBE_MODELS)[number],
  data: string,
  format: SpeechFormat,
  signal: AbortSignal,
): Promise<Transcript> {
  let response: Response;
  try {
    response = await fetch(TRANSCRIBE_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.openrouterApiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': env.appUrl,
        'X-Title': env.appName,
      },
      body: JSON.stringify({
        model: choice.model,
        input_audio: { data, format },
        language: 'en',
        temperature: 0,
        ...(choice.prompt !== null && { prompt: choice.prompt }),
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(TRANSCRIBE_TIMEOUT_MS)]),
    });
  } catch (error) {
    // The learner left: stop. A timeout or a dropped connection: the next model may answer.
    if (signal.aborted) throw error;
    throw new AssistantError(
      'upstream',
      `OpenRouter transcription with ${choice.model} failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new AssistantError(
      failureFor(response.status),
      `OpenRouter transcription with ${choice.model} answered ${response.status}: ${detail.slice(0, 300)}`,
    );
  }
  const text = textFromTranscription(await response.json().catch(() => null));
  if (text === null) {
    throw new AssistantError(
      'upstream',
      `OpenRouter transcription with ${choice.model} had no text`,
    );
  }
  return { text, model: choice.model };
}

/**
 * Turns a recording into text with a speech-to-text model. The audio goes to
 * OpenRouter as base64, and nothing is stored. Tries the next model when one
 * is refused, busy or fails; a missing key or an empty balance stops at once,
 * because the next model would meet the same answer.
 */
export async function transcribeSpeech(
  audio: Uint8Array,
  format: SpeechFormat,
  signal: AbortSignal,
): Promise<Transcript> {
  if (env.openrouterApiKey === '') {
    throw new AssistantError('not_configured', 'OPENROUTER_API_KEY is not set');
  }
  const data = Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength).toString('base64');
  let last: AssistantError | null = null;
  for (const choice of TRANSCRIBE_MODELS) {
    try {
      return await transcribeWith(choice, data, format, signal);
    } catch (error) {
      if (!(error instanceof AssistantError)) throw error;
      if (error.reason === 'not_configured' || error.reason === 'out_of_credits') throw error;
      logger.warn('A speech-to-text model failed; trying the next one', {
        model: choice.model,
        detail: error.message,
      });
      last = error;
    }
  }
  throw last ?? new AssistantError('upstream', 'No speech-to-text model answered');
}
