// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_MODEL_ID } from '@/lib/assistant/models';
import { getMockLoop, planMock } from '@/lib/course/mock';
import type { SessionUser } from '@/services/auth.service';

const USER: SessionUser = {
  uid: 'p4Kd8sLpQr2WxYz7Ab1Cd4Ef6Gh0',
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
  return new Request('http://localhost/api/mock/packet', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const SEED = 4242;
const loop = getMockLoop('quick');
if (loop === undefined) throw new Error('The quick loop is missing.');
const plan = planMock(loop, SEED);
const DESIGN_TEXT =
  'Start with the event rate, about 12k events a second at peak, then dedupe on the event id.';

function body(overrides: Partial<{ seed: number; loop: string }> = {}) {
  return {
    loop: 'quick',
    seed: SEED,
    model: DEFAULT_MODEL_ID,
    ...overrides,
    rounds: plan.map((planned, index) => ({
      timedOut: false,
      usedMinutes: 15,
      questions: planned.problems.map((problem) => ({
        slug: problem.slug,
        written: index === 2 ? DESIGN_TEXT : '',
        hints: 0,
        tests: null,
        covered: index === 2 ? [0, 1] : [],
        pipGraded: false,
      })),
    })),
  };
}

function modelSays(value: unknown): void {
  streamAnswer.mockResolvedValue(new Response(JSON.stringify(value)).body);
}

describe('POST /api/mock/packet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(USER);
    modelSays({
      rounds: [
        {
          round: 1,
          headline: 'No query.',
          level: 'below',
          evidence: [],
          concerns: ['No solution.'],
        },
        { round: 2, headline: 'No code.', level: 'below', evidence: [], concerns: [] },
        {
          round: 3,
          headline: 'Sized the load first.',
          level: 'above',
          evidence: [
            { question: 1, note: 'Sized the load.', quote: 'about 12k events a second at peak' },
            { question: 1, note: 'Invented.', quote: 'a dead-letter queue with replay' },
          ],
          concerns: [],
        },
      ],
      committee: 'Design shows numbers; coding rounds are empty.',
      improve: [
        {
          fix: 'Submit something in every coding round.',
          say: 'Let me get a correct version first.',
        },
      ],
    });
  });

  it('plans the questions again, rates from the scores and keeps only quoted evidence', async () => {
    const response = await POST(post(body()));
    expect(response.status).toBe(200);
    const packet = (await response.json()) as {
      rounds: { level: string; evidence: unknown[] }[];
      committee: string;
    };
    expect(packet.rounds).toHaveLength(3);
    expect(packet.rounds[2]?.evidence).toEqual([
      { note: 'Sized the load.', quote: 'about 12k events a second at peak' },
    ]);
    expect(packet.rounds[0]?.level).toBe('below');
    const sent = JSON.stringify(streamAnswer.mock.calls[0]?.[1]);
    expect(sent).toContain(plan[2]?.problems[0]?.signals[0] ?? 'missing');
    expect(sent).toContain('rating: No hire');
    expect(streamAnswer.mock.calls[0]?.[4]).toMatchObject({ reasoningEffort: 'low' });
  });

  it('refuses answers that do not match the loop’s questions', async () => {
    const other = { ...body(), rounds: body().rounds.slice(0, 2) };
    const response = await POST(post(other));
    expect(response.status).toBe(400);
    expect(streamAnswer).not.toHaveBeenCalled();
  });

  it('answers 404 for an unknown loop and 502 when the model writes no packet', async () => {
    expect((await POST(post(body({ loop: 'nope' })))).status).toBe(404);
    modelSays({ nothing: true });
    const response = await POST(post(body()));
    expect(response.status).toBe(502);
  });

  it('maps a model failure to its message', async () => {
    streamAnswer.mockRejectedValue(new FakeAssistantError('out_of_credits', '402'));
    const response = await POST(post(body()));
    expect(response.status).toBe(402);
  });
});
