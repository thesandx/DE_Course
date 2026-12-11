import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MAX_RESTARTS, STALL_MS, useDictation } from './useDictation';

/**
 * A scripted stand-in for the browser's SpeechRecognition: each test says
 * when a session hears audio, sends words and ends, the way Chrome does.
 */
class FakeRecognition {
  static sessions: FakeRecognition[] = [];
  static failStart = false;

  lang = '';
  continuous = false;
  interimResults = false;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  started = 0;
  aborted = false;

  constructor() {
    FakeRecognition.sessions.push(this);
  }

  start(): void {
    if (FakeRecognition.failStart) throw new DOMException('busy', 'InvalidStateError');
    this.started += 1;
  }

  stop(): void {
    this.onend?.();
  }

  abort(): void {
    this.aborted = true;
    this.onend?.();
  }

  hear(): void {
    this.onaudiostart?.();
  }

  say(text: string, isFinal: boolean): void {
    const result = Object.assign([{ transcript: text }], { isFinal });
    this.onresult?.({ resultIndex: 0, results: [result] });
  }
}

function latest(): FakeRecognition {
  const session = FakeRecognition.sessions.at(-1);
  if (session === undefined) throw new Error('No session started');
  return session;
}

describe('useDictation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeRecognition.sessions = [];
    FakeRecognition.failStart = false;
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function begin() {
    const finals: string[] = [];
    const hearing = vi.fn();
    const hook = renderHook(() => useDictation());
    act(() => hook.result.current.start((text) => finals.push(text), undefined, hearing));
    return { hook, finals, hearing };
  }

  it('says when the microphone first hears, once', () => {
    const { hook, hearing } = begin();
    expect(hook.result.current.listening).toBe(true);
    act(() => latest().hear());
    act(() => latest().hear());
    expect(hearing).toHaveBeenCalledTimes(1);
  });

  it('keeps the unfinished words when a session ends, and starts a fresh one', () => {
    const { hook, finals } = begin();
    act(() => latest().hear());
    act(() => latest().say('I lead the data', true));
    act(() => latest().say('platform team at', false));
    expect(hook.result.current.partial).toBe('platform team at');
    const first = latest();
    act(() => first.onend?.());
    expect(finals).toEqual(['I lead the data', 'platform team at']);
    act(() => vi.advanceTimersByTime(200));
    expect(FakeRecognition.sessions).toHaveLength(2);
    expect(latest()).not.toBe(first);
    expect(latest().started).toBe(1);
    expect(hook.result.current.listening).toBe(true);
  });

  it('restarts a session that goes quiet without ending', () => {
    begin();
    act(() => latest().hear());
    const stuck = latest();
    act(() => vi.advanceTimersByTime(STALL_MS + 10));
    expect(stuck.aborted).toBe(true);
    act(() => vi.advanceTimersByTime(200));
    expect(FakeRecognition.sessions).toHaveLength(2);
  });

  it('carries on after a network blip, and stops on a blocked microphone', () => {
    const { hook } = begin();
    act(() => latest().onerror?.({ error: 'network' }));
    act(() => latest().onend?.());
    act(() => vi.advanceTimersByTime(200));
    expect(FakeRecognition.sessions).toHaveLength(2);
    expect(hook.result.current.error).toBeNull();

    act(() => latest().onerror?.({ error: 'not-allowed' }));
    act(() => latest().onend?.());
    act(() => vi.advanceTimersByTime(200));
    expect(FakeRecognition.sessions).toHaveLength(2);
    expect(hook.result.current.listening).toBe(false);
    expect(hook.result.current.error).toMatch(/blocked/);
  });

  it('gives up after quick failures in a row, with a message', () => {
    const { hook } = begin();
    for (let attempt = 0; attempt <= MAX_RESTARTS; attempt += 1) {
      act(() => latest().onend?.());
      act(() => vi.advanceTimersByTime(200));
    }
    expect(FakeRecognition.sessions).toHaveLength(MAX_RESTARTS + 1);
    expect(hook.result.current.listening).toBe(false);
    expect(hook.result.current.error).toMatch(/stopped/);
  });

  it('stops for good when the learner presses stop', () => {
    const { hook, finals } = begin();
    act(() => latest().say('last words', false));
    act(() => hook.result.current.stop());
    act(() => vi.advanceTimersByTime(STALL_MS * 2));
    expect(finals).toEqual(['last words']);
    expect(FakeRecognition.sessions).toHaveLength(1);
    expect(hook.result.current.listening).toBe(false);
    expect(hook.result.current.error).toBeNull();
  });
});
