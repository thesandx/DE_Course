'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { PhoneNumberInput } from '@/components/auth/PhoneNumberInput';
import { Icon, type IconName } from '@/components/layout/Icon';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { OTP_LENGTH, OtpInput } from '@/components/ui/OtpInput';
import { useFirebaseAuth } from '@/hooks/useFirebaseAuth';
import { DEFAULT_DIAL_COUNTRY, formatPhoneForDisplay, toE164 } from '@/lib/phone';

/**
 * The ways this account can sign in, and a button to add the missing one.
 *
 * A person who joined with Google adds a phone number here, after an OTP, so a
 * later OTP sign-in opens THIS account with the same progress. A person who
 * joined with a phone adds Google the same way. Both use Firebase account
 * linking: one uid, two ways in. A number or a Google account that already
 * belongs to another account is refused with a clear message; nothing is
 * merged and no second account is made. See docs/auth.md > Sign-in methods.
 *
 * `'use client'` is justified: step state, handlers and the Firebase SDK.
 */

/** Where Firebase mounts the invisible reCAPTCHA for the phone OTP. */
const RECAPTCHA_CONTAINER_ID = 'link-phone-recaptcha';

/** Each SMS costs money; the same wait as the sign-in screen. */
const RESEND_AFTER_SECONDS = 30;

export interface SignInMethodsProps {
  /** The session's uid. Linking checks the browser holds this account. */
  uid: string;
  /** The Google email on the account, or null when Google is not added. */
  email: string | null;
  /** The account's E.164 phone number, or null when no phone is added. */
  phoneNumber: string | null;
}

type View = 'list' | 'phone' | 'otp';

export function SignInMethods({ uid, email, phoneNumber }: SignInMethodsProps) {
  const router = useRouter();
  const auth = useFirebaseAuth();

  const [view, setView] = useState<View>('list');
  const [country, setCountry] = useState(DEFAULT_DIAL_COUNTRY);
  const [nationalNumber, setNationalNumber] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [e164, setE164] = useState('');
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [added, setAdded] = useState<string | null>(null);

  const busy = auth.step === 'working';

  useEffect(() => {
    if (view !== 'otp' || secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [view, secondsLeft]);

  function done(message: string): void {
    setAdded(message);
    setView('list');
    setOtp('');
    // The session cookie was re-minted with the new claim; re-render with it.
    router.refresh();
  }

  async function sendOtp(number: string): Promise<void> {
    const sent = await auth.sendLinkCode(number, RECAPTCHA_CONTAINER_ID, uid);
    if (!sent) return;
    setView('otp');
    setOtp('');
    setSecondsLeft(RESEND_AFTER_SECONDS);
  }

  function verify(code: string): void {
    if (busy) return;
    void auth.confirmVerificationCode(code).then((linked) => {
      if (linked) done('Phone number added. You can now sign in with an OTP to this account.');
    });
  }

  function cancel(): void {
    auth.reset();
    setOtp('');
    setPhoneError(undefined);
    setView('list');
  }

  if (!auth.available) return null;

  return (
    <div className="flex flex-col gap-3">
      {added !== null && view === 'list' && <Alert tone="success" title={added} />}

      {view === 'list' ? (
        <ul className="bg-surface border-line rounded-card shadow-card divide-line flex flex-col divide-y border">
          <MethodRow
            icon="phone"
            title="Phone number"
            value={phoneNumber === null ? null : formatPhoneForDisplay(phoneNumber)}
            hint="Sign in with an OTP to this same account."
            action={
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setAdded(null);
                  auth.reset();
                  setView('phone');
                }}
              >
                Add number
              </Button>
            }
          />
          <MethodRow
            icon="mail"
            title="Google"
            value={email}
            hint="Sign in with Google to this same account."
            action={
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => {
                  setAdded(null);
                  void auth.linkGoogle(uid).then((linked) => {
                    if (linked)
                      done('Google added. You can now sign in with Google to this account.');
                  });
                }}
              >
                {busy ? 'Adding…' : 'Add Google'}
              </Button>
            }
          />
        </ul>
      ) : (
        <div className="bg-surface border-line rounded-card shadow-card flex flex-col gap-6 border p-5 sm:p-6">
          {view === 'phone' ? (
            <>
              <header className="flex flex-col gap-1">
                <h3 className="text-heading">Add your phone number</h3>
                <p className="text-small text-ink-soft">
                  We send an OTP by SMS. After you verify it, an OTP sign-in opens this account,
                  with all your progress.
                </p>
              </header>
              <form
                className="flex flex-col gap-4"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  const result = toE164(country, nationalNumber);
                  if (!result.ok) {
                    setPhoneError(result.message);
                    return;
                  }
                  setPhoneError(undefined);
                  setE164(result.e164);
                  void sendOtp(result.e164);
                }}
              >
                <PhoneNumberInput
                  country={country}
                  onCountryChange={setCountry}
                  value={nationalNumber}
                  onChange={(value) => {
                    setNationalNumber(value);
                    setPhoneError(undefined);
                  }}
                  error={phoneError}
                  disabled={busy}
                  autoFocus
                />
                <div className="flex items-center gap-3 sm:justify-end">
                  <Button variant="quiet" disabled={busy} onClick={cancel}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={busy} className="flex-1 sm:flex-none">
                    {busy ? 'Sending OTP…' : 'Send OTP'}
                  </Button>
                </div>
              </form>
            </>
          ) : auth.phoneTaken ? (
            <>
              <header className="flex flex-col gap-1">
                <h3 className="text-heading">This number has its own account</h3>
                <p className="text-small text-ink-soft">
                  You signed in with{' '}
                  <span className="text-ink font-medium whitespace-nowrap">
                    {formatPhoneForDisplay(e164)}
                  </span>{' '}
                  before, so it opened a separate account. Move the number here and that
                  account&apos;s course progress comes with it. The old account then closes.
                </p>
              </header>
              <ul className="text-small text-ink-soft flex list-disc flex-col gap-1 pl-5">
                <li>Lessons, problems, streak days and study time are copied here.</li>
                <li>Notes, highlights and Mic Lab takes stay with the old account.</li>
              </ul>
              <div className="flex items-center gap-3 sm:justify-end">
                <Button variant="quiet" disabled={busy} onClick={cancel}>
                  Cancel
                </Button>
                <Button
                  disabled={busy}
                  className="flex-1 sm:flex-none"
                  onClick={() => {
                    void auth.movePhoneHere(uid).then((moved) => {
                      if (moved) {
                        done(
                          'Number moved here, with its progress. An OTP sign-in now opens this account.',
                        );
                      }
                    });
                  }}
                >
                  {busy ? 'Moving…' : 'Move number here'}
                </Button>
              </div>
            </>
          ) : (
            <>
              <header className="flex flex-col gap-1">
                <h3 className="text-heading">Enter the OTP</h3>
                <p className="text-small text-ink-soft">
                  We sent a {OTP_LENGTH}-digit code to{' '}
                  <span className="text-ink font-medium whitespace-nowrap">
                    {formatPhoneForDisplay(e164)}
                  </span>
                  .
                </p>
              </header>
              <form
                className="flex flex-col gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  verify(otp);
                }}
              >
                <OtpInput
                  label="OTP"
                  {...(auth.error !== null && { error: auth.error })}
                  value={otp}
                  onChange={setOtp}
                  // Verify as soon as the last digit lands, as an SMS autofill expects.
                  onComplete={verify}
                  disabled={busy}
                  autoFocus
                />
                <Button type="submit" disabled={busy || otp.length !== OTP_LENGTH}>
                  {busy ? 'Verifying…' : 'Verify and add'}
                </Button>
              </form>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {secondsLeft > 0 ? (
                  <p className="text-small text-ink-soft" aria-live="polite">
                    Resend OTP in {secondsLeft}s
                  </p>
                ) : (
                  <Button variant="quiet" disabled={busy} onClick={() => void sendOtp(e164)}>
                    Resend OTP
                  </Button>
                )}
                <div className="flex gap-1">
                  <Button
                    variant="quiet"
                    disabled={busy}
                    onClick={() => {
                      auth.reset();
                      setView('phone');
                    }}
                  >
                    Change number
                  </Button>
                  <Button variant="quiet" disabled={busy} onClick={cancel}>
                    Cancel
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* On the OTP step the error belongs to the field. */}
      {auth.error !== null && (view !== 'otp' || auth.phoneTaken) && (
        <Alert tone="danger" title={auth.error} />
      )}

      {/* Firebase mounts the invisible reCAPTCHA here; it must exist before a send. */}
      <div id={RECAPTCHA_CONTAINER_ID} />
    </div>
  );
}

interface MethodRowProps {
  icon: IconName;
  title: string;
  /** What is on the account, or null when this way is not added yet. */
  value: string | null;
  /** Why to add it, shown only when it is missing. */
  hint: string;
  action: React.ReactNode;
}

function MethodRow({ icon, title, value, hint, action }: MethodRowProps) {
  return (
    <li className="flex items-center gap-3 p-4">
      <span className="bg-brand-soft text-ink rounded-input inline-grid size-10 shrink-0 place-items-center">
        <Icon name={icon} className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-heading">{title}</span>
        <span className="text-small text-ink-soft break-words">{value ?? hint}</span>
      </span>
      {value === null ? (
        action
      ) : (
        <Badge tone="success">
          <Icon name="check" className="size-3.5" />
          Added
        </Badge>
      )}
    </li>
  );
}
