'use client';

import { useId, useLayoutEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

import { controlStyles, FieldError } from './Field';

/** Firebase sends six digits. The grid below is laid out for six. */
export const OTP_LENGTH = 6;
const length = OTP_LENGTH;

export interface OtpInputProps {
  /** Names the whole code, e.g. "OTP". The first box carries it. */
  label: string;
  /** The digits typed so far, from the first box, with no gaps. */
  value: string;
  onChange: (value: string) => void;
  /** Runs once when the last box is filled, with the whole code. */
  onComplete?: (code: string) => void;
  error?: string | undefined;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
}

/**
 * A one-time code as one box per digit, as in a phone app. Only digits go in.
 *
 * - Typing a digit moves to the next box. Backspace in an empty box goes back.
 * - A paste, or the phone's SMS autofill, fills every box at once. The first
 *   box has `autocomplete="one-time-code"` and no length limit, so iOS and
 *   Android can put the whole code into it.
 * - The digits always fill from the left, so a tap on an empty box lands on
 *   the first empty one.
 *
 * `'use client'`: it moves focus between boxes.
 */
export function OtpInput({
  label,
  value,
  onChange,
  onComplete,
  error,
  disabled = false,
  autoFocus = false,
  className,
}: OtpInputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const boxes = useRef<Array<HTMLInputElement | null>>([]);
  // Focus moves after the new digits render. Moving it before would land on a
  // box that still looks empty, and the no-gap rule would send it back.
  const pendingFocus = useRef<number | null>(null);

  function focusBox(index: number): void {
    const box = boxes.current[Math.max(0, Math.min(length - 1, index))];
    box?.focus();
    box?.select();
  }

  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    focusBox(pendingFocus.current);
    pendingFocus.current = null;
  });

  function commit(next: string, focusAt: number): void {
    const code = next.replace(/\D/g, '').slice(0, length);
    if (code === value) return;
    pendingFocus.current = focusAt;
    onChange(code);
    if (code.length === length) onComplete?.(code);
  }

  function handleInput(index: number, raw: string): void {
    const digits = raw.replace(/\D/g, '');
    if (digits === '') {
      // The box was cleared. Close the gap so the digits stay together.
      commit(value.slice(0, index) + value.slice(index + 1), index);
      return;
    }
    if (digits.length > 1) {
      // A paste or an SMS autofill: fill from this box onwards.
      const next = (value.slice(0, index) + digits).slice(0, length);
      commit(next, next.length);
      return;
    }
    commit(value.slice(0, index) + digits + value.slice(index + 1), index + 1);
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Backspace' && (value[index] ?? '') === '' && index > 0) {
      event.preventDefault();
      commit(value.slice(0, index - 1) + value.slice(index), index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusBox(Math.min(index + 1, value.length));
    }
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={`${id}-0`} className="text-small font-medium">
        {label}
      </label>
      <div className="grid grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(element) => {
              boxes.current[index] = element;
            }}
            id={`${id}-${index}`}
            {...(index > 0 && { 'aria-label': `Digit ${index + 1} of ${length}` })}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            value={value[index] ?? ''}
            onChange={(event) => handleInput(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={(event) => {
              // Digits fill from the left: never leave a gap.
              if (index > value.length) focusBox(value.length);
              else event.target.select();
            }}
            className={controlStyles(
              Boolean(error),
              'font-display text-title min-h-14 min-w-0 px-0 text-center font-semibold',
            )}
          />
        ))}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}
