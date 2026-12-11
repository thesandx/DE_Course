// @vitest-environment node

import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { NewTakeInput } from '@/lib/course/spotlight/studio/take-schema';
import { takeNumbers } from '@/lib/course/spotlight/studio/takes';
import { UploadRejectedError } from '@/lib/storage-paths';
import { getFirestore } from '@/services/firestore.client';

/**
 * Mic Lab takes against the real Firestore emulator: save, list newest first
 * (which needs the composite index in firestore.indexes.json in production),
 * feedback, the video and sound records, the transcript made from the sound,
 * and the soft remove. The bucket and the speech-to-text model are fakes: the
 * emulator has no Cloud Storage. Skipped without
 * `FIRESTORE_EMULATOR_HOST`; run with `pnpm test:emulator`.
 */

const saveObject = vi.fn<(path: string, bytes: Uint8Array, type: string) => Promise<void>>();
const createSignedReadUrl = vi.fn<(path: string, ttl: number) => Promise<string>>();
const readObject = vi.fn<(path: string, maxBytes: number) => Promise<Uint8Array | null>>();
const transcribeSpeech =
  vi.fn<(audio: Uint8Array, format: string) => Promise<{ text: string; model: string }>>();

vi.mock('@/services/storage.service', () => ({
  saveObject: (path: string, bytes: Uint8Array, type: string) => saveObject(path, bytes, type),
  createSignedReadUrl: (path: string, ttl: number) => createSignedReadUrl(path, ttl),
  readObject: (path: string, maxBytes: number) => readObject(path, maxBytes),
}));
vi.mock('@/services/openrouter.service', () => ({
  transcribeSpeech: (audio: Uint8Array, format: string) => transcribeSpeech(audio, format),
}));

const {
  createTake,
  listTakes,
  removeTake,
  saveTakeAudio,
  saveTakeVideo,
  takeAudioUrl,
  takeVideoUrl,
  transcribeTake,
  updateTake,
} = await import('@/services/take.service');

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST ?? '';
const describeEmulator = emulatorHost === '' ? describe.skip : describe;

function uid(): string {
  return crypto.randomUUID().replaceAll('-', '').slice(0, 28);
}

function input(recordedAt: string, score = 70): NewTakeInput {
  return {
    recordedAt,
    topic: 'Free topic',
    seconds: 120,
    transcript: 'I lead the data platform team.',
    ...takeNumbers(null),
    words: 6,
    score,
  };
}

const WEBM = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]);

describeEmulator('Mic Lab takes (emulator)', () => {
  beforeEach(() => {
    saveObject.mockReset().mockResolvedValue(undefined);
    createSignedReadUrl.mockReset().mockResolvedValue('https://storage.example/signed');
    readObject.mockReset().mockResolvedValue(WEBM);
    transcribeSpeech.mockReset().mockResolvedValue({
      text: 'Um, so (laughs) I lead the data platform team at a payments company.',
      model: 'elevenlabs/scribe-v2',
    });
  });

  afterAll(async () => {
    await getFirestore().terminate();
  });

  it('saves takes and lists them newest first, for their owner only', async () => {
    const owner = uid();
    const older = await createTake(owner, input('2026-12-10T09:00:00.000Z', 40));
    const newer = await createTake(owner, input('2026-12-11T09:00:00.000Z', 80));
    expect(newer).toMatchObject({ video: null, feedback: null, chat: [], score: 80 });

    const page = await listTakes(owner);
    expect(page.takes.map((take) => take.id)).toEqual([newer.id, older.id]);
    expect(page.nextCursor).toBeNull();
    expect((await listTakes(uid())).takes).toEqual([]);
  });

  it('keeps the feedback and the follow-ups on the take', async () => {
    const owner = uid();
    const take = await createTake(owner, input('2026-12-11T09:00:00.000Z'));
    await updateTake(owner, take.id, { feedback: '1) PACE: good.' });
    const updated = await updateTake(owner, take.id, {
      chat: [
        { who: 'learner', text: 'How do I open?' },
        { who: 'coach', text: 'Lead with the number.' },
      ],
    });
    expect(updated.feedback).toBe('1) PACE: good.');
    expect(updated.chat).toHaveLength(2);
    await expect(updateTake(uid(), take.id, { feedback: 'x' })).rejects.toMatchObject({
      name: 'TakeNotFoundError',
    });
  });

  it("stores a video under the owner's folder and signs it for playback", async () => {
    const owner = uid();
    const take = await createTake(owner, input('2026-12-11T09:00:00.000Z'));
    expect(await takeVideoUrl(owner, take.id)).toBeNull();

    const saved = await saveTakeVideo(owner, take.id, WEBM, 'video/webm');
    expect(saved.video).toEqual({ type: 'video/webm', bytes: WEBM.byteLength });
    expect(saveObject).toHaveBeenCalledWith(
      `take-videos/${owner}/${take.id}.webm`,
      WEBM,
      'video/webm',
    );
    expect(await takeVideoUrl(owner, take.id)).toBe('https://storage.example/signed');

    await expect(
      saveTakeVideo(owner, take.id, new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'video/webm'),
    ).rejects.toBeInstanceOf(UploadRejectedError);
    await expect(saveTakeVideo(uid(), take.id, WEBM, 'video/webm')).rejects.toMatchObject({
      name: 'TakeNotFoundError',
    });
  });

  it("stores the sound under the owner's folder and makes the transcript from it", async () => {
    const owner = uid();
    const take = await createTake(owner, {
      ...input('2026-12-11T09:00:00.000Z'),
      transcriptSource: 'live',
    });
    expect(take).toMatchObject({ audio: null, transcriptSource: 'live' });
    expect(await takeAudioUrl(owner, take.id)).toBeNull();
    await expect(
      transcribeTake(owner, take.id, new AbortController().signal),
    ).rejects.toMatchObject({ name: 'TakeHasNoAudioError' });

    const saved = await saveTakeAudio(owner, take.id, WEBM, 'audio/webm');
    expect(saved.audio).toEqual({ type: 'audio/webm', bytes: WEBM.byteLength });
    expect(saveObject).toHaveBeenCalledWith(
      `take-audio/${owner}/${take.id}.webm`,
      WEBM,
      'audio/webm',
    );
    expect(await takeAudioUrl(owner, take.id)).toBe('https://storage.example/signed');

    const { take: transcribed, heard } = await transcribeTake(
      owner,
      take.id,
      new AbortController().signal,
    );
    expect(heard).toBe(true);
    expect(readObject).toHaveBeenCalledWith(
      `take-audio/${owner}/${take.id}.webm`,
      expect.any(Number),
    );
    expect(transcribeSpeech).toHaveBeenCalledWith(WEBM, 'webm');
    expect(transcribed).toMatchObject({
      transcript: 'Um, so I lead the data platform team at a payments company.',
      transcriptSource: 'recording',
      words: 12,
    });
    expect(transcribed.fillersPerMinute).toBeGreaterThan(0);

    // A model that hears nothing leaves the take as it was.
    transcribeSpeech.mockResolvedValue({ text: '  ', model: 'elevenlabs/scribe-v2' });
    const silent = await transcribeTake(owner, take.id, new AbortController().signal);
    expect(silent.heard).toBe(false);
    expect(silent.take.transcript).toBe(transcribed.transcript);

    await expect(
      saveTakeAudio(owner, take.id, new Uint8Array([0x49, 0x44, 0x33, 4]), 'audio/webm'),
    ).rejects.toBeInstanceOf(UploadRejectedError);
    await expect(saveTakeAudio(uid(), take.id, WEBM, 'audio/webm')).rejects.toMatchObject({
      name: 'TakeNotFoundError',
    });
  });

  it('hides a removed take from the list', async () => {
    const owner = uid();
    const take = await createTake(owner, input('2026-12-11T09:00:00.000Z'));
    await removeTake(owner, take.id);
    expect((await listTakes(owner)).takes).toEqual([]);
    await expect(removeTake(owner, take.id)).rejects.toMatchObject({ name: 'TakeNotFoundError' });
  });
});
