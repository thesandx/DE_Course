import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CLEAN_READY_MS,
  HIGH_PASS_HZ,
  matchesPin,
  NOISE_PROCESSOR,
  NOISE_SAMPLE_RATE,
} from '@/lib/course/spotlight/studio/clean-voice';

import { forgetNoiseModel, useCleanVoice } from './useCleanVoice';

vi.mock('@/lib/course/spotlight/studio/clean-voice', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, matchesPin: vi.fn(() => Promise.resolve(true)) };
});

/** Stand-ins for the Web Audio API: just enough to build the graph and watch it. */
class FakeNode {
  connect = vi.fn((next: unknown) => next);
  disconnect = vi.fn();
}

class FakeTrack {
  kind = 'audio';
  stop = vi.fn();
}

class FakeMediaStream {
  constructor(private readonly tracks: FakeTrack[] = []) {}
  getAudioTracks() {
    return this.tracks;
  }
  getTracks() {
    return this.tracks;
  }
}

class FakeWorkletNode extends FakeNode {
  static made: FakeWorkletNode[] = [];
  port = { postMessage: vi.fn() };
  constructor(
    readonly context: unknown,
    readonly name: string,
    readonly options: {
      outputChannelCount: number[];
      processorOptions: { maxChannels: number; wasmBinary: ArrayBuffer };
    },
  ) {
    super();
    FakeWorkletNode.made.push(this);
  }
}

class FakeBiquad extends FakeNode {
  static made: FakeBiquad[] = [];
  constructor(
    readonly context: unknown,
    readonly options: Record<string, unknown>,
  ) {
    super();
    FakeBiquad.made.push(this);
  }
}

/** Reads silence until the model "loads", then a quiet room. */
class FakeAnalyser extends FakeNode {
  static silentReads = 2;
  fftSize: number;
  reads = 0;
  constructor(_context: unknown, options: { fftSize: number }) {
    super();
    this.fftSize = options.fftSize;
  }
  getFloatTimeDomainData(samples: Float32Array) {
    this.reads += 1;
    samples.fill(this.reads > FakeAnalyser.silentReads ? 0.002 : 0);
  }
}

class FakeAudioContext {
  static made: FakeAudioContext[] = [];
  audioWorklet = { addModule: vi.fn(() => Promise.resolve()) };
  output: (FakeNode & { channelCount: number; stream: FakeMediaStream }) | null = null;
  resume = vi.fn(() => Promise.resolve());
  suspend = vi.fn(() => Promise.resolve());
  close = vi.fn(() => Promise.resolve());
  constructor(readonly options: { sampleRate: number }) {
    FakeAudioContext.made.push(this);
  }
  createMediaStreamSource = vi.fn(() => new FakeNode());
  createMediaStreamDestination = vi.fn(() => {
    const node = Object.assign(new FakeNode(), {
      channelCount: 2,
      stream: new FakeMediaStream([new FakeTrack()]),
    });
    this.output = node;
    return node;
  });
}

const fetchModel = vi.fn(() => Promise.resolve(new Response(new Uint8Array([1, 2, 3]))));
const createObjectURL = vi.fn(() => 'blob:noise-model');

function mic(): MediaStream {
  return new FakeMediaStream([new FakeTrack()]) as unknown as MediaStream;
}

function stubBrowser(): void {
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('AudioWorkletNode', FakeWorkletNode);
  vi.stubGlobal('BiquadFilterNode', FakeBiquad);
  vi.stubGlobal('AnalyserNode', FakeAnalyser);
  vi.stubGlobal('MediaStream', FakeMediaStream);
  vi.stubGlobal('fetch', fetchModel);
  Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
}

describe('useCleanVoice', () => {
  beforeEach(() => {
    stubBrowser();
    vi.mocked(matchesPin).mockResolvedValue(true);
    FakeAnalyser.silentReads = 2;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    forgetNoiseModel();
    FakeAudioContext.made = [];
    FakeWorkletNode.made = [];
    FakeBiquad.made = [];
  });

  it('runs the mic through a high-pass filter and the noise model into a new track', async () => {
    const { result, unmount } = renderHook(() => useCleanVoice());
    expect(result.current.supported).toBe(true);
    act(() => result.current.prepare());
    const context = FakeAudioContext.made[0];
    expect(context?.options.sampleRate).toBe(NOISE_SAMPLE_RATE);
    expect(context?.resume).toHaveBeenCalled();

    let track: MediaStreamTrack | null = null;
    await act(async () => {
      track = await result.current.clean(mic());
    });

    expect(fetchModel).toHaveBeenCalledTimes(2);
    expect(context?.audioWorklet.addModule).toHaveBeenCalledWith('blob:noise-model');
    expect(FakeBiquad.made[0]?.options).toEqual({
      type: 'highpass',
      frequency: HIGH_PASS_HZ,
      channelCount: 1,
      channelCountMode: 'explicit',
    });
    const model = FakeWorkletNode.made[0];
    expect(model?.name).toBe(NOISE_PROCESSOR);
    expect(model?.options.processorOptions.maxChannels).toBe(1);
    expect(model?.options.outputChannelCount).toEqual([1]);
    expect(context?.output?.channelCount).toBe(1);
    expect(track).toBe(context?.output?.stream.getAudioTracks()[0]);

    act(() => result.current.release());
    expect(model?.port.postMessage).toHaveBeenCalledWith('destroy');
    expect(context?.output?.stream.getAudioTracks()[0]?.stop).toHaveBeenCalled();
    expect(context?.suspend).toHaveBeenCalled();
    unmount();
    expect(context?.close).toHaveBeenCalled();
  });

  it('loads the worklet module once for the page', async () => {
    const { result } = renderHook(() => useCleanVoice());
    act(() => result.current.prepare());
    await act(async () => {
      await result.current.clean(mic());
    });
    act(() => result.current.release());
    act(() => result.current.prepare());
    await act(async () => {
      await result.current.clean(mic());
    });
    expect(fetchModel).toHaveBeenCalledTimes(2);
    expect(FakeAudioContext.made[0]?.audioWorklet.addModule).toHaveBeenCalledTimes(1);
    expect(FakeWorkletNode.made).toHaveLength(2);
  });

  it('gives up and frees the model when it makes no sound in time', async () => {
    vi.useFakeTimers();
    FakeAnalyser.silentReads = Number.POSITIVE_INFINITY;
    const { result } = renderHook(() => useCleanVoice());
    act(() => result.current.prepare());
    let track: MediaStreamTrack | null = mic().getAudioTracks()[0] ?? null;
    await act(async () => {
      const cleaning = result.current.clean(mic());
      await vi.advanceTimersByTimeAsync(CLEAN_READY_MS + 100);
      track = await cleaning;
    });
    expect(track).toBeNull();
    expect(FakeWorkletNode.made[0]?.port.postMessage).toHaveBeenCalledWith('destroy');
  });

  it('refuses a model file that does not match its pin, and tries again next time', async () => {
    vi.mocked(matchesPin).mockResolvedValue(false);
    const { result } = renderHook(() => useCleanVoice());
    act(() => result.current.prepare());
    let track: MediaStreamTrack | null = null;
    await act(async () => {
      track = await result.current.clean(mic());
    });
    expect(track).toBeNull();
    expect(FakeWorkletNode.made).toHaveLength(0);
    expect(createObjectURL).not.toHaveBeenCalled();

    vi.mocked(matchesPin).mockResolvedValue(true);
    await act(async () => {
      track = await result.current.clean(mic());
    });
    expect(track).not.toBeNull();
    expect(fetchModel).toHaveBeenCalledTimes(4);
  });

  it('records the plain mic in a browser without AudioWorklet', async () => {
    vi.stubGlobal('AudioWorkletNode', undefined);
    const { result } = renderHook(() => useCleanVoice());
    expect(result.current.supported).toBe(false);
    act(() => {
      result.current.preload();
      result.current.prepare();
    });
    let track: MediaStreamTrack | null = null;
    await act(async () => {
      track = await result.current.clean(mic());
    });
    expect(track).toBeNull();
    expect(fetchModel).not.toHaveBeenCalled();
    expect(FakeAudioContext.made).toHaveLength(0);
  });
});
