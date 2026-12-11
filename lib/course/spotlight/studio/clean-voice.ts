/**
 * The noise model that cleans a Mic Lab take's sound on the learner's device,
 * and where it comes from. ADR-0024 records the choice.
 *
 * GTCRN is a small speech-enhancement network (about 50 thousand weights). It
 * runs in an AudioWorklet from the MIT-licensed `@sapphi-red/web-noise-suppressor`
 * package. The browser loads two files from the CDN once, then keeps them. The
 * page checks each file against the SHA-256 digest below before it runs it, so
 * a changed file on the CDN cannot run here.
 */

export const NOISE_MODEL_VERSION = '0.4.2';

const BASE = `https://cdn.jsdelivr.net/npm/@sapphi-red/web-noise-suppressor@${NOISE_MODEL_VERSION}/dist`;

export interface PinnedFile {
  url: string;
  /** Lowercase hex SHA-256 of the file's bytes. */
  sha256: string;
}

/** The AudioWorklet module: the GTCRN processor and its WebAssembly glue. */
export const NOISE_WORKLET: PinnedFile = {
  url: `${BASE}/gtcrn/workletProcessor.js`,
  sha256: '6d953111d7baac2712300f2706fd0327a3d3104a5f4fecd1ae6a31daed67098f',
};

/** The model and its runtime, compiled to WebAssembly (about 200 KB). */
export const NOISE_WASM: PinnedFile = {
  url: `${BASE}/gtcrn.wasm`,
  sha256: '01a5286ddaa1ce6d0dd5510bd9241f3bf0cc727a05d5767ae6881d85d9983719',
};

/** The name the worklet module registers its processor under. */
export const NOISE_PROCESSOR = '@sapphi-red/web-noise-suppressor/gtcrn';

/** GTCRN runs at 16 or 48 kHz. 48 kHz keeps the recording at the microphone's rate. */
export const NOISE_SAMPLE_RATE = 48_000;

/** Cuts rumble below the voice, such as a fan's hum or a hand on the phone. */
export const HIGH_PASS_HZ = 80;

/**
 * The model loads in the worklet after the node exists, and its output is
 * silent until then. A take waits this long for sound from the model, then
 * records the plain microphone instead.
 */
export const CLEAN_READY_MS = 2_500;

/** The lowercase hex form of a digest. */
export function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** True when `bytes` hash to the file's pinned digest. */
export async function matchesPin(bytes: ArrayBuffer, file: PinnedFile): Promise<boolean> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return toHex(digest) === file.sha256;
}
