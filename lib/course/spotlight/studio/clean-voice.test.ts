import { describe, expect, it } from 'vitest';

import {
  matchesPin,
  NOISE_MODEL_VERSION,
  NOISE_WASM,
  NOISE_WORKLET,
  type PinnedFile,
  toHex,
} from './clean-voice';

const ABC: PinnedFile = {
  url: 'https://example.test/abc',
  // The SHA-256 of "abc", from FIPS 180-2.
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
};

function bytes(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer as ArrayBuffer;
}

describe('the clean-voice noise model pin', () => {
  it('writes a digest as lowercase hex', () => {
    expect(toHex(new Uint8Array([0, 15, 16, 255]).buffer)).toBe('000f10ff');
  });

  it('accepts only the bytes that match the pinned digest', async () => {
    await expect(matchesPin(bytes('abc'), ABC)).resolves.toBe(true);
    await expect(matchesPin(bytes('abd'), ABC)).resolves.toBe(false);
  });

  it('pins both files to one exact version on the CDN', () => {
    for (const file of [NOISE_WORKLET, NOISE_WASM]) {
      expect(file.url).toContain(`@sapphi-red/web-noise-suppressor@${NOISE_MODEL_VERSION}/`);
      expect(file.url.startsWith('https://cdn.jsdelivr.net/')).toBe(true);
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(NOISE_MODEL_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
