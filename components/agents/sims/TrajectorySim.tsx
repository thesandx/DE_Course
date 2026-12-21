'use client';

import { useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { SimFrame, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import {
  addExtra,
  dropMenu,
  EXPECTED,
  judge,
  type MatchType,
  swapOrder,
} from '@/lib/course/agents/sims/trajectory';
import { cn } from '@/lib/utils';

const TYPES = [
  { value: 'EXACT', label: 'EXACT' },
  { value: 'IN_ORDER', label: 'IN_ORDER' },
  { value: 'ANY_ORDER', label: 'ANY_ORDER' },
] as const;

function Tools({ label, tools }: { label: string; tools: readonly string[] }) {
  return (
    <div className="bg-sunken border-line rounded-input flex min-w-0 flex-col gap-2 border p-3">
      <p className="text-small font-semibold">{label}</p>
      <ol className="flex flex-col gap-1.5">
        {tools.map((tool, index) => (
          <li
            key={tool}
            className={cn(
              'rounded-box text-small border px-3 py-1.5 font-mono break-words',
              EXPECTED.includes(tool)
                ? 'bg-easy-soft border-easy-bar'
                : 'bg-medium-soft border-medium-bar',
            )}
          >
            {index + 1}. {tool}
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Trajectory matching: the learner changes the tools Basil called and sees
 * which match types still pass.
 */
export function TrajectorySim() {
  const [type, setType] = useState<MatchType>('IN_ORDER');
  const [actual, setActual] = useState<readonly string[]>(EXPECTED);
  const verdict = judge(type, actual);

  return (
    <SimFrame
      title="Trajectory matching"
      intro="Compare the tools an eval case expects with the tools Basil called."
    >
      <Segmented<MatchType> label="match_type" options={TYPES} value={type} onChange={setType} />

      <div role="group" aria-label="Change what Basil called" className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => setActual(addExtra(actual))}>
          Add preload_memory
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setActual(swapOrder(actual))}>
          Swap the order
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setActual(dropMenu(actual))}>
          Drop get_menu
        </Button>
        <Button size="sm" variant="quiet" onClick={() => setActual(EXPECTED)}>
          Reset
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Tools label="Expected" tools={EXPECTED} />
        <Tools label="Called" tools={actual} />
      </div>

      <SimVerdict
        tone={verdict.pass ? 'ok' : 'no'}
        headline={verdict.pass ? 'Pass' : 'Fail'}
        text={verdict.text}
      />
    </SimFrame>
  );
}
