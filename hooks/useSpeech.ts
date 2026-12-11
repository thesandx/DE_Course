'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

/**
 * Text-to-speech with the browser's own `speechSynthesis`, for the model
 * lines of the Spotlight studio. Every current browser has it; the voices
 * come from the device. See ADR-0021.
 */

const noSubscribe = () => () => undefined;

function synthesis(): SpeechSynthesis | undefined {
  return typeof window === 'undefined' || !('speechSynthesis' in window)
    ? undefined
    : window.speechSynthesis;
}

/** An English voice from the device: US first, then British, then any English. */
function englishVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return (
    voices.find((voice) => voice.lang === 'en-US') ??
    voices.find((voice) => voice.lang === 'en-GB') ??
    voices.find((voice) => voice.lang.startsWith('en'))
  );
}

export interface Speech {
  /** False on the server, and in a browser without text-to-speech. */
  supported: boolean;
  speaking: boolean;
  /** Reads the text aloud at `rate` (0.7 to 1.5). Stops anything already playing. */
  speak: (text: string, rate?: number) => void;
  stop: () => void;
}

export function useSpeech(): Speech {
  const supported = useSyncExternalStore(
    noSubscribe,
    () => synthesis() !== undefined,
    () => false,
  );
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => {
    synthesis()?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string, rate = 1) => {
    const engine = synthesis();
    if (engine === undefined) return;
    engine.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 1900));
    const voice = englishVoice(engine.getVoices());
    if (voice !== undefined) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'en-US';
    utterance.rate = Math.max(0.7, Math.min(1.5, rate));
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    engine.speak(utterance);
  }, []);

  useEffect(() => () => synthesis()?.cancel(), []);

  return useMemo(() => ({ supported, speaking, speak, stop }), [supported, speaking, speak, stop]);
}
