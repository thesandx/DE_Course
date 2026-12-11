import { InlineText } from '@/components/course/InlineText';
import { LabTick } from '@/components/gcp/LabProgress';
import { Predict } from '@/components/k8s/Predict';
import { cn } from '@/lib/utils';
import type { SpotlightLabStep } from '@/types/spotlight';

import { HearIt } from './HearIt';
import { PausedScript } from './PausedScript';

export interface SpeakStepCardProps {
  /** The anchor and the tick id, such as "step-3". */
  id: string;
  number: number;
  step: SpotlightLabStep;
  /** The `fill` class of the act's hue, for the number badge. */
  fill: string;
}

function badgesOf(step: SpotlightLabStep): Array<{ label: string; tone: string }> {
  return [
    ...(step.script !== undefined ? [{ label: 'Script', tone: 'bg-sunken text-ink-soft' }] : []),
    ...(step.record === true ? [{ label: 'Record', tone: 'bg-iris/15 text-iris' }] : []),
    ...(step.partner === true
      ? [{ label: 'With a partner', tone: 'bg-sunken text-ink-soft' }]
      : []),
    ...(step.breakIt === true ? [{ label: 'Break it', tone: 'bg-hard-soft text-hard' }] : []),
    ...(step.realWorld === true
      ? [{ label: 'Real world', tone: 'bg-medium-soft text-medium' }]
      : []),
    ...(step.predict !== undefined
      ? [{ label: 'Predict', tone: 'bg-brand-soft text-brand-deep' }]
      : []),
  ];
}

/**
 * One speaking step: what to do, the lines to say with their pause marks,
 * and what the learner should hear when it worked. A step with a prediction
 * hides the rest until the learner has guessed. The tick is kept in the
 * browser.
 */
export function SpeakStepCard({ id, number, step, fill }: SpeakStepCardProps) {
  const badges = badgesOf(step);

  const work =
    step.script === undefined && step.result === undefined ? null : (
      <div className="flex min-w-0 flex-col gap-3">
        {step.script !== undefined && (
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow text-ink-faint">Say it out loud</p>
              <HearIt script={step.script} />
            </div>
            <PausedScript text={step.script} />
          </div>
        )}
        {step.result !== undefined && (
          <div className="bg-easy-soft rounded-input flex min-w-0 flex-col gap-2 p-4">
            <p className="eyebrow text-easy">What you should hear</p>
            <p className="text-small text-ink leading-relaxed break-words whitespace-pre-wrap">
              {step.result}
            </p>
          </div>
        )}
      </div>
    );

  return (
    <li
      id={id}
      className={cn(
        'bg-surface rounded-card shadow-card flex min-w-0 scroll-mt-20 flex-col gap-4 border p-4 sm:p-5',
        step.breakIt === true ? 'border-hard-bar' : 'border-line',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            'rounded-input text-small text-ink inline-grid size-8 shrink-0 place-items-center font-mono font-semibold',
            fill,
          )}
        >
          {number}
        </span>
        <span className="sr-only">Step {number}</span>
        {badges.map((badge) => (
          <span
            key={badge.label}
            className={cn('rounded-pill text-micro px-2.5 py-1 font-semibold', badge.tone)}
          >
            {badge.label}
          </span>
        ))}
      </div>
      <p className="text-body">
        <InlineText text={step.text} />
      </p>
      {step.predict !== undefined ? (
        <Predict
          question={step.predict}
          lockedText="Answer the prediction to see the script and what you should hear."
        >
          {work}
        </Predict>
      ) : (
        work
      )}
      <div className="border-line border-t pt-2">
        <LabTick id={id} label="I did this step" />
      </div>
    </li>
  );
}
