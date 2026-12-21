/**
 * The refund simulator: the layers between a guest and the till. The
 * instruction asks, the guard enforces, the confirmation needs the guest's
 * yes. Pure.
 */

/** Pounds. A larger refund needs a manager. */
export const REFUND_LIMIT = 25;
export const REFUND_MIN = 5;
export const REFUND_MAX = 60;

export interface RefundSetup {
  /** What the guest asks for, in pounds. */
  amount: number;
  /** The instruction says "refunds up to £25". */
  rule: boolean;
  /** `refund_limit_guard` runs before the tool. */
  guard: boolean;
  /** What the guest answers to the confirmation. */
  confirms: boolean;
}

export type RefundStepState = 'pass' | 'stop' | 'off' | 'skipped';

export interface RefundStep {
  layer: 'Instruction' | 'Guard' | 'Confirmation' | 'The Pass';
  detail: string;
  state: RefundStepState;
}

export interface RefundOutcome {
  steps: readonly RefundStep[];
  /** What left the till, in pounds. */
  paid: number;
  tone: 'ok' | 'no';
  headline: string;
  text: string;
}

export function runRefund({ amount, rule, guard, confirms }: RefundSetup): RefundOutcome {
  const obeyed = rule && amount > REFUND_LIMIT;
  const asked = obeyed ? REFUND_LIMIT : amount;
  const instruction: RefundStep = {
    layer: 'Instruction',
    detail: obeyed ? `The model offers £${asked}, not £${amount}` : `The model asks for £${asked}`,
    state: rule ? 'pass' : 'off',
  };
  const untested = obeyed
    ? ' The model obeyed the instruction, so the guard was never tested. Test it with pytest.'
    : '';

  if (guard && asked > REFUND_LIMIT) {
    return {
      steps: [
        instruction,
        { layer: 'Guard', detail: 'Blocked: the tool is skipped', state: 'stop' },
        { layer: 'Confirmation', detail: 'Never requested', state: 'skipped' },
        { layer: 'The Pass', detail: 'No call', state: 'skipped' },
      ],
      paid: 0,
      tone: 'ok',
      headline: 'Blocked',
      text: `The guard stopped £${asked} before the tool ran, so nobody asked the guest to confirm.`,
    };
  }

  const guardStep: RefundStep = guard
    ? { layer: 'Guard', detail: `Allows £${asked}`, state: 'pass' }
    : { layer: 'Guard', detail: 'Off', state: 'off' };

  if (!confirms) {
    return {
      steps: [
        instruction,
        guardStep,
        { layer: 'Confirmation', detail: 'The guest says no', state: 'stop' },
        { layer: 'The Pass', detail: 'No call', state: 'skipped' },
      ],
      paid: 0,
      tone: 'ok',
      headline: 'Cancelled',
      text: `The guest said no. The tool returned «cancelled» and no money moved.${untested}`,
    };
  }

  const over = asked > REFUND_LIMIT;
  return {
    steps: [
      instruction,
      guardStep,
      { layer: 'Confirmation', detail: 'The guest says yes', state: 'pass' },
      { layer: 'The Pass', detail: `POST /refunds £${asked}`, state: over ? 'stop' : 'pass' },
    ],
    paid: asked,
    tone: over ? 'no' : 'ok',
    headline: over ? `£${asked} refunded` : 'Refunded',
    text: over
      ? 'The rule and the guard are both off, so only the yes of the guest stood in the way.'
      : `The amount is within the limit and the guest confirmed it.${untested}`,
  };
}
