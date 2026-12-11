import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playCue, START_CUE, STOP_CUE, useCues } from './useCues';

/** A recording stand-in for the Web Audio API: it notes each oscillator it makes. */
class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  currentTime = 2;
  state: 'running' | 'suspended' | 'closed' = 'suspended';
  destination = {};
  notes: { hz: number; start: number; stop: number }[] = [];
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  close = vi.fn(() => {
    this.state = 'closed';
    return Promise.resolve();
  });

  constructor() {
    FakeAudioContext.made.push(this);
  }

  createOscillator() {
    const note = { hz: 0, start: 0, stop: 0 };
    this.notes.push(note);
    return {
      type: 'sine',
      frequency: { setValueAtTime: (hz: number) => (note.hz = hz) },
      connect: vi.fn(),
      start: (at: number) => (note.start = at),
      stop: (at: number) => (note.stop = at),
    };
  }

  createGain() {
    return {
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    };
  }
}

describe('the Mic Lab cues', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeAudioContext.made = [];
  });

  it('rises to start and falls to stop', () => {
    const context = new FakeAudioContext();
    playCue(context as unknown as AudioContext, START_CUE);
    expect(context.notes.map((note) => note.hz)).toEqual([587.33, 880]);
    expect(context.notes[0]?.start).toBe(2);
    expect(context.notes[1]?.start).toBeGreaterThan(2);
    context.notes = [];
    playCue(context as unknown as AudioContext, STOP_CUE);
    expect(context.notes.map((note) => note.hz)).toEqual([880, 587.33]);
  });

  it('opens the output on the tap, then plays the chime later', () => {
    vi.stubGlobal('AudioContext', FakeAudioContext);
    const { result, unmount } = renderHook(() => useCues());
    act(() => result.current.start());
    expect(FakeAudioContext.made).toHaveLength(0);
    act(() => result.current.prime());
    const context = FakeAudioContext.made[0];
    expect(context?.resume).toHaveBeenCalled();
    act(() => result.current.start());
    expect(context?.notes).toHaveLength(START_CUE.length);
    unmount();
    expect(context?.close).toHaveBeenCalled();
  });

  it('stays silent in a browser without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    const { result } = renderHook(() => useCues());
    expect(() => {
      result.current.prime();
      result.current.start();
      result.current.stop();
    }).not.toThrow();
  });
});
