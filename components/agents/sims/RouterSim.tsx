'use client';

import { useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { SimFrame, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import {
  DESCRIPTIONS,
  type Descriptions,
  DESKS,
  MESSAGES,
  type RouteEntry,
  sendMessage,
  startRouter,
} from '@/lib/course/agents/sims/router';
import { cn } from '@/lib/utils';

const MODES = [
  { value: 'specific', label: 'Specific' },
  { value: 'vague', label: 'Vague' },
] as const;

function explain(entry: RouteEntry): string {
  if (entry.desk !== entry.wanted) {
    return entry.guessed
      ? 'Vague descriptions give the model nothing to match, so it guesses.'
      : 'The desk kept a question that another desk should answer.';
  }
  return entry.guessed
    ? 'The right desk, but by luck: no description matched the message.'
    : `The description of ${entry.desk} matches words in the message.`;
}

/**
 * Routing by description: the learner sends guest messages and sees which
 * desk gets them. Vague descriptions turn the routing into a guess.
 */
export function RouterSim() {
  const [state, setState] = useState(() => startRouter('specific'));
  const last = state.log[0];

  return (
    <SimFrame
      title="Routing by description"
      intro="Send guest messages to the brigade. Then make the descriptions vague and send them again."
    >
      <Segmented<Descriptions>
        label="Descriptions of the desks"
        options={MODES}
        value={state.descriptions}
        onChange={(descriptions) => setState(startRouter(descriptions))}
      />

      <ul className="grid gap-3 md:grid-cols-3">
        {DESKS.map((desk) => {
          const holds = state.holder === desk;
          return (
            <li
              key={desk}
              className={cn(
                'rounded-input flex flex-col gap-1 border p-3',
                holds ? 'bg-brand-soft border-brand-deep' : 'bg-sunken border-line',
              )}
            >
              <span className="text-small flex justify-between gap-2 font-semibold">
                <span className="font-mono">{desk}</span>
                {holds && <span className="text-brand-deep">has the guest</span>}
              </span>
              <span className="text-small text-ink-soft">
                {DESCRIPTIONS[state.descriptions][desk]}
              </span>
            </li>
          );
        })}
      </ul>

      <div role="group" aria-label="Guest messages" className="flex flex-wrap gap-2">
        {MESSAGES.map((message) => (
          <Button
            key={message.text}
            size="sm"
            variant="secondary"
            onClick={() => setState(sendMessage(state, message))}
          >
            {message.text}
          </Button>
        ))}
      </div>

      {state.log.length > 0 && (
        <ol aria-label="Routed messages, newest first" className="flex flex-col gap-2">
          {state.log.map((entry, index) => (
            <li
              key={state.total - index}
              className="border-line rounded-input flex min-w-0 flex-col gap-0.5 border p-3"
            >
              <span className="text-small font-semibold">{entry.text}</span>
              <span className="text-small text-ink-soft font-mono break-words">{entry.path}</span>
              {entry.desk !== entry.wanted && (
                <span className="text-small text-hard font-semibold">Should be {entry.wanted}</span>
              )}
            </li>
          ))}
        </ol>
      )}

      {last === undefined ? (
        <SimVerdict
          tone="meh"
          headline="Ready"
          text="Send a message and see which desk answers it."
        />
      ) : (
        <SimVerdict
          tone={last.desk !== last.wanted ? 'no' : last.guessed ? 'meh' : 'ok'}
          headline={last.desk === last.wanted ? 'Right desk' : 'Wrong desk'}
          text={`${explain(last)} Score: ${state.right} of ${state.total}.`}
        />
      )}
    </SimFrame>
  );
}
