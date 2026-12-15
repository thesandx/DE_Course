// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SessionUser } from '@/services/auth.service';

const USER: SessionUser = {
  uid: 'k3Jd8sLpQr2WxYz7Ab1Cd4Ef6Gh9',
  email: 'momo@example.com',
  emailVerified: true,
  phoneNumber: null,
  displayName: 'momo',
  photoUrl: null,
  signInProvider: 'google.com',
};

const requireUser = vi.fn<() => Promise<SessionUser>>();
const createLinkToken = vi.fn<(user: SessionUser) => Promise<string>>();

vi.mock('@/services/auth.service', () => ({
  requireUser: () => requireUser(),
  createLinkToken: (user: SessionUser) => createLinkToken(user),
}));

const { POST } = await import('./route');

describe('POST /api/auth/link-token', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue(USER);
    createLinkToken.mockResolvedValue('custom.token.value');
  });

  it('mints a token for the session user and keeps it out of caches', async () => {
    const response = await POST();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ token: 'custom.token.value' });
    expect(createLinkToken).toHaveBeenCalledWith(USER);
  });

  it('answers 401 without a session and mints nothing', async () => {
    const error = new Error('Sign in to continue.');
    error.name = 'UnauthenticatedError';
    requireUser.mockRejectedValue(error);
    const response = await POST();
    expect(response.status).toBe(401);
    expect(createLinkToken).not.toHaveBeenCalled();
  });

  it('answers 500 with a generic message when signing fails', async () => {
    createLinkToken.mockRejectedValue(new Error('iam.serviceAccounts.signBlob denied'));
    const response = await POST();
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain('signBlob');
  });
});
