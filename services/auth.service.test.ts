// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SessionUser } from '@/services/auth.service';

const admin = {
  verifyIdToken: vi.fn(),
  updateUser: vi.fn(),
  getUser: vi.fn(),
  revokeRefreshTokens: vi.fn(),
};

vi.mock('@/lib/env', () => ({ env: { authEnabled: true } }));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('@/services/firebase-admin.client', () => ({ getFirebaseAuth: () => admin }));

const { movePhoneNumber, verifyPhoneOwner } = await import('@/services/auth.service');

const SESSION: SessionUser = {
  uid: 'k3Jd8sLpQr2WxYz7Ab1Cd4Ef6Gh9',
  email: 'momo@example.com',
  emailVerified: true,
  phoneNumber: null,
  displayName: 'momo',
  photoUrl: null,
  signInProvider: 'google.com',
};
const OTHER = 'Zq9Wx8Vu7Ts6Rq5Po4Nm3Lk2Ji1H';
const NOW = new Date('2026-12-15T06:00:00Z');
const nowSeconds = NOW.getTime() / 1000;

function claims(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    uid: OTHER,
    phone_number: '+919876543210',
    auth_time: nowSeconds - 30,
    firebase: { sign_in_provider: 'phone' },
    ...overrides,
  };
}

describe('verifyPhoneOwner', () => {
  beforeEach(() => vi.clearAllMocks());

  it('accepts a fresh phone sign-in for another account', async () => {
    admin.verifyIdToken.mockResolvedValue(claims());
    await expect(verifyPhoneOwner(SESSION, 'a.b.c', NOW)).resolves.toEqual({
      uid: OTHER,
      phoneNumber: '+919876543210',
    });
    expect(admin.verifyIdToken).toHaveBeenCalledWith('a.b.c', true);
  });

  it.each([
    ['an old sign-in', claims({ auth_time: nowSeconds - 11 * 60 })],
    ['a Google sign-in', claims({ firebase: { sign_in_provider: 'google.com' } })],
    ['no phone number', claims({ phone_number: undefined })],
    ['the same account', claims({ uid: SESSION.uid })],
  ])('refuses %s', async (_name, decoded) => {
    admin.verifyIdToken.mockResolvedValue(decoded);
    await expect(verifyPhoneOwner(SESSION, 'a.b.c', NOW)).rejects.toMatchObject({
      name: 'PhoneMoveError',
    });
  });

  it('refuses a token that does not verify', async () => {
    admin.verifyIdToken.mockRejectedValue(new Error('expired'));
    await expect(verifyPhoneOwner(SESSION, 'a.b.c', NOW)).rejects.toMatchObject({
      name: 'PhoneMoveError',
    });
  });
});

describe('movePhoneNumber', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    admin.updateUser.mockResolvedValue({});
    admin.revokeRefreshTokens.mockResolvedValue(undefined);
  });

  it('frees the number first, then gives it to the session, and disables an empty account', async () => {
    admin.getUser.mockResolvedValue({ providerData: [] });
    const closed = await movePhoneNumber(SESSION, { uid: OTHER, phoneNumber: '+919876543210' });
    expect(closed).toBe(true);
    expect(admin.updateUser.mock.calls).toEqual([
      [OTHER, { phoneNumber: null }],
      [SESSION.uid, { phoneNumber: '+919876543210' }],
      [OTHER, { disabled: true }],
    ]);
    expect(admin.revokeRefreshTokens).toHaveBeenCalledWith(OTHER);
  });

  it('leaves an account that can still sign in another way enabled', async () => {
    admin.getUser.mockResolvedValue({ providerData: [{ providerId: 'google.com' }] });
    const closed = await movePhoneNumber(SESSION, { uid: OTHER, phoneNumber: '+919876543210' });
    expect(closed).toBe(false);
    expect(admin.updateUser).not.toHaveBeenCalledWith(OTHER, { disabled: true });
  });
});
