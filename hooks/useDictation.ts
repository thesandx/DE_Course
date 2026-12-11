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
 */

/** The part of the Web Speech API this hook uses. TypeScript's DOM types do not declare it. */
interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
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

/** The message for a recognition error, in the learner's words. */
export function dictationErrorMessage(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return 'Microphone access was declined. You can still type or paste below.';
  }
  if (code === 'no-speech') return 'No speech was heard. Press the mic and speak again.';
  if (code === 'audio-capture')
    return 'No microphone was found. You can still type or paste below.';
  if (code === 'network')
    return 'Speech-to-text needs a connection. You can still type or paste below.';
  return 'The mic could not start here. You can still type or paste below.';
}

export interface Dictation {
  /** False on the server, and in a browser without speech-to-text. */
  supported: boolean;
  listening: boolean;
  /** The words heard so far that are not final yet. */
  partial: string;
  error: string | null;
  /** Starts listening. Each final phrase goes to `onFinal`. */
  start: (onFinal: (text: string) => void) => void;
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

  const stop = useCallback(() => {
    wanted.current = false;
    recognizer.current?.stop();
  }, []);

  const start = useCallback(
    (onFinal: (text: string) => void) => {
      const Recognition = recognizerClass();
      if (Recognition === undefined) return;
      recognizer.current?.abort();
      const next = new Recognition();
      next.lang = lang;
      next.continuous = true;
      next.interimResults = true;
      next.onresult = (event) => {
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
        setPartial(interim.trim());
      };
      next.onerror = (event) => {
        if (event.error === 'aborted') return;
        if (event.error !== 'no-speech') wanted.current = false;
        setError(dictationErrorMessage(event.error));
      };
      next.onend = () => {
        setPartial('');
        if (wanted.current) {
          try {
            next.start();
            return;
          } catch {
            wanted.current = false;
          }
        }
        setListening(false);
      };
      recognizer.current = next;
      wanted.current = true;
      setError(null);
      setPartial('');
      try {
        next.start();
        setListening(true);
      } catch {
        wanted.current = false;
        setError(dictationErrorMessage('start'));
      }
    },
    [lang],
  );

  useEffect(
    () => () => {
      wanted.current = false;
      recognizer.current?.abort();
    },
    [],
  );

  return useMemo(
    () => ({ supported, listening, partial, error, start, stop }),
    [supported, listening, partial, error, start, stop],
  );
}
