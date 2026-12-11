'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  type ChatTurn,
  MAX_AUDIO_BYTES,
  MAX_VIDEO_BYTES,
  type NewTake,
  parseSavedTake,
  type SavedTake,
  storedAudioType,
  storedVideoType,
  type TakeNumbers,
} from '@/lib/course/spotlight/studio/takes';

/**
 * The learner's Mic Lab takes in their account, through
 * `/api/spotlight/takes`. It loads the newest page on mount, and keeps the
 * list in step with every save, upload, change and remove. See ADR-0022.
 * It also stores each take's sound and asks the server to make its
 * transcript from it (ADR-0023).
 */

export type LibraryStatus = 'loading' | 'ready' | 'signed-out' | 'error';

/** A change to a take: the coach's feedback, the follow-ups, or a transcript added later. */
export interface TakeChange {
  feedback?: string | null;
  chat?: ChatTurn[];
  analysis?: TakeNumbers & { transcript: string; transcriptSource: 'typed' };
}

/**
 * A take after the server's speech-to-text read its sound, with `heard`
 * false when the model heard no words; or why it could not.
 */
export type TranscribeResult =
  { kind: 'ok'; take: SavedTake; heard: boolean } | { kind: 'error'; message: string };

export interface TakeLibrary {
  status: LibraryStatus;
  /** Newest first. */
  takes: SavedTake[];
  /** True when older takes are left to load. */
  more: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  /** Saves a new take without its video. Resolves to the saved take, or null. */
  save: (take: NewTake) => Promise<SavedTake | null>;
  /** Uploads the video of a saved take. Resolves to true when it is stored. */
  uploadVideo: (id: string, video: Blob, type: string) => Promise<boolean>;
  /** Uploads the sound of a saved take. Resolves to true when it is stored. */
  uploadAudio: (id: string, audio: Blob, type: string) => Promise<boolean>;
  change: (id: string, change: TakeChange) => Promise<SavedTake | null>;
  remove: (id: string) => Promise<boolean>;
  /** Makes a saved take's transcript from its stored sound, and saves it with its numbers. */
  transcribe: (id: string) => Promise<TranscribeResult>;
}

const BASE = '/api/spotlight/takes';
const TIMEOUT_MS = 20_000;
/** A five-minute video on a slow phone connection. */
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;
/** The server tries two speech-to-text models, about a minute each at worst. */
const TRANSCRIBE_TIMEOUT_MS = 150_000;
const KEPT = 'The live transcript is kept.';
/** A recording upload: the video of a take, or its sound. */
type Kind = 'video' | 'audio';

async function messageOf(response: Response, fallback: string): Promise<string> {
  if (response.status === 401) return 'Your session ended. Sign in again to save your takes.';
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = body.message;
      if (typeof message === 'string' && message !== '') return message;
    }
  } catch {
    // Not JSON: use the fallback.
  }
  return fallback;
}

function takeFrom(body: unknown): SavedTake | null {
  return typeof body === 'object' && body !== null && 'take' in body
    ? parseSavedTake(body.take)
    : null;
}

function pageFrom(body: unknown): { takes: SavedTake[]; nextCursor: string | null } {
  if (typeof body !== 'object' || body === null) return { takes: [], nextCursor: null };
  const takes = 'takes' in body && Array.isArray(body.takes) ? body.takes : [];
  const cursor =
    'nextCursor' in body && typeof body.nextCursor === 'string' ? body.nextCursor : null;
  return {
    takes: takes.map(parseSavedTake).filter((take) => take !== null),
    nextCursor: cursor,
  };
}

type PageResult =
  | { kind: 'ok'; takes: SavedTake[]; nextCursor: string | null }
  | { kind: 'signed-out' }
  | { kind: 'error'; message: string };

/** One page of takes from the server, newest first. */
async function requestPage(after: string | null): Promise<PageResult> {
  try {
    const query = after === null ? '' : `?cursor=${encodeURIComponent(after)}`;
    const response = await fetch(`${BASE}${query}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
    if (response.status === 401) return { kind: 'signed-out' };
    if (!response.ok) {
      return {
        kind: 'error',
        message: await messageOf(response, 'Your takes could not be loaded. Try again soon.'),
      };
    }
    return { kind: 'ok', ...pageFrom(await response.json()) };
  } catch {
    return {
      kind: 'error',
      message: 'Your takes could not be loaded. Check your connection and try again.',
    };
  }
}

function newestFirst(takes: readonly SavedTake[]): SavedTake[] {
  return [...takes].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export function useTakeLibrary(): TakeLibrary {
  const [status, setStatus] = useState<LibraryStatus>('loading');
  const [takes, setTakes] = useState<SavedTake[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const put = useCallback((take: SavedTake) => {
    setTakes((current) => newestFirst([take, ...current.filter((item) => item.id !== take.id)]));
  }, []);

  const apply = useCallback((result: PageResult) => {
    if (result.kind === 'signed-out') {
      setStatus('signed-out');
      return;
    }
    if (result.kind === 'error') {
      setError(result.message);
      setStatus('error');
      return;
    }
    setTakes((current) => {
      const known = new Set(current.map((take) => take.id));
      return newestFirst([...current, ...result.takes.filter((take) => !known.has(take.id))]);
    });
    setCursor(result.nextCursor);
    setError(null);
    setStatus('ready');
  }, []);

  useEffect(() => {
    let current = true;
    void requestPage(null).then((result) => {
      if (current) apply(result);
    });
    return () => {
      current = false;
    };
  }, [apply]);

  const loadMore = useCallback(async () => {
    if (cursor !== null) apply(await requestPage(cursor));
  }, [cursor, apply]);

  const save = useCallback(
    async (take: NewTake): Promise<SavedTake | null> => {
      try {
        const response = await fetch(BASE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(take),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) {
          setError(await messageOf(response, 'The take could not be saved. Try again.'));
          return null;
        }
        const saved = takeFrom(await response.json());
        if (saved !== null) put(saved);
        setError(null);
        return saved;
      } catch {
        setError('The take could not be saved. Check your connection and try again.');
        return null;
      }
    },
    [put],
  );

  const upload = useCallback(
    async (kind: Kind, id: string, blob: Blob, type: string): Promise<boolean> => {
      const stored = kind === 'video' ? storedVideoType(type) : storedAudioType(type);
      const limit = kind === 'video' ? MAX_VIDEO_BYTES : MAX_AUDIO_BYTES;
      if (stored === null) {
        setError(
          `This browser records a ${kind} format the site cannot keep. Download it instead.`,
        );
        return false;
      }
      if (blob.size > limit) {
        setError(`This ${kind} is too large to upload. Download it to keep it.`);
        return false;
      }
      try {
        const response = await fetch(`${BASE}/${encodeURIComponent(id)}/${kind}`, {
          method: 'PUT',
          headers: { 'content-type': stored },
          body: blob,
          signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
        });
        if (!response.ok) {
          setError(await messageOf(response, `The ${kind} could not be uploaded. Try again.`));
          return false;
        }
        const saved = takeFrom(await response.json());
        if (saved !== null) put(saved);
        setError(null);
        return true;
      } catch {
        setError(`The ${kind} could not be uploaded. Check your connection and try again.`);
        return false;
      }
    },
    [put],
  );

  const uploadVideo = useCallback(
    (id: string, video: Blob, type: string) => upload('video', id, video, type),
    [upload],
  );
  const uploadAudio = useCallback(
    (id: string, audio: Blob, type: string) => upload('audio', id, audio, type),
    [upload],
  );

  const transcribe = useCallback(
    async (id: string): Promise<TranscribeResult> => {
      try {
        const response = await fetch(`${BASE}/${encodeURIComponent(id)}/transcribe`, {
          method: 'POST',
          signal: AbortSignal.timeout(TRANSCRIBE_TIMEOUT_MS),
        });
        if (!response.ok) {
          return {
            kind: 'error',
            message: await messageOf(
              response,
              `The recording could not be turned into text. ${KEPT}`,
            ),
          };
        }
        const body: unknown = await response.json();
        const saved = takeFrom(body);
        if (saved === null) {
          return { kind: 'error', message: `The recording could not be turned into text. ${KEPT}` };
        }
        put(saved);
        const heard =
          typeof body === 'object' && body !== null && 'heard' in body && body.heard === true;
        return { kind: 'ok', take: saved, heard };
      } catch {
        return {
          kind: 'error',
          message: `The recording could not be turned into text. Check your connection. ${KEPT}`,
        };
      }
    },
    [put],
  );

  const change = useCallback(
    async (id: string, patch: TakeChange): Promise<SavedTake | null> => {
      try {
        const response = await fetch(`${BASE}/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(patch),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) {
          setError(await messageOf(response, 'The change could not be saved. Try again.'));
          return null;
        }
        const saved = takeFrom(await response.json());
        if (saved !== null) put(saved);
        setError(null);
        return saved;
      } catch {
        setError('The change could not be saved. Check your connection and try again.');
        return null;
      }
    },
    [put],
  );

  const remove = useCallback(async (id: string): Promise<boolean> => {
    try {
      const response = await fetch(`${BASE}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        setError(await messageOf(response, 'The take could not be removed. Try again.'));
        return false;
      }
      setTakes((current) => current.filter((take) => take.id !== id));
      setError(null);
      return true;
    } catch {
      setError('The take could not be removed. Check your connection and try again.');
      return false;
    }
  }, []);

  return useMemo(
    () => ({
      status,
      takes,
      more: cursor !== null,
      error,
      loadMore,
      save,
      uploadVideo,
      uploadAudio,
      change,
      remove,
      transcribe,
    }),
    [
      status,
      takes,
      cursor,
      error,
      loadMore,
      save,
      uploadVideo,
      uploadAudio,
      change,
      remove,
      transcribe,
    ],
  );
}
