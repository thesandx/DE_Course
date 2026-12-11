'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import {
  AUDIO_BITS_PER_SECOND,
  pickAudioType,
  pickVideoType,
  SPEECH_BITS_PER_SECOND,
  VIDEO_BITS_PER_SECOND,
} from '@/lib/course/spotlight/studio/takes';

/**
 * Records a Mic Lab take with the browser's own `getUserMedia` and
 * `MediaRecorder`. The browser asks the learner first; the site's
 * Permissions-Policy lets only its own pages ask.
 *
 * Two recorders share the microphone. One records the sound alone, always:
 * the server turns it into the take's transcript (ADR-0023). The other
 * records the camera and the sound when the learner wants video (ADR-0022).
 * Both stay in memory until the Mic Lab sends them.
 */

export interface Recording {
  blob: Blob;
  /** The recorder's MIME type, such as `video/webm;codecs=vp9,opus`. */
  type: string;
}

/** What a take recorded. Either part is null when the browser could not record it. */
export interface TakeRecordings {
  video: Recording | null;
  /** The sound alone, for speech-to-text. */
  audio: Recording | null;
}

export interface TakeRecorder {
  /** False on the server, and in a browser without a media API or a recorder. */
  supported: boolean;
  /** The live camera (or microphone) while recording, for the preview. */
  stream: MediaStream | null;
  error: string | null;
  /**
   * Asks for the microphone, and the camera when `video` is true, and starts
   * recording. Resolves to the stream, or null.
   */
  start: (options: { video: boolean }) => Promise<MediaStream | null>;
  /** Stops recording and resolves to what was recorded. */
  stop: () => Promise<TakeRecordings>;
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
export function recorderErrorMessage(error: unknown, video = true): string {
  const name = error instanceof DOMException ? error.name : '';
  if (!video) {
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'The microphone is blocked for this site. Allow it from the icon in the address bar, then press the mic again.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return 'No microphone was found. You can still paste a transcript below.';
    }
    if (name === 'NotReadableError' || name === 'AbortError') {
      return 'Another app is using the microphone. Close it and try again.';
    }
    return 'The microphone could not start here. You can still paste a transcript below.';
  }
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

/** A recorder that keeps a chunk every second, so a crash mid-take loses at most a second. */
interface Track {
  recorder: MediaRecorder;
  chunks: Blob[];
  fallbackType: string;
}

function record(stream: MediaStream, options: MediaRecorderOptions, fallbackType: string): Track {
  const recorder = new MediaRecorder(stream, options);
  const track: Track = { recorder, chunks: [], fallbackType };
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) track.chunks.push(event.data);
  };
  recorder.start(1000);
  return track;
}

/** Stops a recorder and resolves to its recording, or null when it recorded nothing. */
function finish(track: Track | null): Promise<Recording | null> {
  if (track === null) return Promise.resolve(null);
  const { recorder } = track;
  return new Promise<Recording | null>((resolve) => {
    recorder.onstop = () => {
      const type = recorder.mimeType !== '' ? recorder.mimeType : track.fallbackType;
      const blob = new Blob(track.chunks, { type });
      track.chunks = [];
      resolve(blob.size > 0 ? { blob, type } : null);
    };
    recorder.onerror = () => resolve(null);
    if (recorder.state === 'inactive') resolve(null);
    else recorder.stop();
  });
}

/** A sound-only recorder beside the video, or null when the browser cannot make one. */
function recordSound(media: MediaStream): Track | null {
  const mimeType = pickAudioType((type) => MediaRecorder.isTypeSupported(type));
  if (mimeType === null) return null;
  try {
    return record(
      new MediaStream(media.getAudioTracks()),
      { mimeType, audioBitsPerSecond: SPEECH_BITS_PER_SECOND },
      mimeType,
    );
  } catch {
    // The video still records; the take keeps its live transcript.
    return null;
  }
}

function stopTracks(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

export function useTakeRecorder(): TakeRecorder {
  const supported = useSyncExternalStore(noSubscribe, canRecord, () => false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoTrack = useRef<Track | null>(null);
  const soundTrack = useRef<Track | null>(null);
  const live = useRef<MediaStream | null>(null);

  const start = useCallback(async ({ video }: { video: boolean }) => {
    setError(null);
    if (!canRecord()) {
      setError(
        video
          ? 'This browser cannot record video. Turn the camera off to speak with the mic only.'
          : 'This browser cannot record sound.',
      );
      return null;
    }
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        ...(video && {
          video: { facingMode: 'user', width: { ideal: 854 }, height: { ideal: 480 } },
        }),
      });
    } catch (cause) {
      setError(recorderErrorMessage(cause, video));
      return null;
    }
    if (video) {
      const mimeType = pickVideoType((type) => MediaRecorder.isTypeSupported(type));
      try {
        videoTrack.current = record(
          media,
          {
            ...(mimeType !== null && { mimeType }),
            videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
            audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
          },
          'video/webm',
        );
      } catch (cause) {
        stopTracks(media);
        setError(recorderErrorMessage(cause, video));
        return null;
      }
    }
    soundTrack.current = recordSound(media);
    if (!video && soundTrack.current === null) {
      stopTracks(media);
      setError('This browser cannot record sound.');
      return null;
    }
    live.current = media;
    setStream(media);
    return media;
  }, []);

  const stop = useCallback(async (): Promise<TakeRecordings> => {
    const media = live.current;
    const videoNow = videoTrack.current;
    const soundNow = soundTrack.current;
    videoTrack.current = null;
    soundTrack.current = null;
    live.current = null;
    setStream(null);
    const [videoRecording, audioRecording] = await Promise.all([
      finish(videoNow),
      finish(soundNow),
    ]);
    stopTracks(media);
    return { video: videoRecording, audio: audioRecording };
  }, []);

  // Leaving the page stops the camera and the mic, so their lights go off.
  useEffect(
    () => () => {
      for (const track of [videoTrack.current, soundTrack.current]) {
        if (track !== null && track.recorder.state !== 'inactive') track.recorder.stop();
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
