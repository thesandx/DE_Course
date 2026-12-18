'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { usePipModels } from '@/hooks/usePipModels';
import { type AssistantModel, MODEL_STORAGE_KEY, startingModel } from '@/lib/assistant/models';
import type { ChatTurn, EarlierTake } from '@/lib/course/spotlight/studio/takes';

/** What the browser sends to `POST /api/spotlight/coach`, without the model. */
export type CoachAsk =
  | {
      mode: 'feedback';
      topic: string;
      transcript: string;
      stats: {
        seconds: number;
        wpm: number | null;
        fillersPerMinute: number | null;
        hedgesPer100: number;
        indiaPhrases: number;
        score: number;
      };
      earlier: readonly EarlierTake[];
      turns: readonly ChatTurn[];
    }
  | {
      mode: 'guest';
      guest: number;
      turns: ReadonlyArray<{ who: 'host' | 'guest'; text: string }>;
    };

/** The learner's model from Pip's dropdown, or the default. */
function readModel(models: readonly AssistantModel[]): string {
  try {
    return startingModel(window.localStorage.getItem(MODEL_STORAGE_KEY), models);
  } catch {
    return startingModel(null, models);
  }
}

async function failureMessage(response: Response): Promise<string> {
  if (response.status === 401) return 'Your session ended. Sign in again to use the coach.';
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = body.message;
      if (typeof message === 'string' && message !== '') return message;
    }
  } catch {
    // Not JSON: fall through to the general message.
  }
  return 'The coach could not answer just now. Try again in a minute.';
}

export interface Coach {
  busy: boolean;
  /** The reply so far. It grows while the reply streams in. */
  text: string;
  error: string | null;
  /** Asks the coach. Resolves to the whole reply, or null when it failed or was stopped. */
  ask: (input: CoachAsk) => Promise<string | null>;
  stop: () => void;
}

/**
 * The Spotlight studio's AI coach. It streams the reply of
 * `POST /api/spotlight/coach` with the model the learner picked for Pip.
 */
export function useCoach(): Coach {
  const models = usePipModels();
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    controller.current?.abort();
  }, []);

  const ask = useCallback(
    async (input: CoachAsk): Promise<string | null> => {
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      setBusy(true);
      setText('');
      setError(null);
      try {
        const response = await fetch('/api/spotlight/coach', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...input, model: readModel(models) }),
          signal: AbortSignal.any([current.signal, AbortSignal.timeout(90_000)]),
        });
        if (!response.ok || response.body === null) {
          setError(await failureMessage(response));
          return null;
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let reply = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          reply += decoder.decode(value, { stream: true });
          setText(reply);
        }
        reply += decoder.decode();
        setText(reply);
        return reply.trim() === '' ? null : reply;
      } catch {
        if (!current.signal.aborted) {
          setError('The coach could not answer. Check your connection and try again.');
        }
        return null;
      } finally {
        if (controller.current === current) controller.current = null;
        setBusy(false);
      }
    },
    [models],
  );

  useEffect(() => () => controller.current?.abort(), []);

  return useMemo(() => ({ busy, text, error, ask, stop }), [busy, text, error, ask, stop]);
}
