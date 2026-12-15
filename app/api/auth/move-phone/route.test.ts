// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PhoneOwner, SessionUser } from '@/services/auth.service';

const USER: SessionUser = {
  uid: 'k3Jd8sLpQr2WxYz7Ab1Cd4Ef6Gh9',
  email: 'momo@example.com',
  emailVerified: true,
  phoneNumber: null,
  displayName: 'momo',
  photoUrl: null,
  signInProvider: 'google.com',
};
const OWNER: PhoneOwner = { uid: 'Zq9Wx8Vu7Ts6Rq5Po4Nm3Lk2Ji1H', phoneNumber: '+919876543210' };
const TOKEN = 'aaa.bbb.ccc';

const calls: string[] = [];
const requireUser = vi.fn<() => Promise<SessionUser>>();
const verifyPhoneOwner = vi.fn<(user: SessionUser, token: string) => Promise<PhoneOwner>>();
const movePhoneNumber = vi.fn<(user: SessionUser, owner: PhoneOwner) => Promise<boolean>>();
const mergeLearnerFrom = vi.fn<(user: SessionUser, from: string) => Promise<void>>();

vi.mock('@/services/auth.service', () => ({
  requireUser: () => requireUser(),
  verifyPhoneOwner: (user: SessionUser, token: string) => verifyPhoneOwner(user, token),
  movePhoneNumber: (user: SessionUser, owner: PhoneOwner) => {
    calls.push('move');
    return movePhoneNumber(user, owner);
  },
}));
vi.mock('@/services/progress.service', () => ({
  mergeLearnerFrom: (user: SessionUser, from: string) => {
    calls.push('merge');
    return mergeLearnerFrom(user, from);
  },
}));

const { POST } = await import('./route');

function post(body: unknown): Request {
  return new Request('http://localhost/api/auth/move-phone', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/auth/move-phone', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.length = 0;
    requireUser.mockResolvedValue(USER);
    verifyPhoneOwner.mockResolvedValue(OWNER);
    movePhoneNumber.mockResolvedValue(true);
    mergeLearnerFrom.mockResolvedValue();
  });

  it('copies progress first, then moves the number to the session user', async () => {
    const response = await POST(post({ idToken: TOKEN }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, closedOldAccount: true });
    expect(verifyPhoneOwner).toHaveBeenCalledWith(USER, TOKEN);
    expect(mergeLearnerFrom).toHaveBeenCalledWith(USER, OWNER.uid);
    expect(movePhoneNumber).toHaveBeenCalledWith(USER, OWNER);
    expect(calls).toEqual(['merge', 'move']);
  });

  it('answers 401 without a session', async () => {
    const error = new Error('Sign in to continue.');
    error.name = 'UnauthenticatedError';
    requireUser.mockRejectedValue(error);
    expect((await POST(post({ idToken: TOKEN }))).status).toBe(401);
    expect(verifyPhoneOwner).not.toHaveBeenCalled();
  });

  it('answers 400 for a body that is not a token, or names a uid', async () => {
    for (const body of [{}, { idToken: 'nope' }, { idToken: TOKEN, uid: OWNER.uid }]) {
      expect((await POST(post(body))).status).toBe(400);
    }
    expect(verifyPhoneOwner).not.toHaveBeenCalled();
  });

  it('moves nothing when the proof is refused', async () => {
    const error = new Error('That OTP is too old. Ask for a new one and try again.');
    error.name = 'PhoneMoveError';
    verifyPhoneOwner.mockRejectedValue(error);
    const response = await POST(post({ idToken: TOKEN }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ message: error.message });
    expect(mergeLearnerFrom).not.toHaveBeenCalled();
    expect(movePhoneNumber).not.toHaveBeenCalled();
  });
});
