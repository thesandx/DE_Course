'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

/**
 * Speech-to-text with the browser's own Web Speech API, for the Spotlight
 * studio. Chrome, Edge and Safari have it; Firefox does not, and then
 * `supported` is false and the room asks the learner to paste a transcript
 * instead. See ADR-0021.
 *
 * The browser decides where the audio goes: Chrome sends it to Google's
 * speech service. The app never receives the audio, only the text.
 *
 * Chrome's recognition stops by itself: after a silence, after about a
 * minute, after a network blip, and sometimes it goes quiet without ending.
 * So while the learner wants to listen, the hook keeps it alive: it starts a
 * fresh session when one ends, keeps the words that were not final yet, and
 * restarts a session that heard nothing for a while. The Mic Lab's final
 * transcript comes from the recording instead (ADR-0023).
 */

/** The part of the Web Speech API this hook uses. TypeScript's DOM types do not declare it. */
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  /** Fires when the microphone starts to capture for this session. */
  onaudiostart: (() => void) | null;
  /** Chrome 135 and later take a microphone track, so the recorder and the text share one mic. */
  start: (track?: MediaStreamTrack) => void;
  stop: () => void;
  abort: () => void;
}

type RecognizerClass = new () => Recognizer;

function recognizerClass(): RecognizerClass | undefined {
  if (typeof window === 'undefined') return undefined;
  const scope = window as unknown as {
    SpeechRecognition?: RecognizerClass;
    webkitSpeechRecognition?: RecognizerClass;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const noSubscribe = () => () => undefined;

/**
 * Starts a recognizer on the track when the browser takes one. An older
 * browser ignores the argument; one that refuses it starts on its own mic.
 */
function begin(recognizer: Recognizer, track: MediaStreamTrack | undefined): void {
  if (track === undefined || track.readyState !== 'live') {
    recognizer.start();
    return;
  }
  try {
    recognizer.start(track);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'InvalidStateError') throw error;
    recognizer.start();
  }
}

/** A session that heard nothing for this long is restarted: Chrome can go quiet without ending. */
export const STALL_MS = 8_000;

/** The quick restarts in a row that may fail before the hook gives up. */
export const MAX_RESTARTS = 5;

/** A session that ran this long was healthy, so its end resets the restart count. */
const HEALTHY_SESSION_MS = 3_000;

/** The errors that end listening. Any other error ends one session, and the next one starts. */
const FATAL_ERRORS: ReadonlySet<string> = new Set([
  'not-allowed',
  'service-not-allowed',
  'audio-capture',
  'language-not-supported',
]);

/** The message for a recognition error, in the learner's words. */
export function dictationErrorMessage(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return 'The microphone is blocked for this site. Allow it from the icon in the address bar, then press the mic again.';
  }
  if (code === 'no-speech') return 'No speech was heard. Press the mic and speak again.';
  if (code === 'audio-capture')
    return 'No microphone was found. You can still type or paste below.';
  if (code === 'network')
    return 'Speech-to-text needs a connection. You can still type or paste below.';
  if (code === 'stalled') return 'The live transcript stopped. Press the mic again to go on.';
  return 'The mic could not start here. You can still type or paste below.';
}

export interface Dictation {
  /** False on the server, and in a browser without speech-to-text. */
  supported: boolean;
  listening: boolean;
  /** The words heard so far that are not final yet. */
  partial: string;
  error: string | null;
  /**
   * Starts listening. Each final phrase goes to `onFinal`, and `onHearing`
   * runs once, when the microphone first captures. With `track`, a browser
   * that can listens to that microphone track, the one the recorder uses;
   * another browser opens the microphone itself.
   */
  start: (
    onFinal: (text: string) => void,
    track?: MediaStreamTrack,
    onHearing?: () => void,
  ) => void;
  stop: () => void;
}

export function useDictation(lang = 'en-US'): Dictation {
  const supported = useSyncExternalStore(
    noSubscribe,
    () => recognizerClass() !== undefined,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognizer = useRef<Recognizer | null>(null);
  // The learner wants to listen until they press stop. Chrome ends a
  // session after a silence, so `onend` starts a new one while this is true.
  const wanted = useRef(false);
  // The words of the session that are not final yet. A session that ends
  // before it finalises them would lose them, so `onend` keeps them.
  const pending = useRef('');
  const restarts = useRef(0);
  const watchdog = useRef<number | null>(null);
  const retry = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (watchdog.current !== null) window.clearTimeout(watchdog.current);
    if (retry.current !== null) window.clearTimeout(retry.current);
    watchdog.current = null;
    retry.current = null;
  }, []);

  const stop = useCallback(() => {
    wanted.current = false;
    clearTimers();
    recognizer.current?.stop();
  }, [clearTimers]);

  const start = useCallback(
    (onFinal: (text: string) => void, track?: MediaStreamTrack, onHearing?: () => void) => {
      const Recognition = recognizerClass();
      if (Recognition === undefined) return;
      clearTimers();
      if (recognizer.current !== null) {
        recognizer.current.onend = null;
        recognizer.current.abort();
      }
      wanted.current = true;
      restarts.current = 0;
      pending.current = '';
      let heard = false;
      setError(null);
      setPartial('');

      const keepPending = () => {
        const text = pending.current.trim();
        pending.current = '';
        if (text !== '') onFinal(text);
      };

      // A session that hears nothing for a while is ended, and `onend` starts the next.
      const arm = (session: Recognizer) => {
        if (watchdog.current !== null) window.clearTimeout(watchdog.current);
        watchdog.current = window.setTimeout(() => {
          if (wanted.current && recognizer.current === session) session.abort();
        }, STALL_MS);
      };

      const open = (): Recognizer => {
        const next = new Recognition();
        const openedAt = Date.now();
        next.lang = lang;
        next.continuous = true;
        next.interimResults = true;
        next.onaudiostart = () => {
          arm(next);
          if (!heard) {
            heard = true;
            onHearing?.();
          }
        };
        next.onresult = (event) => {
          arm(next);
          let interim = '';
          for (let index = event.resultIndex; index < event.results.length; index += 1) {
            const result = event.results[index];
            const text = result?.[0]?.transcript ?? '';
            if (result?.isFinal === true) {
              if (text.trim() !== '') onFinal(text.trim());
            } else {
              interim += text;
            }
          }
          pending.current = interim;
          setPartial(interim.trim());
        };
        next.onerror = (event) => {
          if (event.error === 'aborted' || event.error === 'no-speech') return;
          if (FATAL_ERRORS.has(event.error)) {
            wanted.current = false;
            setError(dictationErrorMessage(event.error));
          }
          // Any other error ends this session; `onend` starts the next one.
        };
        next.onend = () => {
          keepPending();
          setPartial('');
          if (recognizer.current !== next) return;
          // A session that ran a while was healthy; only quick failures in a row count.
          if (Date.now() - openedAt > HEALTHY_SESSION_MS) restarts.current = 0;
          if (wanted.current && restarts.current < MAX_RESTARTS) {
            restarts.current += 1;
            // A short pause: Chrome refuses a start in the same tick as the end.
            retry.current = window.setTimeout(() => {
              if (!wanted.current) return;
              const fresh = open();
              recognizer.current = fresh;
              try {
                begin(fresh, track);
                arm(fresh);
              } catch {
                fresh.onend?.();
              }
            }, 150);
            return;
          }
          if (wanted.current) {
            wanted.current = false;
            setError(dictationErrorMessage('stalled'));
          }
          clearTimers();
          setListening(false);
        };
        return next;
      };

      const first = open();
      recognizer.current = first;
      try {
        begin(first, track);
        arm(first);
        setListening(true);
      } catch {
        wanted.current = false;
        setError(dictationErrorMessage('start'));
      }
    },
    [lang, clearTimers],
  );

  useEffect(
    () => () => {
      wanted.current = false;
      clearTimers();
      if (recognizer.current !== null) {
        recognizer.current.onend = null;
        recognizer.current.abort();
      }
    },
    [clearTimers],
  );

  return useMemo(
    () => ({ supported, listening, partial, error, start, stop }),
    [supported, listening, partial, error, start, stop],
  );
}
