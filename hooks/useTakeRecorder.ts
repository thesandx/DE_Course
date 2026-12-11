'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { useCleanVoice } from '@/hooks/useCleanVoice';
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
 *
 * With clean voice on, both record the microphone after a noise model on the
 * device (ADR-0024). The live transcript still listens to the plain mic.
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

/** The sound a take records: after the noise model, or straight from the mic. */
export type TakeVoice = 'clean' | 'plain';

export interface StartOptions {
  video: boolean;
  /** Runs the sound through the noise model on the device first. */
  clean: boolean;
}

export interface TakeRecorder {
  /** False on the server, and in a browser without a media API or a recorder. */
  supported: boolean;
  /** True when this browser can clean the voice on the device. */
  canCleanVoice: boolean;
  /** The live camera and the plain microphone while recording, for the preview and the live transcript. */
  stream: MediaStream | null;
  /** The sound the current take records, or null between takes. */
  voice: TakeVoice | null;
  error: string | null;
  /** Downloads the noise model early, so the first clean take starts sooner. */
  preloadCleanVoice: () => void;
  /**
   * Asks for the microphone, and the camera when `video` is true, and starts
   * recording. Call it from the tap. Resolves to the stream, or null.
   */
  start: (options: StartOptions) => Promise<MediaStream | null>;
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
function recordSound(sound: MediaStreamTrack | undefined): Track | null {
  const mimeType = pickAudioType((type) => MediaRecorder.isTypeSupported(type));
  if (mimeType === null || sound === undefined) return null;
  try {
    return record(
      new MediaStream([sound]),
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

type VoiceConstraints = MediaTrackConstraints & { voiceIsolation?: boolean };

/**
 * The browser's own clean-up stays on in every take. Where the system offers
 * voice isolation, a clean take asks for it too; elsewhere the flag is unknown
 * and has no effect.
 */
function audioConstraints(clean: boolean): VoiceConstraints {
  const offered: MediaTrackSupportedConstraints & { voiceIsolation?: boolean } =
    navigator.mediaDevices.getSupportedConstraints();
  return {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    channelCount: 1,
    ...(clean && offered.voiceIsolation === true && { voiceIsolation: true }),
  };
}

export function useTakeRecorder(): TakeRecorder {
  const supported = useSyncExternalStore(noSubscribe, canRecord, () => false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voice, setVoice] = useState<TakeVoice | null>(null);
  const cleaner = useCleanVoice();
  const { prepare, clean: cleanSound, release, preload } = cleaner;
  const videoTrack = useRef<Track | null>(null);
  const soundTrack = useRef<Track | null>(null);
  const live = useRef<MediaStream | null>(null);

  const start = useCallback(
    async ({ video, clean }: StartOptions) => {
      setError(null);
      if (!canRecord()) {
        setError(
          video
            ? 'This browser cannot record video. Turn the camera off to speak with the mic only.'
            : 'This browser cannot record sound.',
        );
        return null;
      }
      // Before any await: a phone opens audio only in the tap.
      if (clean) prepare();
      let media: MediaStream;
      try {
        media = await navigator.mediaDevices.getUserMedia({
          audio: audioConstraints(clean),
          ...(video && {
            video: { facingMode: 'user', width: { ideal: 854 }, height: { ideal: 480 } },
          }),
        });
      } catch (cause) {
        release();
        setError(recorderErrorMessage(cause, video));
        return null;
      }
      const cleaned = clean ? await cleanSound(media) : null;
      const sound = cleaned ?? media.getAudioTracks()[0];
      if (video) {
        const mimeType = pickVideoType((type) => MediaRecorder.isTypeSupported(type));
        try {
          videoTrack.current = record(
            new MediaStream([...media.getVideoTracks(), ...(sound === undefined ? [] : [sound])]),
            {
              ...(mimeType !== null && { mimeType }),
              videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
              audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
            },
            'video/webm',
          );
        } catch (cause) {
          stopTracks(media);
          release();
          setError(recorderErrorMessage(cause, video));
          return null;
        }
      }
      soundTrack.current = recordSound(sound);
      if (!video && soundTrack.current === null) {
        stopTracks(media);
        release();
        setError('This browser cannot record sound.');
        return null;
      }
      live.current = media;
      setStream(media);
      setVoice(cleaned === null ? 'plain' : 'clean');
      return media;
    },
    [prepare, cleanSound, release],
  );

  const stop = useCallback(async (): Promise<TakeRecordings> => {
    const media = live.current;
    const videoNow = videoTrack.current;
    const soundNow = soundTrack.current;
    videoTrack.current = null;
    soundTrack.current = null;
    live.current = null;
    setStream(null);
    setVoice(null);
    const [videoRecording, audioRecording] = await Promise.all([
      finish(videoNow),
      finish(soundNow),
    ]);
    stopTracks(media);
    release();
    return { video: videoRecording, audio: audioRecording };
  }, [release]);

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
    () => ({
      supported,
      canCleanVoice: supported && cleaner.supported,
      stream,
      voice,
      error,
      preloadCleanVoice: preload,
      start,
      stop,
    }),
    [supported, cleaner.supported, stream, voice, error, preload, start, stop],
  );
}
