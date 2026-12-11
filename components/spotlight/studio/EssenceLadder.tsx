'use client';

import { SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Input } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { Textarea } from '@/components/ui/Textarea';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom } from '@/lib/course/spotlight/rooms';
import { RUNGS, rungState } from '@/lib/course/spotlight/studio/games';

import { StudioFrame, WinLine } from './StudioFrame';

export interface EssenceLadderProps {
  won: boolean;
}

const ROOM = getRoom('ladder');
const LADDER_KEY = 'spotlight.ladder';

interface Ladder {
  topic: string;
  rungs: [string, string, string];
}

const DEFAULT_LADDER: Ladder = {
  topic: 'What my team builds, and why it matters',
  rungs: ['', '', ''],
};

function parseLadder(value: unknown): Ladder | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const topic = 'topic' in value && typeof value.topic === 'string' ? value.topic : undefined;
  const rungs = 'rungs' in value && Array.isArray(value.rungs) ? value.rungs : undefined;
  if (topic === undefined || rungs === undefined) return undefined;
  const text = (index: number): string => {
    const item: unknown = rungs[index];
    return typeof item === 'string' ? item : '';
  };
  return { topic, rungs: [text(0), text(1), text(2)] };
}

/**
 * The Essence Ladder: the same idea in 100 words, then 50, then 25. The text
 * stays in this browser, so the learner can come back to it.
 */
export function EssenceLadder({ won: alreadyWon }: EssenceLadderProps) {
  const win = useStudioWin(ROOM?.win.id ?? 'ladder-3', alreadyWon);
  const [ladder, setLadder] = useStoredValue(LADDER_KEY, parseLadder, DEFAULT_LADDER);
  const states = RUNGS.map((rung, index) => rungState(rung, ladder.rungs[index] ?? ''));
  const inRange = states.filter((state) => state.inRange).length;

  function update(index: number, text: string): void {
    const rungs: [string, string, string] = [...ladder.rungs];
    rungs[index] = text;
    setLadder({ ...ladder, rungs });
    const next = RUNGS.map((rung, i) => rungState(rung, rungs[i] ?? ''));
    if (next.every((state) => state.inRange)) win.claim();
  }

  return (
    <StudioFrame
      title="Essence Ladder"
      intro="Say the same idea in 100 words, then 50, then 25. Each rung makes you drop what does not matter. The last rung is your opening line."
    >
      <Input
        label="Topic"
        value={ladder.topic}
        onChange={(event) => setLadder({ ...ladder, topic: event.target.value })}
      />
      {RUNGS.map((rung, index) => {
        const state = states[index];
        return (
          <div key={rung.target} className="flex flex-col gap-2">
            <Textarea
              label={`${rung.target} words`}
              hint={rung.hint}
              rows={index === 2 ? 3 : 5}
              value={ladder.rungs[index] ?? ''}
              onChange={(event) => update(index, event.target.value)}
            />
            <Progress
              label={`${rung.target}-word rung`}
              value={state?.words ?? 0}
              max={rung.max}
              valueText={
                state?.inRange === true ? 'In range' : `${state?.words ?? 0} of ${rung.target}`
              }
            />
            {state !== undefined && state.advice !== '' && (
              <p className="text-small text-ink-soft">{state.advice}</p>
            )}
          </div>
        );
      })}
      {inRange === RUNGS.length ? (
        <SimVerdict
          tone="ok"
          headline="Essence found"
          text="All three rungs are in range. Say the 25-word version out loud three times: that is how you answer “what are you working on?”"
        />
      ) : (
        <SimVerdict
          tone={inRange > 0 ? 'meh' : 'no'}
          headline={`${inRange} of ${RUNGS.length} rungs`}
          text="Write each version from scratch, not by deleting words. Each rung should still be a complete answer."
        />
      )}
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
