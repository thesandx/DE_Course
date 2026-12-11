'use client';

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import {
  CLEAN_READY_MS,
  HIGH_PASS_HZ,
  matchesPin,
  NOISE_PROCESSOR,
  NOISE_SAMPLE_RATE,
  NOISE_WASM,
  NOISE_WORKLET,
  type PinnedFile,
} from '@/lib/course/spotlight/studio/clean-voice';

/**
 * Cleans the microphone's sound on the device, for the Mic Lab (ADR-0024).
 *
 * The microphone goes through a high-pass filter and the GTCRN noise model,
 * in an AudioWorklet, into a new audio track. The recorders record that track,
 * so the take, its playback and its transcript all have the clean voice. No
 * sound leaves the device for this step.
 *
 * Anything that fails here gives null, and the take records the plain mic.
 */

export interface CleanVoice {
  /** False on the server, and in a browser without AudioWorklet or Web Crypto. */
  supported: boolean;
  /** Downloads and checks the noise model early, so the first take starts sooner. */
  preload: () => void;
  /**
   * Opens the audio output. Call it in the tap, before any `await`: a phone
   * starts audio only from a tap.
   */
  prepare: () => void;
  /** Runs the microphone through the noise model. Resolves to the clean track, or null. */
  clean: (media: MediaStream) => Promise<MediaStreamTrack | null>;
  /** Stops the noise model and lets the audio output sleep. */
  release: () => void;
}

interface NoiseModel {
  /** A blob URL of the checked worklet module. */
  moduleUrl: string;
  wasm: ArrayBuffer;
}

interface Graph {
  nodes: AudioNode[];
  model: AudioWorkletNode;
  output: MediaStreamAudioDestinationNode;
}

const DOWNLOAD_TIMEOUT_MS = 20_000;
const MONO = { channelCount: 1, channelCountMode: 'explicit' } as const;
const PROBE_EVERY_MS = 40;

const noSubscribe = () => () => undefined;

function canClean(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof AudioContext !== 'undefined' &&
    typeof AudioWorkletNode !== 'undefined' &&
    typeof crypto !== 'undefined' &&
    typeof crypto.subtle !== 'undefined'
  );
}

/** The file's bytes when they match the pinned digest, or null. */
async function fetchPinned(file: PinnedFile): Promise<ArrayBuffer | null> {
  const response = await fetch(file.url, {
    credentials: 'omit',
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const bytes = await response.arrayBuffer();
  return (await matchesPin(bytes, file)) ? bytes : null;
}

let noiseModel: Promise<NoiseModel | null> | null = null;

/** Downloads and checks the model once for the page. A failure lets the next take try again. */
export function loadNoiseModel(): Promise<NoiseModel | null> {
  if (noiseModel !== null) return noiseModel;
  const loading = (async (): Promise<NoiseModel | null> => {
    try {
      const [code, wasm] = await Promise.all([fetchPinned(NOISE_WORKLET), fetchPinned(NOISE_WASM)]);
      if (code === null || wasm === null) return null;
      const moduleUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      return { moduleUrl, wasm };
    } catch {
      // Offline, blocked or slow: the take records the plain mic.
      return null;
    }
  })();
  noiseModel = loading;
  void loading.then((loaded) => {
    if (loaded === null && noiseModel === loading) noiseModel = null;
  });
  return loading;
}

/** Forgets the downloaded model. For tests. */
export function forgetNoiseModel(): void {
  noiseModel = null;
}

/**
 * Resolves true once the model makes sound. Its output is exactly zero until
 * the model has loaded in the worklet; a live microphone is never exactly zero.
 */
function waitForSound(probe: AnalyserNode, isCurrent: () => boolean): Promise<boolean> {
  const samples = new Float32Array(probe.fftSize);
  const deadline = Date.now() + CLEAN_READY_MS;
  return new Promise((resolve) => {
    const check = () => {
      if (!isCurrent()) {
        resolve(false);
        return;
      }
      probe.getFloatTimeDomainData(samples);
      if (samples.some((sample) => sample !== 0)) resolve(true);
      else if (Date.now() >= deadline) resolve(false);
      else window.setTimeout(check, PROBE_EVERY_MS);
    };
    check();
  });
}

function takeDown(graph: Graph | null): void {
  if (graph === null) return;
  graph.model.port.postMessage('destroy');
  for (const node of graph.nodes) node.disconnect();
  graph.output.stream.getTracks().forEach((track) => track.stop());
}

export function useCleanVoice(): CleanVoice {
  const supported = useSyncExternalStore(noSubscribe, canClean, () => false);
  const context = useRef<AudioContext | null>(null);
  const withModule = useRef<AudioContext | null>(null);
  const graph = useRef<Graph | null>(null);
  // Each take gets a number, so a take that ended stops waiting for its model.
  const run = useRef(0);

  const preload = useCallback(() => {
    if (canClean()) void loadNoiseModel();
  }, []);

  const prepare = useCallback(() => {
    if (!canClean()) return;
    if (context.current === null) {
      try {
        context.current = new AudioContext({
          sampleRate: NOISE_SAMPLE_RATE,
          latencyHint: 'interactive',
        });
      } catch {
        // A browser that cannot run at 48 kHz records the plain mic.
        return;
      }
    }
    context.current.resume().catch(() => undefined);
  }, []);

  const release = useCallback(() => {
    run.current += 1;
    takeDown(graph.current);
    graph.current = null;
    context.current?.suspend().catch(() => undefined);
  }, []);

  const clean = useCallback(async (media: MediaStream): Promise<MediaStreamTrack | null> => {
    const audio = context.current;
    const input = media.getAudioTracks()[0];
    if (audio === null || input === undefined) return null;
    run.current += 1;
    const mine = run.current;
    const isCurrent = () => run.current === mine;
    takeDown(graph.current);
    graph.current = null;

    const loaded = await loadNoiseModel();
    if (loaded === null || !isCurrent()) return null;
    try {
      if (withModule.current !== audio) {
        await audio.audioWorklet.addModule(loaded.moduleUrl);
        withModule.current = audio;
      }
      if (!isCurrent()) return null;
      const source = audio.createMediaStreamSource(new MediaStream([input]));
      // Mono from the first node on. The model cleans one channel, and a
      // second, silent channel would halve the level when mixed down.
      const highPass = new BiquadFilterNode(audio, {
        type: 'highpass',
        frequency: HIGH_PASS_HZ,
        ...MONO,
      });
      const model = new AudioWorkletNode(audio, NOISE_PROCESSOR, {
        ...MONO,
        outputChannelCount: [1],
        processorOptions: { maxChannels: 1, wasmBinary: loaded.wasm },
      });
      const output = audio.createMediaStreamDestination();
      output.channelCount = 1;
      const probe = new AnalyserNode(audio, { fftSize: 256 });
      source.connect(highPass).connect(model);
      model.connect(output);
      model.connect(probe);
      const built: Graph = { nodes: [source, highPass, model, probe], model, output };
      graph.current = built;

      const track = output.stream.getAudioTracks()[0];
      if (track !== undefined && (await waitForSound(probe, isCurrent))) return track;
      if (graph.current === built) {
        takeDown(built);
        graph.current = null;
      }
      return null;
    } catch {
      // The worklet or the model would not start: the take records the plain mic.
      if (isCurrent()) {
        takeDown(graph.current);
        graph.current = null;
      }
      return null;
    }
  }, []);

  // Leaving the page stops the model and closes the audio output.
  useEffect(
    () => () => {
      run.current += 1;
      takeDown(graph.current);
      graph.current = null;
      context.current?.close().catch(() => undefined);
      context.current = null;
    },
    [],
  );

  return useMemo(
    () => ({ supported, preload, prepare, clean, release }),
    [supported, preload, prepare, clean, release],
  );
}
