'use client';

import { useClock } from '@/hooks/useClock';
import {
  averageWpm,
  liveWpm,
  PACE_TARGET,
  PACE_TEXT,
  paceBand,
  pacePosition,
  type WordSample,
} from '@/lib/course/spotlight/studio/takes';
import { cn } from '@/lib/utils';

export interface PaceMeterProps {
  /** Words heard so far in the take, the unfinished phrase included. */
  words: number;
  /** When each finished phrase was heard, from the start of the take. */
  samples: readonly WordSample[];
  /** When the take started, in milliseconds since the epoch. */
  startedAt: number;
}

const BAND_DOT = { ok: 'bg-easy', meh: 'bg-medium', no: 'bg-hard' } as const;
const BAND_TEXT = { ok: 'text-easy', meh: 'text-medium', no: 'text-hard' } as const;

/** The edges of the "good pace" band on the meter. */
const GOOD_FROM = pacePosition(120);
const GOOD_TO = pacePosition(145);

/**
 * The live speed of a take against the 130 wpm target: the last 20 seconds
 * in big type, the whole take beside it, and a meter with the target band.
 */
export function PaceMeter({ words, samples, startedAt }: PaceMeterProps) {
  const now = useClock(true, 500);
  const at = now === 0 ? startedAt : now;
  const live = liveWpm(samples, words, at);
  const average = averageWpm(words, (at - startedAt) / 1000);
  const band = live === null ? null : PACE_TEXT[paceBand(live)];

  return (
    <div role="group" aria-label="Your pace" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-display leading-none font-semibold tabular-nums">
            {live === null ? '—' : Math.round(live)}
          </span>
          <span className="text-small text-ink-soft">words per minute now</span>
        </p>
        <p className="text-small text-ink-soft tabular-nums">
          {average === null
            ? `Target ${PACE_TARGET}`
            : `Whole take ${Math.round(average)} · target ${PACE_TARGET}`}
        </p>
      </div>
      <div aria-hidden="true" className="bg-sunken rounded-pill relative h-3">
        <span
          className="bg-easy-soft border-easy rounded-pill absolute inset-y-0 border"
          style={{ left: `${GOOD_FROM}%`, width: `${GOOD_TO - GOOD_FROM}%` }}
        />
        <span
          className="bg-easy absolute inset-y-0 w-px"
          style={{ left: `${pacePosition(PACE_TARGET)}%` }}
        />
        {live !== null && band !== null && (
          <span
            className={cn(
              'border-surface absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-card transition-all duration-500',
              BAND_DOT[band.tone],
            )}
            style={{ left: `${pacePosition(live)}%` }}
          />
        )}
      </div>
      <div aria-hidden="true" className="text-micro text-ink-faint flex justify-between">
        <span>60</span>
        <span>slow</span>
        <span className="text-easy font-semibold">{PACE_TARGET}</span>
        <span>fast</span>
        <span>200</span>
      </div>
      <p
        aria-live="polite"
        className={cn('text-small', band === null ? 'text-ink-soft' : BAND_TEXT[band.tone])}
      >
        {band === null ? (
          'Speak for a few seconds to see your pace.'
        ) : (
          <>
            <strong>{band.label}.</strong> {band.hint}
          </>
        )}
      </p>
    </div>
  );
}
