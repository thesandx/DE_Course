'use client';

import { useState } from 'react';

import { InlineText } from '@/components/course/InlineText';
import { Segmented } from '@/components/k8s/sims/SimControls';
import { SIM_TONE, SimFrame, type SimTone, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import {
  isTurnDone,
  type LoopMessage,
  nextEvent,
  startTurn,
  turnCounts,
  turnEvents,
} from '@/lib/course/agents/sims/loop';
import { cn } from '@/lib/utils';

const MESSAGES = [
  { value: 'allergen', label: 'Allergen' },
  { value: 'table', label: 'Table' },
  { value: 'hello', label: 'Greeting' },
] as const;

const BACK_OFFICE = [
  { value: 'up', label: 'Up' },
  { value: 'down', label: 'Down' },
] as const;

/**
 * One turn of the agent loop, event by event: the message, the model calls,
 * the tool and the answer. With The Pass down, a tool that returns a status
 * keeps the turn alive.
 */
export function AgentLoopSim() {
  const [turn, setTurn] = useState(() => startTurn('allergen', false));
  const events = turnEvents(turn);
  const seen = events.slice(0, turn.step);
  const last = seen.at(-1);
  const counts = turnCounts(turn);
  const done = isTurnDone(turn);
  const failed = done && turn.down && counts.tool > 0;
  const tone: SimTone = done && !failed ? 'ok' : 'meh';

  return (
    <SimFrame
      title="The agent loop"
      intro="Step through one turn of Basil. Then take the back office down and run it again."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Segmented<LoopMessage>
          label="Guest message"
          options={MESSAGES}
          value={turn.message}
          onChange={(message) => setTurn(startTurn(message, turn.down))}
        />
        <Segmented<'up' | 'down'>
          label="The Pass"
          options={BACK_OFFICE}
          value={turn.down ? 'down' : 'up'}
          onChange={(value) => setTurn(startTurn(turn.message, value === 'down'))}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={done} onClick={() => setTurn(nextEvent(turn))}>
          Next event
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setTurn(startTurn(turn.message, turn.down))}
        >
          Start again
        </Button>
      </div>

      {seen.length > 0 && (
        <ol aria-label="The turn so far" className="flex flex-col gap-2">
          {seen.map((event, index) => (
            <li
              key={event.label}
              className="border-line rounded-input flex min-w-0 flex-col gap-1 border p-3"
            >
              <span
                className={cn(
                  'text-small font-mono font-semibold',
                  event.kind === 'model' ? 'text-iris' : 'text-brand-deep',
                )}
              >
                {index + 1}. {event.label}
              </span>
              <span className="text-small text-ink-soft break-words">{event.detail}</span>
            </li>
          ))}
        </ol>
      )}

      <dl className="grid grid-cols-3 gap-2">
        {[
          { label: 'Model calls', value: counts.model },
          { label: 'Tool calls', value: counts.tool },
          { label: 'Events', value: counts.events },
        ].map((stat) => (
          <div key={stat.label} className="bg-sunken rounded-input flex flex-col p-3">
            <dt className="text-micro text-ink-soft">{stat.label}</dt>
            <dd className="text-heading font-mono">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {done ? (
        <SimVerdict
          tone={tone}
          headline={failed ? 'Failed well' : 'Done'}
          text={
            failed
              ? 'The back office was down. The tool returned «status: error», and Basil said sorry instead of guessing.'
              : `The turn took ${counts.model} model ${counts.model === 1 ? 'call' : 'calls'} and ${counts.tool} tool ${counts.tool === 1 ? 'call' : 'calls'}.`
          }
        />
      ) : (
        <p aria-live="polite" className="text-small bg-sunken rounded-input text-ink-soft p-3">
          <strong className={cn('rounded-pill mr-2 inline-block px-2.5 py-0.5', SIM_TONE.meh)}>
            {last === undefined ? 'Ready' : 'In progress'}
          </strong>
          <InlineText text={last?.why ?? 'Select **Next event** to send the guest message.'} />
        </p>
      )}
    </SimFrame>
  );
}
