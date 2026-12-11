'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';

/**
 * Short sound cues for the Mic Lab, made with the Web Audio API: a rising
 * two-note chime when the microphone is really listening, and a falling one
 * when the take stops. No sound file is loaded.
 *
 * Phones only play sound that a tap started, so `prime` must run inside the
 * tap's handler. The cue itself can play later, when the microphone is ready.
 * A browser without Web Audio stays silent.
 */

export interface Cues {
  /** Opens the audio output. Call it in the tap that starts a take. */
  prime: () => void;
  /** The "listening now" chime. */
  start: () => void;
  /** The "take stopped" chime. */
  stop: () => void;
}

/** One note of a cue: its pitch, when it starts after the cue begins, and how long it rings. */
export interface CueNote {
  hz: number;
  at: number;
  seconds: number;
}

/** D5 then A5, rising: "go". */
export const START_CUE: readonly CueNote[] = [
  { hz: 587.33, at: 0, seconds: 0.18 },
  { hz: 880, at: 0.11, seconds: 0.26 },
];

/** A5 then D5, falling: "done". */
export const STOP_CUE: readonly CueNote[] = [
  { hz: 880, at: 0, seconds: 0.16 },
  { hz: 587.33, at: 0.1, seconds: 0.24 },
];

/** Soft: a cue, not an alarm. */
const PEAK_GAIN = 0.16;

type AudioContextClass = new () => AudioContext;

function audioContextClass(): AudioContextClass | undefined {
  if (typeof window === 'undefined') return undefined;
  const scope = window as unknown as {
    AudioContext?: AudioContextClass;
    webkitAudioContext?: AudioContextClass;
  };
  return scope.AudioContext ?? scope.webkitAudioContext;
}

/** Plays the notes of a cue on the context, from now. */
export function playCue(context: AudioContext, notes: readonly CueNote[]): void {
  const now = context.currentTime;
  for (const note of notes) {
    const at = now + note.at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(note.hz, at);
    // A fast rise and a smooth fall, so the note has no click.
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + note.seconds);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + note.seconds + 0.02);
  }
}

export function useCues(): Cues {
  const context = useRef<AudioContext | null>(null);

  const prime = useCallback(() => {
    const Context = audioContextClass();
    if (Context === undefined) return;
    try {
      context.current ??= new Context();
      if (context.current.state === 'suspended') void context.current.resume();
    } catch {
      // No audio output: the take goes on without its cues.
      context.current = null;
    }
  }, []);

  const play = useCallback((notes: readonly CueNote[]) => {
    const current = context.current;
    if (current === null || current.state === 'closed') return;
    try {
      playCue(current, notes);
    } catch {
      // A cue is a nicety; a failure must not stop the take.
    }
  }, []);

  const start = useCallback(() => play(START_CUE), [play]);
  const stop = useCallback(() => play(STOP_CUE), [play]);

  useEffect(
    () => () => {
      void context.current?.close().catch(() => undefined);
      context.current = null;
    },
    [],
  );

  return useMemo(() => ({ prime, start, stop }), [prime, start, stop]);
}
