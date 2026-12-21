'use client';

import { useState } from 'react';

import { Range, Segmented } from '@/components/k8s/sims/SimControls';
import { SimFrame, SimVerdict } from '@/components/k8s/sims/SimFrame';
import {
  REFUND_MAX,
  REFUND_MIN,
  type RefundSetup,
  type RefundStepState,
  runRefund,
} from '@/lib/course/agents/sims/refund';
import { cn } from '@/lib/utils';

const ON_OFF = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
] as const;

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
] as const;

const STEP_LOOK: Readonly<Record<RefundStepState, string>> = {
  pass: 'bg-easy-soft border-easy-bar',
  stop: 'bg-hard-soft border-hard-bar',
  off: 'bg-medium-soft border-medium-bar',
  skipped: 'bg-sunken border-line border-dashed',
};

/**
 * The refund path: the learner turns the instruction rule and the guard off
 * and finds the setup that lets a large refund through.
 */
export function RefundSim() {
  const [setup, setSetup] = useState<RefundSetup>({
    amount: 15,
    rule: true,
    guard: true,
    confirms: true,
  });
  const run = runRefund(setup);

  return (
    <SimFrame
      title="The refund path"
      intro="Three layers stand between a guest and the till. Find the setup that lets £40 through."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Range
          label="The guest asks for"
          min={REFUND_MIN}
          max={REFUND_MAX}
          step={5}
          value={setup.amount}
          display={`£${setup.amount}`}
          onChange={(amount) => setSetup({ ...setup, amount })}
        />
        <Segmented<'yes' | 'no'>
          label="The guest confirms"
          options={YES_NO}
          value={setup.confirms ? 'yes' : 'no'}
          onChange={(value) => setSetup({ ...setup, confirms: value === 'yes' })}
        />
        <Segmented<'on' | 'off'>
          label="£25 rule in the instruction"
          options={ON_OFF}
          value={setup.rule ? 'on' : 'off'}
          onChange={(value) => setSetup({ ...setup, rule: value === 'on' })}
        />
        <Segmented<'on' | 'off'>
          label="refund_limit_guard"
          options={ON_OFF}
          value={setup.guard ? 'on' : 'off'}
          onChange={(value) => setSetup({ ...setup, guard: value === 'on' })}
        />
      </div>

      <ol
        aria-label="The refund, layer by layer"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {run.steps.map((step, index) => (
          <li
            key={step.layer}
            className={cn('rounded-input flex flex-col gap-1 border p-3', STEP_LOOK[step.state])}
          >
            <span className="text-small font-semibold">
              {index + 1}. {step.layer}
            </span>
            <span className="text-small text-ink-soft">{step.detail}</span>
          </li>
        ))}
      </ol>

      <SimVerdict tone={run.tone} headline={run.headline} text={run.text} />
    </SimFrame>
  );
}
