// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SavedTake } from '@/lib/course/spotlight/studio/takes';
import { UploadRejectedError } from '@/lib/storage-paths';
import type { SessionUser } from '@/services/auth.service';

const USER = { uid: 'Sp0tL1ghtUid00000000000000001' } as SessionUser;
const ID = 'AbCdEfGhIjKlMnOpQrSt';

function unauthenticated(): Error {
  const error = new Error('Sign in to continue.');
  error.name = 'UnauthenticatedError';
  return error;
}

function notFound(): Error {
  const error = new Error('That take is not in your account.');
  error.name = 'TakeNotFoundError';
  return error;
}

const TAKE: SavedTake = {
  id: ID,
  recordedAt: '2026-12-11T09:00:00.000Z',
  topic: 'Free topic',
  seconds: 120,
  transcript: 'I build data platforms.',
  words: 4,
  wpm: 2,
  fillersPerMinute: 0,
  hedgesPer100: 0,
  indiaPhrases: 0,
  score: 70,
  transcriptSource: 'live',
  video: null,
  audio: null,
  feedback: null,
  chat: [],
};

const requireUser = vi.fn<() => Promise<SessionUser>>();
const getCurrentUser = vi.fn<() => Promise<SessionUser | null>>();
const listTakes = vi.fn();
const createTake = vi.fn();
const updateTake = vi.fn();
const removeTake = vi.fn();
const saveTakeVideo = vi.fn();
const takeVideoUrl = vi.fn();
const saveTakeAudio = vi.fn();
const takeAudioUrl = vi.fn();
const transcribeTake = vi.fn();

const errors = vi.hoisted(() => {
  class TakeHasNoAudioError extends Error {
    constructor() {
      super('This take has no recording of its sound in your account.');
      this.name = 'TakeHasNoAudioError';
    }
  }
  class AssistantError extends Error {
    readonly reason: string;
    constructor(reason: string, detail: string) {
      super(detail);
      this.name = 'AssistantError';
      this.reason = reason;
    }
  }
  return { TakeHasNoAudioError, AssistantError };
});

vi.mock('@/services/auth.service', () => ({
  requireUser: () => requireUser(),
  getCurrentUser: () => getCurrentUser(),
}));
vi.mock('@/services/take.service', () => ({
  listTakes: (...args: unknown[]) => listTakes(...args),
  createTake: (...args: unknown[]) => createTake(...args),
  updateTake: (...args: unknown[]) => updateTake(...args),
  removeTake: (...args: unknown[]) => removeTake(...args),
  saveTakeVideo: (...args: unknown[]) => saveTakeVideo(...args),
  takeVideoUrl: (...args: unknown[]) => takeVideoUrl(...args),
  saveTakeAudio: (...args: unknown[]) => saveTakeAudio(...args),
  takeAudioUrl: (...args: unknown[]) => takeAudioUrl(...args),
  transcribeTake: (...args: unknown[]) => transcribeTake(...args),
  TakeHasNoAudioError: errors.TakeHasNoAudioError,
}));
vi.mock('@/services/openrouter.service', () => ({ AssistantError: errors.AssistantError }));
vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const takes = await import('./route');
const one = await import('./[id]/route');
const video = await import('./[id]/video/route');
const audio = await import('./[id]/audio/route');
const transcribe = await import('./[id]/transcribe/route');

const context = (id = ID) => ({ params: Promise.resolve({ id }) });
const url = (path = '') => `http://localhost/api/spotlight/takes${path}`;

function json(method: string, body: unknown, path = ''): Request {
  return new Request(url(path), {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const NEW_TAKE = {
  recordedAt: '2026-12-11T09:00:00.000Z',
  topic: 'Free topic',
  seconds: 120,
  transcript: 'I build data platforms.',
  words: 4,
  wpm: 2,
  fillersPerMinute: 0,
  hedgesPer100: 0,
  indiaPhrases: 0,
  score: 70,
};

const WEBM = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]);

describe('the takes routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(USER);
    getCurrentUser.mockResolvedValue(USER);
    listTakes.mockResolvedValue({ takes: [TAKE], nextCursor: null });
    createTake.mockResolvedValue(TAKE);
    updateTake.mockResolvedValue({ ...TAKE, feedback: '1) PACE: good.' });
    removeTake.mockResolvedValue(undefined);
    saveTakeVideo.mockResolvedValue({ ...TAKE, video: { type: 'video/webm', bytes: 8 } });
    takeVideoUrl.mockResolvedValue('https://storage.example/signed');
    saveTakeAudio.mockResolvedValue({ ...TAKE, audio: { type: 'audio/webm', bytes: 8 } });
    takeAudioUrl.mockResolvedValue('https://storage.example/signed-audio');
    transcribeTake.mockResolvedValue({
      take: { ...TAKE, transcript: 'Um, I build data platforms.', transcriptSource: 'recording' },
      heard: true,
    });
  });

  it("lists the session's own takes, with a checked cursor", async () => {
    const response = await takes.GET(new Request(url('?cursor=' + ID)));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ takes: [{ id: ID }], nextCursor: null });
    expect(listTakes).toHaveBeenCalledWith(USER.uid, ID);
    expect((await takes.GET(new Request(url('?cursor=../x')))).status).toBe(400);
  });

  it('saves a take for the session, and refuses a bad body', async () => {
    const response = await takes.POST(json('POST', NEW_TAKE));
    expect(response.status).toBe(201);
    expect(createTake).toHaveBeenCalledWith(USER.uid, NEW_TAKE);
    expect((await takes.POST(json('POST', { ...NEW_TAKE, ownerId: 'x' }))).status).toBe(400);
    expect((await takes.POST(json('POST', 'not json'))).status).toBe(400);
  });

  it('refuses every call without a session', async () => {
    requireUser.mockRejectedValue(unauthenticated());
    getCurrentUser.mockResolvedValue(null);
    expect((await takes.GET(new Request(url()))).status).toBe(401);
    expect((await takes.POST(json('POST', NEW_TAKE))).status).toBe(401);
    expect((await one.PATCH(json('PATCH', { feedback: 'x' }, `/${ID}`), context())).status).toBe(
      401,
    );
    expect((await one.DELETE(new Request(url(`/${ID}`)), context())).status).toBe(401);
    expect((await video.GET(new Request(url(`/${ID}/video`)), context())).status).toBe(401);
    expect((await audio.GET(new Request(url(`/${ID}/audio`)), context())).status).toBe(401);
    const post = new Request(url(`/${ID}/transcribe`), { method: 'POST' });
    expect((await transcribe.POST(post, context())).status).toBe(401);
    expect(createTake).not.toHaveBeenCalled();
    expect(transcribeTake).not.toHaveBeenCalled();
  });

  it('saves feedback on a take, and answers 404 for a take that is not yours', async () => {
    const response = await one.PATCH(json('PATCH', { feedback: '1) PACE: good.' }), context());
    expect(response.status).toBe(200);
    expect(updateTake).toHaveBeenCalledWith(USER.uid, ID, { feedback: '1) PACE: good.' });
    updateTake.mockRejectedValue(notFound());
    expect((await one.PATCH(json('PATCH', { feedback: 'x' }), context())).status).toBe(404);
    expect((await one.PATCH(json('PATCH', {}), context())).status).toBe(400);
    expect((await one.PATCH(json('PATCH', { feedback: 'x' }), context('a/b'))).status).toBe(404);
  });

  it('removes a take softly', async () => {
    expect((await one.DELETE(new Request(url(`/${ID}`)), context())).status).toBe(204);
    expect(removeTake).toHaveBeenCalledWith(USER.uid, ID);
  });

  it('stores a WebM video, and refuses another type or a rejected file', async () => {
    const put = (type: string, body: BodyInit = WEBM) =>
      new Request(url(`/${ID}/video`), {
        method: 'PUT',
        headers: { 'Content-Type': type },
        body,
      });
    const response = await video.PUT(put('video/webm;codecs=vp9,opus'), context());
    expect(response.status).toBe(200);
    expect(saveTakeVideo).toHaveBeenCalledWith(USER.uid, ID, expect.any(Uint8Array), 'video/webm');
    expect((await video.PUT(put('image/png'), context())).status).toBe(415);
    saveTakeVideo.mockRejectedValue(new UploadRejectedError('That is not a WebM or MP4 video.'));
    expect((await video.PUT(put('video/webm'), context())).status).toBe(400);
  });

  it('plays a video through a short-lived signed URL', async () => {
    const response = await video.GET(new Request(url(`/${ID}/video`)), context());
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('https://storage.example/signed');
    takeVideoUrl.mockResolvedValue(null);
    expect((await video.GET(new Request(url(`/${ID}/video`)), context())).status).toBe(404);
    takeVideoUrl.mockRejectedValue(notFound());
    expect((await video.GET(new Request(url(`/${ID}/video`)), context())).status).toBe(404);
  });

  it('stores the sound of a take, and refuses another type or a rejected file', async () => {
    const put = (type: string) =>
      new Request(url(`/${ID}/audio`), {
        method: 'PUT',
        headers: { 'Content-Type': type },
        body: WEBM,
      });
    const response = await audio.PUT(put('audio/webm;codecs=opus'), context());
    expect(response.status).toBe(200);
    expect(saveTakeAudio).toHaveBeenCalledWith(USER.uid, ID, expect.any(Uint8Array), 'audio/webm');
    expect((await audio.PUT(put('audio/wav'), context())).status).toBe(415);
    expect((await audio.PUT(put('video/webm'), context())).status).toBe(415);
    saveTakeAudio.mockRejectedValue(new UploadRejectedError('That is not a WebM recording.'));
    expect((await audio.PUT(put('audio/webm'), context())).status).toBe(400);
    expect((await audio.PUT(put('audio/webm'), context('a/b'))).status).toBe(404);
  });

  it('plays the sound through a short-lived signed URL', async () => {
    const response = await audio.GET(new Request(url(`/${ID}/audio`)), context());
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('https://storage.example/signed-audio');
    takeAudioUrl.mockResolvedValue(null);
    expect((await audio.GET(new Request(url(`/${ID}/audio`)), context())).status).toBe(404);
  });

  it("makes a take's transcript from its stored sound, for the session's own take", async () => {
    const post = () => new Request(url(`/${ID}/transcribe`), { method: 'POST' });
    const response = await transcribe.POST(post(), context());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      heard: true,
      take: { transcriptSource: 'recording' },
    });
    expect(transcribeTake).toHaveBeenCalledWith(USER.uid, ID, expect.any(AbortSignal));
    expect((await transcribe.POST(post(), context('../x'))).status).toBe(404);
  });

  it.each([
    [new errors.TakeHasNoAudioError(), 409],
    [new errors.AssistantError('model_blocked', 'banned'), 503],
    [new errors.AssistantError('out_of_credits', 'empty'), 402],
    [new errors.AssistantError('upstream', 'timeout'), 502],
  ])('answers %s with %i, and keeps the take as it was', async (error, status) => {
    transcribeTake.mockRejectedValue(error);
    const response = await transcribe.POST(
      new Request(url(`/${ID}/transcribe`), { method: 'POST' }),
      context(),
    );
    expect(response.status).toBe(status);
    const body = (await response.json()) as { message: string };
    expect(body.message).not.toContain('banned');
  });
});
