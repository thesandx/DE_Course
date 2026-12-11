'use client';

import { useState } from 'react';

import { SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import { useClock } from '@/hooks/useClock';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom } from '@/lib/course/spotlight/rooms';
import { BREATH_ROUND_SECONDS, BREATH_ROUNDS, breathAt } from '@/lib/course/spotlight/studio/games';

import { StudioFrame, WinLine } from './StudioFrame';

export interface BreathCoachProps {
  won: boolean;
}

const ROOM = getRoom('breath');
/** The square's corners in the drawing, in SVG units. */
const LOW = 30;
const HIGH = 190;

/**
 * The Breath coach: four rounds of box breathing (in 4, hold 4, out 4,
 * hold 4) with a dot that moves round a square, then the "I'm excited" reframe.
 */
export function BreathCoach({ won: alreadyWon }: BreathCoachProps) {
  const win = useStudioWin(ROOM?.win.id ?? 'breath-4', alreadyWon);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [stoppedEarly, setStoppedEarly] = useState(false);
  const [said, setSaid] = useState(false);
  const now = useClock(startedAt !== null, 80);
  const elapsed = startedAt === null || now === 0 ? 0 : Math.max(0, (now - startedAt) / 1000);
  const moment = breathAt(elapsed);
  const running = startedAt !== null && !moment.done;
  const finished = startedAt !== null && moment.done;
  const x = LOW + (HIGH - LOW) * moment.x;
  const y = LOW + (HIGH - LOW) * moment.y;

  return (
    <StudioFrame
      title="Breath coach"
      intro="Box breathing: in 4, hold 4, out 4, hold 4. Four rounds, about one minute. Use it before any talk, call or hard meeting."
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <svg
          viewBox="0 0 220 220"
          role="img"
          aria-label="Box breathing guide"
          className="w-full max-w-56 shrink-0"
        >
          <rect
            x={LOW}
            y={LOW}
            width={HIGH - LOW}
            height={HIGH - LOW}
            rx="10"
            className="fill-sunken stroke-line-strong"
            strokeWidth="3"
          />
          <text
            x="16"
            y="114"
            fontSize="13"
            textAnchor="middle"
            transform="rotate(-90 16 110)"
            className="fill-ink-faint"
          >
            in
          </text>
          <text x="110" y="20" fontSize="13" textAnchor="middle" className="fill-ink-faint">
            hold
          </text>
          <text
            x="204"
            y="114"
            fontSize="13"
            textAnchor="middle"
            transform="rotate(90 204 110)"
            className="fill-ink-faint"
          >
            out
          </text>
          <text x="110" y="212" fontSize="13" textAnchor="middle" className="fill-ink-faint">
            hold
          </text>
          <circle cx={x} cy={y} r="11" className="fill-brand" />
        </svg>
        <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <span aria-hidden="true" className="font-display text-display leading-none font-semibold">
            {finished ? '✓' : running ? moment.count : 4}
          </span>
          <p aria-live="polite" className="text-heading">
            {finished ? 'Done' : running ? moment.phase : 'Ready when you are'}
          </p>
          <p className="text-small text-ink-soft">
            {running
              ? `Round ${moment.round} of ${BREATH_ROUNDS}`
              : `${BREATH_ROUNDS} rounds · ${BREATH_ROUND_SECONDS} seconds each`}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              onClick={() => {
                setStartedAt(Date.now());
                setStoppedEarly(false);
                setSaid(false);
              }}
            >
              {startedAt === null ? 'Start' : 'Start again'}
            </Button>
            {running && (
              <Button
                variant="quiet"
                onClick={() => {
                  setStartedAt(null);
                  setStoppedEarly(true);
                }}
              >
                Stop
              </Button>
            )}
          </div>
        </div>
      </div>
      {stoppedEarly && (
        <SimVerdict
          tone="meh"
          headline="Stopped"
          text="Even one round helps. Four rounds is the full routine."
        />
      )}
      {finished && (
        <div className="flex flex-col gap-3">
          <SimVerdict
            tone="ok"
            headline="Calm and ready"
            text="Your breathing is slower and your voice will come out lower. Walk on within the next minute."
          />
          <p className="text-body">
            Now say it out loud: <strong>“I’m excited.”</strong>
          </p>
          <div>
            <Button
              variant="secondary"
              disabled={said}
              onClick={() => {
                setSaid(true);
                win.claim();
              }}
            >
              I said it
            </Button>
          </div>
          {said && (
            <SimVerdict
              tone="ok"
              headline="Excited, not scared"
              text="Same racing heart, better story. Go."
            />
          )}
        </div>
      )}
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
