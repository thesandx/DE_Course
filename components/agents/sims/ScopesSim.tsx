'use client';

import { useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { SimFrame, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import {
  isVisible,
  SCOPE_KEYS,
  scopeVerdict,
  type ScopeView,
} from '@/lib/course/agents/sims/scopes';
import { cn } from '@/lib/utils';

const VIEWS = [
  { value: 'same-turn', label: 'Priya, same turn' },
  { value: 'next-turn', label: 'Priya, next turn' },
  { value: 'new-session', label: 'Priya, new session' },
  { value: 'other-user', label: 'Sam, new session' },
] as const;

/**
 * State scopes: the learner writes four keys in one session, then looks from
 * a later turn, another session and another guest.
 */
export function ScopesSim() {
  const [written, setWritten] = useState<readonly string[]>([]);
  const [view, setView] = useState<ScopeView>('same-turn');
  const verdict = scopeVerdict(written, view);

  return (
    <SimFrame
      title="State scopes"
      intro="Priya writes keys in her lunch session. Then look from somewhere else."
    >
      <div role="group" aria-label="Write a key" className="flex flex-wrap gap-2">
        {SCOPE_KEYS.map(({ key }) => (
          <Button
            key={key}
            size="sm"
            variant="secondary"
            disabled={written.includes(key)}
            onClick={() => setWritten([...written, key])}
          >
            Write {key}
          </Button>
        ))}
        <Button size="sm" variant="quiet" onClick={() => setWritten([])}>
          Clear
        </Button>
      </div>

      <Segmented<ScopeView> label="Look from" options={VIEWS} value={view} onChange={setView} />

      <ul className="grid gap-3 sm:grid-cols-2">
        {SCOPE_KEYS.map(({ key, value, scope }) => {
          const saved = written.includes(key);
          const visible = saved && isVisible(key, view);
          return (
            <li
              key={key}
              className={cn(
                'rounded-input flex min-w-0 flex-col gap-1 border p-3',
                visible
                  ? 'bg-easy-soft border-easy-bar'
                  : saved
                    ? 'bg-hard-soft border-hard-bar border-dashed'
                    : 'bg-sunken border-line',
              )}
            >
              <span className="text-micro text-ink-soft">{scope}</span>
              <span className="text-small font-mono font-semibold break-words">{key}</span>
              <span className="text-small text-ink-soft">
                {visible ? `"${value}"` : saved ? 'Not visible here' : 'Not written yet'}
              </span>
            </li>
          );
        })}
      </ul>

      <SimVerdict tone={verdict.tone} headline={verdict.headline} text={verdict.text} />
    </SimFrame>
  );
}
