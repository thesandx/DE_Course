import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { OtpInputDemo } from './OtpInputDemo';

describe('OtpInputDemo', () => {
  it('keeps the digits typed', () => {
    render(<OtpInputDemo />);
    fireEvent.change(screen.getByLabelText('OTP'), { target: { value: '42' } });
    expect(screen.getByLabelText('Digit 2 of 6')).toHaveValue('2');
  });
});
