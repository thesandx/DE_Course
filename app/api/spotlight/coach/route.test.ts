// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_MODEL_ID } from '@/lib/assistant/models';
import { SAMPLE_TAKE } from '@/lib/course/spotlight/studio/analyse';
import type { SessionUser } from '@/services/auth.service';

const USER: SessionUser = {
  uid: 'Sp0tL1ghtUid00000000000000001',
  email: null,
  emailVerified: false,
  phoneNumber: null,
  displayName: null,
  photoUrl: null,
  signInProvider: 'google.com',
};

const requireUser = vi.fn<() => Promise<SessionUser>>();
const streamAnswer = vi.fn();

class FakeAssistantError extends Error {
  constructor(
    readonly reason: string,
    detail: string,
  ) {
    super(detail);
    this.name = 'AssistantError';
  }
}

vi.mock('@/services/auth.service', () => ({ requireUser: () => requireUser() }));
vi.mock('@/services/openrouter.service', () => ({
  AssistantError: FakeAssistantError,
  streamAnswer: (...args: unknown[]) => streamAnswer(...args),
}));
vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const { POST } = await import('./route');

function post(body: unknown): Request {
  return new Request('http://localhost/api/spotlight/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const REWRITE = { mode: 'rewrite', transcript: SAMPLE_TAKE, model: DEFAULT_MODEL_ID };
const GUEST = {
  mode: 'guest',
  guest: 0,
  turns: [{ who: 'host', text: 'What did you build last year?' }],
  model: DEFAULT_MODEL_ID,
};

describe('POST /api/spotlight/coach', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(USER);
    streamAnswer.mockImplementation(() => Promise.resolve(new Response('1) REWRITE: ...').body));
  });

  it('streams the coach rewrite as plain text', async () => {
    const response = await POST(post(REWRITE));
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toMatch(/text\/plain/);
    expect(await response.text()).toBe('1) REWRITE: ...');
    const [model, messages, , webSearch, options] = streamAnswer.mock.calls[0] ?? [];
    expect(model).toBe(DEFAULT_MODEL_ID);
    expect(webSearch).toBe(false);
    expect(options).toMatchObject({ maxTokens: 900 });
    expect(JSON.stringify(messages)).toContain('Myself Arjun');
  });

  it('plays the guest with the character from the catalogue', async () => {
    expect((await POST(post(GUEST))).status).toBe(200);
    const [, messages, , , options] = streamAnswer.mock.calls[0] ?? [];
    expect(options).toMatchObject({ maxTokens: 300 });
    expect(JSON.stringify(messages)).toContain('invented practice character');
  });

  it('refuses a learner with no session', async () => {
    const error = new Error('Sign in to continue.');
    error.name = 'UnauthenticatedError';
    requireUser.mockRejectedValue(error);
    expect((await POST(post(REWRITE))).status).toBe(401);
    expect(streamAnswer).not.toHaveBeenCalled();
  });

  it('refuses a bad body', async () => {
    expect((await POST(post({ ...REWRITE, transcript: 'too short' }))).status).toBe(400);
    expect((await POST(post({ ...REWRITE, model: 'some/expensive-model' }))).status).toBe(400);
    expect((await POST(post({ ...GUEST, guest: 99 }))).status).toBe(400);
    expect((await POST(post({ ...REWRITE, extra: true }))).status).toBe(400);
    expect((await POST(post('not json'))).status).toBe(400);
    expect(streamAnswer).not.toHaveBeenCalled();
  });

  it('turns an OpenRouter failure into a message the learner can act on', async () => {
    streamAnswer.mockRejectedValue(new FakeAssistantError('out_of_credits', 'no credit'));
    expect((await POST(post(REWRITE))).status).toBe(402);
  });

  it('slows down a learner who asks too much', async () => {
    requireUser.mockResolvedValue({ ...USER, uid: 'Sp0tL1ghtFlood000000000000001' });
    const statuses: number[] = [];
    for (let index = 0; index < 41; index += 1) statuses.push((await POST(post(GUEST))).status);
    expect(statuses[39]).toBe(200);
    expect(statuses[40]).toBe(429);
  });
});
