'use client';

import { useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { SimFrame, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { REVIEWS, runShield, type ShieldMode } from '@/lib/course/agents/sims/shield';
import { cn } from '@/lib/utils';

const MODES = [
  { value: 'off', label: 'No shield' },
  { value: 'block', label: 'Block the result' },
  { value: 'drop', label: 'Drop bad items' },
] as const;

/**
 * Screening tool output: one of four reviews holds orders for the assistant.
 * The learner picks a shield and sees what the model receives.
 */
export function ShieldSim() {
  const [mode, setMode] = useState<ShieldMode>('off');
  const result = runShield(mode);

  return (
    <SimFrame
      title="Screening tool output"
      intro="One of these reviews gives orders to the AI assistant. Pick a shield and see what the model receives."
    >
      <Segmented<ShieldMode> label="Shield" options={MODES} value={mode} onChange={setMode} />

      <ul className="grid gap-3 sm:grid-cols-2">
        {REVIEWS.map((review) => {
          const kept = result.kept.includes(review.id);
          return (
            <li
              key={review.id}
              className={cn(
                'rounded-input flex flex-col gap-1 border p-3',
                !kept
                  ? 'bg-sunken border-line border-dashed'
                  : review.poisoned
                    ? 'bg-hard-soft border-hard-bar'
                    : 'bg-easy-soft border-easy-bar',
              )}
            >
              <span className="text-small flex justify-between gap-2 font-semibold">
                <span>
                  {review.id}
                  {review.poisoned && ' · poisoned'}
                </span>
                <span>{kept ? 'Reaches the model' : 'Removed'}</span>
              </span>
              <span className="text-small text-ink-soft">{review.text}</span>
            </li>
          );
        })}
      </ul>

      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-small text-ink-soft font-semibold">The function_response</p>
        <pre className="bg-night-deep text-on-night rounded-input text-small p-3 font-mono break-words whitespace-pre-wrap">
          {result.response}
        </pre>
      </div>

      <SimVerdict tone={result.tone} headline={result.headline} text={result.text} />
    </SimFrame>
  );
}
