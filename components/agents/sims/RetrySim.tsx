'use client';

import { useState } from 'react';

import { Range } from '@/components/k8s/sims/SimControls';
import { SimFrame, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import { type RetryRun, type RetrySetup, runRetry } from '@/lib/course/agents/sims/retry';
import { cn } from '@/lib/utils';

const FIRST_SEED = 7;

/**
 * 429 and backoff: the learner sets the retry options, runs a turn against a
 * busy model and sees how long the guest waits.
 */
export function RetrySim() {
  const [setup, setSetup] = useState<RetrySetup>({
    attempts: 5,
    initialDelay: 2,
    maxDelay: 30,
    busy: 60,
  });
  const [run, setRun] = useState<RetryRun | null>(null);

  function change(part: Partial<RetrySetup>): void {
    setSetup({ ...setup, ...part });
  }

  return (
    <SimFrame
      title="429 and backoff"
      intro="Each failed call waits longer before the next one. How long does the guest wait?"
    >
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <Range
          label="Attempts"
          min={1}
          max={8}
          value={setup.attempts}
          onChange={(attempts) => change({ attempts })}
        />
        <Range
          label="Initial delay"
          min={1}
          max={8}
          value={setup.initialDelay}
          display={`${setup.initialDelay} s`}
          onChange={(initialDelay) => change({ initialDelay })}
        />
        <Range
          label="Max delay"
          min={5}
          max={60}
          step={5}
          value={setup.maxDelay}
          display={`${setup.maxDelay} s`}
          onChange={(maxDelay) => change({ maxDelay })}
        />
        <Range
          label="Chance of a 429"
          min={0}
          max={95}
          step={5}
          value={setup.busy}
          display={`${setup.busy}%`}
          onChange={(busy) => change({ busy })}
        />
      </div>

      <div>
        <Button size="sm" onClick={() => setRun(runRetry(setup, run?.seed ?? FIRST_SEED))}>
          Run a turn
        </Button>
      </div>

      {run === null ? (
        <SimVerdict
          tone="meh"
          headline="Ready"
          text="Set the sliders, then run a turn on a busy preview model."
        />
      ) : (
        <>
          <ol aria-label="Attempts" className="flex flex-col gap-2">
            {run.attempts.map((attempt) => (
              <li key={attempt.number} className="flex flex-col gap-1">
                <span className="text-small flex justify-between gap-3">
                  <span className="text-ink-soft">
                    Attempt {attempt.number}, at {attempt.at.toFixed(1)} s
                  </span>
                  <span
                    className={cn(
                      'font-mono font-semibold',
                      attempt.ok ? 'text-easy' : 'text-hard',
                    )}
                  >
                    {attempt.ok ? '200 OK' : '429'}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="bg-sunken rounded-pill relative h-2 overflow-hidden"
                >
                  <span
                    className={cn(
                      'rounded-pill absolute inset-y-0 left-0',
                      attempt.ok ? 'bg-easy-bar' : 'bg-hard-bar',
                    )}
                    style={{ width: `${Math.max((attempt.at / run.waited) * 100, 2)}%` }}
                  />
                </span>
              </li>
            ))}
          </ol>
          <SimVerdict tone={run.tone} headline={run.headline} text={run.text} />
        </>
      )}
    </SimFrame>
  );
}
