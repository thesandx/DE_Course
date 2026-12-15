import 'server-only';

import { cookies } from 'next/headers';

import { env } from '@/lib/env';
import { logger } from '@/lib/logger';
import { daysToSeconds, SESSION_COOKIE_NAME } from '@/lib/session-cookie';
import { getFirebaseAuth } from '@/services/firebase-admin.client';

/**
 * Sessions: minting, verifying and clearing them.
 *
 * ## The shape of the flow
 *
 * The browser signs in with the Firebase client SDK and receives an ID token.
 * That token is short-lived (one hour) and lives in JavaScript, so it is the
 * wrong thing to keep. The client posts it once to `POST /api/auth/session`,
 * which verifies it and exchanges it for a SESSION COOKIE: `httpOnly`, so
 * script cannot read it, and valid for up to fourteen days.
 *
 * Every later request carries that cookie, so a Server Component knows who is
 * asking on the FIRST render, with no client round trip and no flash of
 * signed-out UI.
 *
 * ## Why an ID token is not simply stored in the cookie
 *
 * It would work, and it would need no IAM permission at all. It would also
 * expire every hour, so any page loaded after that renders signed-out until
 * the client notices and posts a fresh token. A session cookie removes that
 * whole class of flicker. The cost is one IAM role — see
 * `firebase-admin.client.ts`.
 *
 * ## PII
 *
 * A `uid` is a pseudonymous identifier and is safe to log. An email address
 * and a phone number are not: they identify a person, and application logs go
 * to Cloud Logging where they are retained and widely readable. Nothing in
 * this file logs either. Keep it that way.
 */

/** Raised when a request carries no valid session. */
export class UnauthenticatedError extends Error {
  constructor(message = 'Sign in to continue.') {
    super(message);
    this.name = 'UnauthenticatedError';
  }
}

/** Raised when a valid session is not permitted to touch the resource. */
export class ForbiddenError extends Error {
  constructor(message = 'You do not have access to this.') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

/** The sign-in methods this template configures. */
export type AuthProvider = 'google.com' | 'phone';

/** The authenticated caller, as far as the server is concerned. */
export interface SessionUser {
  /** Firebase uid. Stable, pseudonymous, and the id of the profile document. */
  uid: string;
  email: string | null;
  emailVerified: boolean;
  phoneNumber: string | null;
  displayName: string | null;
  photoUrl: string | null;
  /** The provider used for THIS session, when Firebase reports one. */
  signInProvider: AuthProvider | null;
}

function toProvider(value: unknown): AuthProvider | null {
  return value === 'google.com' || value === 'phone' ? value : null;
}

/**
 * Exchanges a freshly minted ID token for a session cookie.
 *
 * The ID token is verified first, with `checkRevoked`, before anything is
 * minted. Skipping that would let a caller hand over a token from a user whose
 * access was withdrawn seconds earlier and receive a fourteen-day session for
 * it.
 *
 * @returns the cookie value and its lifetime in seconds.
 * @throws {UnauthenticatedError} when the ID token is absent, expired,
 *   malformed, or issued for another project.
 */
export async function createSession(
  idToken: string,
): Promise<{ value: string; maxAgeSeconds: number }> {
  if (!env.authEnabled) {
    throw new UnauthenticatedError('Sign-in is not configured for this deployment.');
  }

  const auth = getFirebaseAuth();
  const expiresIn = daysToSeconds(env.authSessionMaxAgeDays) * 1000;

  let uid: string;
  try {
    const decoded = await auth.verifyIdToken(idToken, true);
    uid = decoded.uid;
  } catch (error) {
    // The detail says which check failed and is useful to an attacker probing
    // for valid tokens. Log it; tell the caller only that it was rejected.
    logger.warn('Rejected an ID token', {
      reason: error instanceof Error ? error.name : 'unknown',
    });
    throw new UnauthenticatedError('That sign-in could not be verified. Try again.');
  }

  const value = await auth.createSessionCookie(idToken, { expiresIn });
  logger.info('Session created', { uid });

  return { value, maxAgeSeconds: expiresIn / 1000 };
}

/**
 * Verifies a session cookie value.
 *
 * `env.authCheckRevoked` decides whether this also asks Identity Platform
 * whether the underlying refresh token was revoked. That is one network call
 * per request, so it is off by default — see `.env.example`.
 *
 * @returns the user, or `null` for any invalid, expired or absent cookie.
 *   Returning `null` rather than throwing is deliberate: a missing session is
 *   the normal state of a logged-out visitor, not an error.
 */
export async function verifySession(value: string | undefined): Promise<SessionUser | null> {
  if (!env.authEnabled || value === undefined || value === '') return null;

  try {
    const claims = await getFirebaseAuth().verifySessionCookie(value, env.authCheckRevoked);

    return {
      uid: claims.uid,
      email: typeof claims.email === 'string' ? claims.email : null,
      emailVerified: claims.email_verified === true,
      phoneNumber: typeof claims.phone_number === 'string' ? claims.phone_number : null,
      displayName: typeof claims.name === 'string' ? claims.name : null,
      photoUrl: typeof claims.picture === 'string' ? claims.picture : null,
      signInProvider: toProvider(claims.firebase.sign_in_provider),
    };
  } catch {
    // Expired and tampered cookies land here alike, and both mean the same
    // thing to the caller: there is no session. The empty block would trip
    // `no-empty`, so the return is explicit.
    return null;
  }
}

/**
 * The current user, read from the request's cookies.
 *
 * Safe to call from a Server Component, a route handler or a server action.
 * Returns `null` when signed out.
 *
 * Note that this reads `next/headers`, which makes any caller dynamic. That is
 * correct for a page whose content depends on who is asking — but it does mean
 * a page calling this is never statically rendered.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE_NAME)?.value);
}

/**
 * The current user, or a thrown `UnauthenticatedError`.
 *
 * This is the one line that gates a write. `lib/http-errors.ts` maps the error
 * to a 401, so a route handler needs no special case:
 *
 * @example
 * export async function POST(request: Request) {
 *   try {
 *     const user = await requireUser();
 *     ...
 *   } catch (error) {
 *     const mapped = mapHttpError(error);
 *     return NextResponse.json(mapped.body, { status: mapped.status });
 *   }
 * }
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (user === null) throw new UnauthenticatedError();
  return user;
}

/**
 * Revokes every refresh token for a user.
 *
 * This is what makes "sign out everywhere" real, but it only takes effect on
 * requests that are actually checked: session cookies already issued stay
 * cryptographically valid until they expire unless `AUTH_CHECK_REVOKED` is on.
 * Clearing the cookie signs this browser out; this signs out the others.
 */
export async function revokeSessions(uid: string): Promise<void> {
  if (!env.authEnabled) return;
  await getFirebaseAuth().revokeRefreshTokens(uid);
  logger.info('Sessions revoked', { uid });
}

/**
 * A one-time Firebase custom token for the signed-in user, so the browser can
 * add a second way to sign in to THIS account.
 *
 * The uid comes from the verified session, never from the caller, so the
 * token can only ever sign the browser in as the account it already is. A
 * custom token lasts one hour and the client spends it at once.
 *
 * Signing it needs no key file: on Cloud Run the Admin SDK asks IAM to sign
 * with the runtime account, which holds `roles/iam.serviceAccountTokenCreator`
 * on itself for signed URLs already (trap 15).
 */
export async function createLinkToken(user: SessionUser): Promise<string> {
  if (!env.authEnabled) {
    throw new UnauthenticatedError('Sign-in is not configured for this deployment.');
  }
  const token = await getFirebaseAuth().createCustomToken(user.uid);
  logger.info('Link token created', { uid: user.uid });
  return token;
}

/** Raised when a phone number cannot move to the caller's account. */
export class PhoneMoveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PhoneMoveError';
  }
}

/** How old the OTP sign-in that proves the number may be. */
const PHONE_PROOF_MAX_AGE_SECONDS = 10 * 60;

/** The account that owns a phone number, proven by a fresh OTP sign-in. */
export interface PhoneOwner {
  uid: string;
  phoneNumber: string;
}

/**
 * Checks the ID token of the OTHER account that holds a phone number.
 *
 * The browser gets it by signing in with the OTP the person just typed, so it
 * proves they hold the phone now. It must be a phone sign-in, less than ten
 * minutes old, not revoked, and for a different account than the session.
 *
 * @throws {PhoneMoveError} when any check fails.
 */
export async function verifyPhoneOwner(
  session: SessionUser,
  idToken: string,
  now: Date = new Date(),
): Promise<PhoneOwner> {
  if (!env.authEnabled) {
    throw new UnauthenticatedError('Sign-in is not configured for this deployment.');
  }

  let decoded: Awaited<ReturnType<ReturnType<typeof getFirebaseAuth>['verifyIdToken']>>;
  try {
    decoded = await getFirebaseAuth().verifyIdToken(idToken, true);
  } catch (error) {
    logger.warn('Rejected a phone proof token', {
      uid: session.uid,
      reason: error instanceof Error ? error.name : 'unknown',
    });
    throw new PhoneMoveError('That OTP could not be checked. Ask for a new one and try again.');
  }

  const phoneNumber = typeof decoded.phone_number === 'string' ? decoded.phone_number : null;
  const fresh = now.getTime() / 1000 - decoded.auth_time <= PHONE_PROOF_MAX_AGE_SECONDS;
  if (decoded.firebase.sign_in_provider !== 'phone' || phoneNumber === null || !fresh) {
    throw new PhoneMoveError('That OTP is too old. Ask for a new one and try again.');
  }
  if (decoded.uid === session.uid) {
    throw new PhoneMoveError('This number is already on your account.');
  }
  return { uid: decoded.uid, phoneNumber };
}

/**
 * Moves a phone number from `owner` to the session's account.
 *
 * The order is deliberate. The number leaves the old account first, because
 * Firebase allows one account per number. If the second step fails, the
 * number is free, and the person adds it again with the normal OTP flow.
 *
 * An old account with no other way to sign in is DISABLED, not deleted. It
 * keeps its data, and `updateUser(uid, { disabled: false })` restores it.
 *
 * @returns whether the old account was disabled.
 */
export async function movePhoneNumber(session: SessionUser, owner: PhoneOwner): Promise<boolean> {
  const auth = getFirebaseAuth();

  await auth.updateUser(owner.uid, { phoneNumber: null });
  await auth.updateUser(session.uid, { phoneNumber: owner.phoneNumber });

  const old = await auth.getUser(owner.uid);
  const orphaned = old.providerData.length === 0;
  if (orphaned) await auth.updateUser(owner.uid, { disabled: true });
  await auth.revokeRefreshTokens(owner.uid);

  logger.info('Phone number moved', { uid: session.uid, fromUid: owner.uid, orphaned });
  return orphaned;
}
