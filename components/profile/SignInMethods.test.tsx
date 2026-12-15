import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UseFirebaseAuth } from '@/hooks/useFirebaseAuth';

import { SignInMethods } from './SignInMethods';

const router = { refresh: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const auth: UseFirebaseAuth = {
  step: 'idle',
  error: null,
  phoneTaken: false,
  movePhoneHere: vi.fn(),
  available: true,
  signInWithGoogle: vi.fn(),
  sendVerificationCode: vi.fn(),
  sendLinkCode: vi.fn(),
  linkGoogle: vi.fn(),
  confirmVerificationCode: vi.fn(),
  signOut: vi.fn(),
  reset: vi.fn(),
};
let current: UseFirebaseAuth = auth;
vi.mock('@/hooks/useFirebaseAuth', () => ({ useFirebaseAuth: () => current }));

const UID = 'k3Jd8sLpQr2WxYz7Ab1Cd4Ef6Gh9';

describe('SignInMethods', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    current = { ...auth };
  });

  it('shows what is added and offers the missing way', () => {
    render(<SignInMethods uid={UID} email="momo@example.com" phoneNumber={null} />);
    expect(screen.getByText('momo@example.com')).toBeInTheDocument();
    expect(screen.getByText('Added')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add number' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add Google' })).not.toBeInTheDocument();
  });

  it('adds a phone number to this account after the OTP', async () => {
    vi.mocked(auth.sendLinkCode).mockResolvedValue(true);
    vi.mocked(auth.confirmVerificationCode).mockResolvedValue(true);
    render(<SignInMethods uid={UID} email="momo@example.com" phoneNumber={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add number' }));
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '98765 43210' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));

    await waitFor(() =>
      expect(auth.sendLinkCode).toHaveBeenCalledWith('+919876543210', 'link-phone-recaptcha', UID),
    );
    fireEvent.change(await screen.findByLabelText('OTP'), { target: { value: '123456' } });

    expect(await screen.findByRole('status')).toHaveTextContent('Phone number added');
    expect(auth.confirmVerificationCode).toHaveBeenCalledWith('123456');
    expect(router.refresh).toHaveBeenCalled();
  });

  it('checks the number before any SMS is sent', () => {
    render(<SignInMethods uid={UID} email="momo@example.com" phoneNumber={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add number' }));
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));
    expect(auth.sendLinkCode).not.toHaveBeenCalled();
  });

  it('adds Google to a phone account', async () => {
    vi.mocked(auth.linkGoogle).mockResolvedValue(true);
    render(<SignInMethods uid={UID} email={null} phoneNumber="+919876543210" />);
    fireEvent.click(screen.getByRole('button', { name: 'Add Google' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Google added');
    expect(auth.linkGoogle).toHaveBeenCalledWith(UID);
  });

  it('says so when the number is on another account', () => {
    current = {
      ...auth,
      error:
        'This is already used by another account. Sign in with it to open that account, or use a different one.',
    };
    render(<SignInMethods uid={UID} email={null} phoneNumber="+919876543210" />);
    expect(screen.getByRole('alert')).toHaveTextContent('already used by another account');
  });

  it('offers to move a number that has its own account', async () => {
    vi.mocked(auth.sendLinkCode).mockResolvedValue(true);
    vi.mocked(auth.confirmVerificationCode).mockResolvedValue(false);
    vi.mocked(auth.movePhoneHere).mockResolvedValue(true);
    const { rerender } = render(
      <SignInMethods uid={UID} email="momo@example.com" phoneNumber={null} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add number' }));
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '98765 43210' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));
    await screen.findByLabelText('OTP');

    current = { ...auth, phoneTaken: true };
    rerender(<SignInMethods uid={UID} email="momo@example.com" phoneNumber={null} />);
    expect(
      screen.getByRole('heading', { name: 'This number has its own account' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Google email/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Move number here' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Number moved here');
    expect(auth.movePhoneHere).toHaveBeenCalledWith(UID);
  });

  it('renders nothing when sign-in is not configured', () => {
    current = { ...auth, available: false };
    const { container } = render(<SignInMethods uid={UID} email={null} phoneNumber={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
