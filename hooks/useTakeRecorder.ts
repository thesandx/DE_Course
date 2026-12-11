'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import {
  AUDIO_BITS_PER_SECOND,
  pickVideoType,
  VIDEO_BITS_PER_SECOND,
} from '@/lib/course/spotlight/studio/takes';

/**
 * Records a Mic Lab take with the camera and the microphone, using the
 * browser's own `getUserMedia` and `MediaRecorder`. The browser asks the
 * learner first; the site's Permissions-Policy lets only its own pages ask.
 * The recording stays in memory until the Mic Lab uploads it. See ADR-0022.
 */

export interface Recording {
  blob: Blob;
  /** The recorder's MIME type, such as `video/webm;codecs=vp9,opus`. */
  type: string;
}

export interface TakeRecorder {
  /** False on the server, and in a browser without a camera API or a recorder. */
  supported: boolean;
  /** The live camera while recording, for the preview. */
  stream: MediaStream | null;
  error: string | null;
  /** Asks for the camera and the mic and starts recording. Resolves to the stream, or null. */
  start: () => Promise<MediaStream | null>;
  /** Stops recording and resolves to the video, or null when nothing was recorded. */
  stop: () => Promise<Recording | null>;
}

const noSubscribe = () => () => undefined;

function canRecord(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  );
}

/** The message for a camera or microphone error, in the learner's words. */
export function recorderErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'The camera or microphone is blocked for this site. Allow both from the icon in the address bar, or turn the camera off.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No camera or microphone was found. Turn the camera off to speak with the mic only.';
  }
  if (name === 'NotReadableError' || name === 'AbortError') {
    return 'Another app is using the camera or the microphone. Close it and try again.';
  }
  return 'The camera could not start here. Turn the camera off to speak with the mic only.';
}

function stopTracks(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

export function useTakeRecorder(): TakeRecorder {
  const supported = useSyncExternalStore(noSubscribe, canRecord, () => false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const live = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);

  const start = useCallback(async (): Promise<MediaStream | null> => {
    setError(null);
    if (!canRecord()) {
      setError('This browser cannot record video. Turn the camera off to speak with the mic only.');
      return null;
    }
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: { facingMode: 'user', width: { ideal: 854 }, height: { ideal: 480 } },
      });
    } catch (cause) {
      setError(recorderErrorMessage(cause));
      return null;
    }
    const mimeType = pickVideoType((type) => MediaRecorder.isTypeSupported(type));
    try {
      const next = new MediaRecorder(media, {
        ...(mimeType !== null && { mimeType }),
        videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      });
      chunks.current = [];
      next.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data);
      };
      // A chunk every second, so a crash mid-take loses at most a second.
      next.start(1000);
      recorder.current = next;
    } catch (cause) {
      stopTracks(media);
      setError(recorderErrorMessage(cause));
      return null;
    }
    live.current = media;
    setStream(media);
    return media;
  }, []);

  const stop = useCallback(async (): Promise<Recording | null> => {
    const current = recorder.current;
    const media = live.current;
    recorder.current = null;
    live.current = null;
    setStream(null);
    if (current === null) {
      stopTracks(media);
      return null;
    }
    const recording = await new Promise<Recording | null>((resolve) => {
      current.onstop = () => {
        const type = current.mimeType !== '' ? current.mimeType : 'video/webm';
        const blob = new Blob(chunks.current, { type });
        chunks.current = [];
        resolve(blob.size > 0 ? { blob, type } : null);
      };
      current.onerror = () => resolve(null);
      if (current.state === 'inactive') resolve(null);
      else current.stop();
    });
    stopTracks(media);
    return recording;
  }, []);

  // Leaving the page stops the camera, so its light goes off.
  useEffect(
    () => () => {
      if (recorder.current !== null && recorder.current.state !== 'inactive') {
        recorder.current.stop();
      }
      stopTracks(live.current);
    },
    [],
  );

  return useMemo(
    () => ({ supported, stream, error, start, stop }),
    [supported, stream, error, start, stop],
  );
}
