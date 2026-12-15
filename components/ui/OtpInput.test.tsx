import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { OtpInput } from './OtpInput';

function Harness({ onComplete, error }: { onComplete?: (code: string) => void; error?: string }) {
  const [value, setValue] = useState('');
  return (
    <OtpInput
      label="OTP"
      value={value}
      onChange={setValue}
      {...(onComplete && { onComplete })}
      error={error}
    />
  );
}

const boxes = (): HTMLInputElement[] => screen.getAllByRole('textbox') as HTMLInputElement[];

describe('OtpInput', () => {
  it('shows six digit boxes, the first one named by the label', () => {
    render(<Harness />);
    expect(boxes()).toHaveLength(6);
    expect(screen.getByLabelText('OTP')).toBe(boxes()[0]);
    expect(screen.getByLabelText('Digit 6 of 6')).toBe(boxes()[5]);
    expect(boxes()[0]).toHaveAttribute('autocomplete', 'one-time-code');
    expect(boxes()[0]).toHaveAttribute('inputmode', 'numeric');
  });

  it('takes digits only and moves to the next box', () => {
    render(<Harness />);
    fireEvent.change(boxes()[0]!, { target: { value: 'a' } });
    expect(boxes()[0]).toHaveValue('');
    fireEvent.change(boxes()[0]!, { target: { value: '4' } });
    expect(boxes()[0]).toHaveValue('4');
    expect(boxes()[1]).toHaveFocus();
  });

  it('fills every box from a paste or SMS autofill and completes once', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    fireEvent.change(boxes()[0]!, { target: { value: '12-34 56' } });
    expect(boxes().map((box) => box.value)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('123456');
  });

  it('goes back a box on Backspace in an empty box', () => {
    render(<Harness />);
    fireEvent.change(boxes()[0]!, { target: { value: '12' } });
    fireEvent.keyDown(boxes()[2]!, { key: 'Backspace' });
    expect(boxes()[1]).toHaveValue('');
    expect(boxes()[1]).toHaveFocus();
  });

  it('sends focus to the first empty box, so there is never a gap', () => {
    render(<Harness />);
    fireEvent.focus(boxes()[4]!);
    expect(boxes()[0]).toHaveFocus();
  });

  it('shows the error in words and marks every box', () => {
    render(<Harness error="That OTP is not right." />);
    expect(screen.getByText('That OTP is not right.')).toBeInTheDocument();
    expect(boxes()[3]).toHaveAttribute('aria-invalid', 'true');
  });
});
