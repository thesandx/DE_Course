'use client';

import type * as FirebaseAuthSdk from 'firebase/auth';
import type { Auth, ConfirmationResult, RecaptchaVerifier, User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getFirebaseWebConfig } from '@/lib/firebase-config';

/**
 * Client-side sign-in: Google, and phone OTP.
 *
 * ## What this hook is responsible for
 *
 * Getting an ID token, and handing it to the server exactly once. Everything
 * after that is a cookie the browser sends on its own — this hook does not
 * hold the session, and no other component needs to know a user is signed in
 * from the client, because the server renders that.
 *
 * ## Why the SDK is initialised here and not in `lib/`
 *
 * `initializeApp` opens listeners and touches browser storage. That is a side
 * effect, and `lib/` is the layer that has none. The pure part — assembling
 * the config object — is in `lib/firebase-config.ts`; the effect lives on the
 * client-interaction layer, which is what `hooks/` is for.
 *
 * ## Why the SDK is loaded with `import()`
 *
 * The Firebase SDK is about 36 KB (gzip). A static import put it in the first
 * load of every page that renders a sign-in or sign-out control, and most
 * visitors to those pages never press one. `loadClientAuth` fetches it on
 * first use instead. The sign-in screen passes `warm: true`, which starts the
 * download after the page is interactive, so the first tap does not wait.
 *
 * ## reCAPTCHA
 *
 * Phone sign-in REQUIRES a reCAPTCHA verifier. Firebase renders an invisible
 * one, and it solves itself for almost every real user. It exists because SMS
 * costs real money per message, and an unprotected send endpoint is an
 * invitation to SMS pumping fraud — see docs/auth.md. The verifier is created
 * once, on first use, and reused: constructing a second one for the same
 * container throws.
 *
 * ## Adding a second way to sign in
 *
 * `sendLinkCode` and `linkGoogle` add a phone number or a Google account to
 * the account that is ALREADY signed in, so both ways lead to the same uid and
 * the same progress. They use Firebase's own linking (`linkWithPhoneNumber`,
 * `linkWithPopup`), never a second sign-in. A number or a Google account that
 * already belongs to another account is refused with
 * `auth/credential-already-in-use`, and this hook says so in words. Nothing is
 * merged and no second account is made. See docs/auth.md > Sign-in methods.
 */

export type AuthStep = 'idle' | 'working' | 'awaiting-code';

export interface UseFirebaseAuthOptions {
  /**
   * Start loading the SDK as soon as the component mounts. Set it on a screen
   * whose purpose is to sign in. Leave it off for a control that is only
   * sometimes used, such as a sign-out button.
   */
  warm?: boolean;
}

export interface UseFirebaseAuth {
  step: AuthStep;
  error: string | null;
  /** False when the deployment ships no Firebase config. */
  available: boolean;
  signInWithGoogle: () => Promise<boolean>;
  /** Sends an OTP. `phoneNumber` must be E.164, e.g. `+919876543210`. */
  sendVerificationCode: (phoneNumber: string, recaptchaContainerId: string) => Promise<boolean>;
  /**
   * Sends an OTP to add `phoneNumber` to the signed-in account `uid`.
   * Confirm it with `confirmVerificationCode`, which then links, not signs in.
   */
  sendLinkCode: (
    phoneNumber: string,
    recaptchaContainerId: string,
    uid: string,
  ) => Promise<boolean>;
  /** Adds a Google account to the signed-in account `uid`. */
  linkGoogle: (uid: string) => Promise<boolean>;
  /**
   * True when the OTP for "Add number" was right, but the number has its own
   * account. `movePhoneHere` then moves it to this account.
   */
  phoneTaken: boolean;
  /**
   * Moves a number that `phoneTaken` found on another account to the
   * signed-in account `uid`, and copies that account's progress. ADR-0027.
   */
  movePhoneHere: (uid: string) => Promise<boolean>;
  /** Confirms the OTP sent by `sendVerificationCode` or `sendLinkCode`. */
  confirmVerificationCode: (code: string) => Promise<boolean>;
  /** Clears the session cookie and the client's own auth state. */
  signOut: () => Promise<void>;
  reset: () => void;
}

/** Messages a user can act on. Firebase's own strings are for developers. */
const MESSAGES: Record<string, string> = {
  'auth/invalid-phone-number':
    'That phone number is not valid. Check the number and the country code.',
  'auth/invalid-verification-code': 'That OTP is not right. Check it and try again.',
  'auth/code-expired': 'That OTP has expired. Ask for a new one.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/popup-closed-by-user': 'The sign-in window closed before finishing.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  'auth/account-exists-with-different-credential':
    'You already have an account with that email. Sign in the way you did before.',
  'auth/network-request-failed': 'The network dropped. Check your connection and try again.',
  'auth/operation-not-allowed': 'That sign-in method is not enabled for this app.',
};

/**
 * Messages for adding a sign-in method. The same Firebase code means a
 * different thing here: `credential-already-in-use` is the number or the
 * Google account belonging to ANOTHER account, which the user must hear in
 * plain words rather than as a failed sign-in.
 */
const LINK_MESSAGES: Record<string, string> = {
  ...MESSAGES,
  'auth/provider-already-linked': 'Your account already has this way to sign in.',
  'auth/requires-recent-login': 'For your safety, sign out, sign in again, and then try once more.',
  'auth/user-mismatch': 'That is a different account. Sign out and sign in again.',
};

/**
 * Adding a phone: a number on another account comes back as
 * `account-exists-with-different-credential` with a proof of the OTP. The
 * hook keeps that proof and sets `phoneTaken`, so the screen can offer to move
 * the number. This message is only the fallback when no proof came back.
 */
const PHONE_LINK_MESSAGES: Record<string, string> = {
  ...LINK_MESSAGES,
  'auth/account-exists-with-different-credential':
    'This number already has its own account. Sign in with it to open that account.',
  'auth/credential-already-in-use':
    'This number already has its own account. Sign in with it to open that account.',
};

/** Adding Google: the Google account, or its email, belongs to another account. */
const GOOGLE_LINK_MESSAGES: Record<string, string> = {
  ...LINK_MESSAGES,
  'auth/credential-already-in-use':
    'This Google account already has its own account here. Use a different Google account.',
  'auth/email-already-in-use':
    'That Google email is already used by another account. Use a different Google account.',
  'auth/account-exists-with-different-credential':
    'That Google email is already used by another account. Use a different Google account.',
};

function codeOf(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
  return typeof code === 'string' ? code : '';
}

function toMessage(error: unknown): string {
  return MESSAGES[codeOf(error)] ?? 'Sign-in failed. Try again.';
}

function toLinkMessage(error: unknown, kind: 'phone' | 'google'): string {
  const messages = kind === 'phone' ? PHONE_LINK_MESSAGES : GOOGLE_LINK_MESSAGES;
  return messages[codeOf(error)] ?? 'That could not be added. Try again.';
}

/**
 * Reads the server's own message out of a failed response.
 *
 * Without this the panel showed one generic line for every server-side cause,
 * which made a real, precisely-described failure look like a mystery. The
 * route already decides what is safe to expose — see `lib/http-errors.ts`, and
 * note that a configuration or infrastructure error deliberately returns a
 * generic message and logs the detail instead.
 */
async function readServerMessage(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json();
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = (body as { message: unknown }).message;
      if (typeof message === 'string' && message !== '') return message;
    }
  } catch {
    // A non-JSON error body is not worth a second failure mode.
  }
  return null;
}

interface ClientAuth {
  auth: Auth;
  sdk: typeof FirebaseAuthSdk;
}

/** One download per page, shared by every caller. Cleared if it fails. */
let clientAuthPromise: Promise<ClientAuth> | null = null;

/**
 * The Firebase Auth instance and the SDK functions, loaded on first use.
 * Throws when the deployment ships no Firebase config; callers check
 * `available` first, so that is a programming error, not a user one.
 */
async function loadClientAuth(): Promise<ClientAuth> {
  const config = getFirebaseWebConfig();
  if (config === null) throw new Error('Firebase web config is missing.');

  clientAuthPromise ??= Promise.all([import('firebase/app'), import('firebase/auth')]).then(
    ([appSdk, sdk]) => {
      // Next.js preserves module state across hot reloads, so re-initialising
      // the same app would throw. Reuse whatever is already there.
      const app = appSdk.getApps()[0] ?? appSdk.initializeApp(config);
      return { auth: sdk.getAuth(app), sdk };
    },
  );

  try {
    return await clientAuthPromise;
  } catch (caught) {
    // A failed chunk download must not stick: let the next tap try again.
    clientAuthPromise = null;
    throw caught;
  }
}

/**
 * The browser's Firebase user for the signed-in account `uid`.
 *
 * Linking needs a Firebase user in the browser, and the server session is a
 * cookie that script cannot read. Usually the SDK still holds the user from
 * sign-in. When it does not, or holds a different one (site data was cleared,
 * another account signed in on the client), the server mints a one-time
 * custom token for the SESSION's uid and the SDK signs in with it. The token
 * comes from the cookie, never from anything the page chooses, so it can only
 * ever be the account that is already signed in.
 */
async function currentUserFor(uid: string): Promise<User> {
  const { auth, sdk } = await loadClientAuth();
  await auth.authStateReady();
  if (auth.currentUser?.uid === uid) return auth.currentUser;

  const response = await fetch('/api/auth/link-token', {
    method: 'POST',
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error((await readServerMessage(response)) ?? 'The session could not be read.');
  }
  const body: unknown = await response.json();
  const token =
    typeof body === 'object' && body !== null && 'token' in body
      ? (body as { token: unknown }).token
      : null;
  if (typeof token !== 'string') throw new Error('The session could not be read.');

  const credential = await sdk.signInWithCustomToken(auth, token);
  if (credential.user.uid !== uid) throw Object.assign(new Error(), { code: 'auth/user-mismatch' });
  return credential.user;
}

export function useFirebaseAuth({ warm = false }: UseFirebaseAuthOptions = {}): UseFirebaseAuth {
  const [step, setStep] = useState<AuthStep>('idle');
  const [error, setError] = useState<string | null>(null);
  const [phoneTaken, setPhoneTaken] = useState(false);

  useEffect(() => {
    // A failure here is not shown: the action the user takes loads again and
    // reports its own error.
    if (warm && getFirebaseWebConfig() !== null) loadClientAuth().catch(() => undefined);
  }, [warm]);

  const verifierRef = useRef<RecaptchaVerifier | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  /** Whether the pending OTP adds a phone (link) or signs in. Picks the messages. */
  const linkingRef = useRef(false);
  /** The OTP proof for a number that belongs to another account. See `movePhoneHere`. */
  const takenProofRef = useRef<FirebaseAuthSdk.AuthCredential | null>(null);

  const available = getFirebaseWebConfig() !== null;

  /**
   * Exchanges the ID token for an httpOnly session cookie.
   *
   * The client is then done with the token. It is deliberately NOT kept in
   * `localStorage` or a readable cookie — a session that script can read is a
   * session an XSS can steal.
   */
  const establishSession = useCallback(async (user: User): Promise<boolean> => {
    // Forced, so a token minted before a link carries the new phone or email.
    const idToken = await user.getIdToken(true);

    const response = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      const detail = await readServerMessage(response);
      setError(
        detail === null
          ? 'Signed in, but the session could not be saved. Try again.'
          : `Signed in, but the session could not be saved: ${detail}`,
      );
      return false;
    }
    return true;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    if (!available) {
      setError('Sign-in is not configured for this deployment.');
      return false;
    }

    setStep('working');
    setError(null);
    try {
      const { auth, sdk } = await loadClientAuth();
      const credential = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
      return await establishSession(credential.user);
    } catch (caught) {
      setError(toMessage(caught));
      return false;
    } finally {
      setStep('idle');
    }
  }, [available, establishSession]);

  const sendVerificationCode = useCallback(
    async (phoneNumber: string, recaptchaContainerId: string): Promise<boolean> => {
      if (!available) {
        setError('Sign-in is not configured for this deployment.');
        return false;
      }

      setStep('working');
      setError(null);
      try {
        const { auth, sdk } = await loadClientAuth();

        verifierRef.current ??= new sdk.RecaptchaVerifier(auth, recaptchaContainerId, {
          size: 'invisible',
        });

        confirmationRef.current = await sdk.signInWithPhoneNumber(
          auth,
          phoneNumber,
          verifierRef.current,
        );
        linkingRef.current = false;
        setStep('awaiting-code');
        return true;
      } catch (caught) {
        // A failed send leaves the verifier in a state that cannot be reused,
        // and reusing it makes the next attempt fail for the wrong reason.
        verifierRef.current?.clear();
        verifierRef.current = null;
        setError(toMessage(caught));
        setStep('idle');
        return false;
      }
    },
    [available],
  );

  const sendLinkCode = useCallback(
    async (phoneNumber: string, recaptchaContainerId: string, uid: string): Promise<boolean> => {
      if (!available) {
        setError('Sign-in is not configured for this deployment.');
        return false;
      }

      setStep('working');
      setError(null);
      try {
        const user = await currentUserFor(uid);
        const { auth, sdk } = await loadClientAuth();

        verifierRef.current ??= new sdk.RecaptchaVerifier(auth, recaptchaContainerId, {
          size: 'invisible',
        });

        confirmationRef.current = await sdk.linkWithPhoneNumber(
          user,
          phoneNumber,
          verifierRef.current,
        );
        linkingRef.current = true;
        setStep('awaiting-code');
        return true;
      } catch (caught) {
        verifierRef.current?.clear();
        verifierRef.current = null;
        setError(toLinkMessage(caught, 'phone'));
        setStep('idle');
        return false;
      }
    },
    [available],
  );

  const linkGoogle = useCallback(
    async (uid: string): Promise<boolean> => {
      if (!available) {
        setError('Sign-in is not configured for this deployment.');
        return false;
      }

      setStep('working');
      setError(null);
      try {
        const user = await currentUserFor(uid);
        const { sdk } = await loadClientAuth();
        const credential = await sdk.linkWithPopup(user, new sdk.GoogleAuthProvider());
        return await establishSession(credential.user);
      } catch (caught) {
        setError(toLinkMessage(caught, 'google'));
        return false;
      } finally {
        setStep('idle');
      }
    },
    [available, establishSession],
  );

  const confirmVerificationCode = useCallback(
    async (code: string): Promise<boolean> => {
      const confirmation = confirmationRef.current;
      if (confirmation === null) {
        setError('Ask for an OTP first.');
        return false;
      }

      setStep('working');
      setError(null);
      try {
        const credential = await confirmation.confirm(code);
        return await establishSession(credential.user);
      } catch (caught) {
        if (
          linkingRef.current &&
          codeOf(caught) === 'auth/account-exists-with-different-credential'
        ) {
          // The OTP was right, and the number has its own account. Keep the
          // proof so the person can choose to move the number here.
          const { sdk } = await loadClientAuth();
          const proof = sdk.PhoneAuthProvider.credentialFromError(
            caught as FirebaseAuthSdk.AuthError,
          );
          if (proof !== null) {
            takenProofRef.current = proof;
            setPhoneTaken(true);
            setStep('awaiting-code');
            return false;
          }
        }
        setError(linkingRef.current ? toLinkMessage(caught, 'phone') : toMessage(caught));
        // Stay on the code step: a wrong digit should not mean re-sending an
        // SMS, which costs money and counts against the rate limit.
        setStep('awaiting-code');
        return false;
      }
    },
    [establishSession],
  );

  const movePhoneHere = useCallback(
    async (uid: string): Promise<boolean> => {
      const proof = takenProofRef.current;
      if (proof === null) {
        setError('Ask for an OTP first.');
        return false;
      }

      setStep('working');
      setError(null);
      try {
        const { auth, sdk } = await loadClientAuth();
        // Sign in to the account that holds the number. Its ID token is the
        // server's proof that this person holds the phone now.
        const owner = await sdk.signInWithCredential(auth, proof);
        const idToken = await owner.user.getIdToken();

        const response = await fetch('/api/auth/move-phone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) {
          setError(
            (await readServerMessage(response)) ?? 'The number could not be moved. Try again.',
          );
          return false;
        }

        // Back to this account in the browser, with a token that now carries
        // the number, and a fresh session cookie.
        takenProofRef.current = null;
        setPhoneTaken(false);
        return await establishSession(await currentUserFor(uid));
      } catch (caught) {
        setError(toLinkMessage(caught, 'phone'));
        return false;
      } finally {
        setStep('idle');
      }
    },
    [establishSession],
  );

  const signOut = useCallback(async (): Promise<void> => {
    // Clear the server session first. If the client cleared first and this
    // failed, the browser would look signed out while still holding a valid
    // cookie — the worst of both states.
    await fetch('/api/auth/session', {
      method: 'DELETE',
      signal: AbortSignal.timeout(10_000),
    });

    if (!available) return;
    const { auth, sdk } = await loadClientAuth();
    await sdk.signOut(auth);
  }, [available]);

  const reset = useCallback((): void => {
    verifierRef.current?.clear();
    verifierRef.current = null;
    confirmationRef.current = null;
    linkingRef.current = false;
    takenProofRef.current = null;
    setPhoneTaken(false);
    setStep('idle');
    setError(null);
  }, []);

  return {
    step,
    error,
    phoneTaken,
    movePhoneHere,
    available,
    signInWithGoogle,
    sendVerificationCode,
    sendLinkCode,
    linkGoogle,
    confirmVerificationCode,
    signOut,
    reset,
  };
}
