// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SessionUser } from '@/services/auth.service';

const USER: SessionUser = {
  uid: 'k3Jd8sLpQr2WxYz7Ab1Cd4Ef6Gh9',
  email: null,
  emailVerified: false,
  phoneNumber: '+919876543210',
  displayName: null,
  photoUrl: null,
  signInProvider: 'phone',
};

const CATALOGUE = [
  {
    id: 'deepseek/deepseek-v4.1-flash-1214',
    label: 'DeepSeek V4.1 Flash 1214',
    note: '$0.03 in · $0.50 out per M',
    images: true,
    provider: 'deepseek',
    inputPrice: 0.034,
    outputPrice: 0.5,
    added: '2026-12-14',
    isNew: true,
  },
  {
    id: 'anthropic/claude-sonnet-5.5',
    label: 'Claude Sonnet 5.5',
    note: '$2 in · $10 out per M',
    images: true,
    provider: 'anthropic',
    inputPrice: 2,
    outputPrice: 10,
    added: '2026-10-08',
    isNew: false,
  },
];

const requireUser = vi.fn<() => Promise<SessionUser>>();
const listCatalogue = vi.fn();
const savePipModels = vi.fn();

class CatalogueUnavailableError extends Error {}

vi.mock('@/services/auth.service', () => ({ requireUser: () => requireUser() }));
vi.mock('@/services/model-catalogue.service', () => ({
  listCatalogue: (...args: unknown[]) => listCatalogue(...args),
  CatalogueUnavailableError,
  MAX_OUTPUT_USD_PER_MILLION: 60,
}));
vi.mock('@/services/progress.service', () => ({
  savePipModels: (...args: unknown[]) => savePipModels(...args),
}));
vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const { GET, PUT } = await import('./route');

function put(body: unknown): Request {
  return new Request('http://localhost/api/profile/pip-models', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function unauthenticated(): Error {
  const error = new Error('Sign in to continue.');
  error.name = 'UnauthenticatedError';
  return error;
}

describe('GET /api/profile/pip-models', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(USER);
    listCatalogue.mockResolvedValue(CATALOGUE);
  });

  it('lists the catalogue, fresh when asked', async () => {
    const response = await GET(new Request('http://localhost/api/profile/pip-models?fresh=1'));
    expect(response.status).toBe(200);
    expect(listCatalogue).toHaveBeenCalledWith({ fresh: true });
    const body = (await response.json()) as { models: unknown[] };
    expect(body.models).toHaveLength(2);
  });

  it('answers 401 without a session, and 503 when OpenRouter is down', async () => {
    requireUser.mockRejectedValueOnce(unauthenticated());
    expect((await GET(new Request('http://localhost/api/profile/pip-models'))).status).toBe(401);
    listCatalogue.mockRejectedValueOnce(new CatalogueUnavailableError('down'));
    expect((await GET(new Request('http://localhost/api/profile/pip-models'))).status).toBe(503);
  });
});

describe('PUT /api/profile/pip-models', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(USER);
    listCatalogue.mockResolvedValue(CATALOGUE);
    savePipModels.mockResolvedValue(undefined);
  });

  it("saves the session user's choice, with labels from the catalogue, not the body", async () => {
    const response = await PUT(
      put({
        ids: ['anthropic/claude-sonnet-5.5', 'deepseek/deepseek-v4.1-flash-1214'],
        label: 'x',
      }),
    );
    expect(response.status).toBe(200);
    expect(savePipModels).toHaveBeenCalledWith(USER, [
      {
        id: 'anthropic/claude-sonnet-5.5',
        label: 'Claude Sonnet 5.5',
        note: '$2 in · $10 out per M',
        images: true,
      },
      {
        id: 'deepseek/deepseek-v4.1-flash-1214',
        label: 'DeepSeek V4.1 Flash 1214',
        note: '$0.03 in · $0.50 out per M',
        images: true,
      },
    ]);
  });

  it('saves an empty list, which means the built-in list', async () => {
    expect((await PUT(put({ ids: [] }))).status).toBe(200);
    expect(savePipModels).toHaveBeenCalledWith(USER, []);
  });

  it('refuses a model that is not in the catalogue, or of another provider', async () => {
    expect((await PUT(put({ ids: ['openai/gpt-6.4-pro'] }))).status).toBe(400);
    expect((await PUT(put({ ids: ['x-ai/grok-5'] }))).status).toBe(400);
    expect((await PUT(put({ ids: 'nope' }))).status).toBe(400);
    expect(savePipModels).not.toHaveBeenCalled();
  });

  it('answers 401 without a session', async () => {
    requireUser.mockRejectedValue(unauthenticated());
    expect((await PUT(put({ ids: [] }))).status).toBe(401);
    expect(savePipModels).not.toHaveBeenCalled();
  });
});
