'use client';

import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { formatClock } from '@/lib/course/spotlight/studio/analyse';
import {
  formatTakeTime,
  PACE_TEXT,
  paceBand,
  progressSummary,
  type SavedTake,
} from '@/lib/course/spotlight/studio/takes';
import { cn } from '@/lib/utils';

import { scoreTone } from './TakeResults';

export interface TakeListProps {
  /** Newest first. */
  takes: readonly SavedTake[];
  openId: string | null;
  onOpen: (id: string) => void;
  more: boolean;
  onLoadMore: () => void;
}

const TONE = {
  ok: 'bg-easy-soft text-easy',
  meh: 'bg-medium-soft text-medium',
  no: 'bg-hard-soft text-hard',
} as const;

function change(from: number, to: number, unit: string): string {
  return `${Math.round(from)} → ${Math.round(to)}${unit}`;
}

/** The learner's takes, newest first, and how far they came since the first. */
export function TakeList({ takes, openId, onOpen, more, onLoadMore }: TakeListProps) {
  const progress = progressSummary(takes);

  return (
    <section aria-labelledby="your-takes" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="your-takes" className="text-heading">
          Your takes
        </h3>
        <p className="text-small text-ink-soft">
          {takes.length}
          {more ? '+' : ''} saved in your account
        </p>
      </div>

      {progress !== null && (
        <p className="bg-easy-soft text-ink rounded-input text-small p-3">
          <strong>Since your first take</strong> ({formatTakeTime(progress.first.recordedAt)}):
          score {change(progress.first.score, progress.last.score, '')}
          {progress.first.wpm !== null && progress.last.wpm !== null
            ? `, speed ${change(progress.first.wpm, progress.last.wpm, ' wpm')}`
            : ''}
          {progress.first.fillersPerMinute !== null && progress.last.fillersPerMinute !== null
            ? `, fillers ${progress.first.fillersPerMinute.toFixed(1)} → ${progress.last.fillersPerMinute.toFixed(1)} a minute`
            : ''}
          .
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {takes.map((take) => {
          const open = take.id === openId;
          return (
            <li key={take.id}>
              <button
                type="button"
                aria-current={open ? 'true' : undefined}
                onClick={() => onOpen(take.id)}
                className={cn(
                  'rounded-input flex min-h-11 w-full items-center gap-3 border p-3 text-left transition-colors',
                  open
                    ? 'border-brand bg-brand-soft'
                    : 'border-line bg-surface hover:border-line-strong',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full',
                    take.video !== null ? 'bg-night text-on-night' : 'bg-sunken text-ink-soft',
                  )}
                >
                  <Icon name={take.video !== null ? 'video' : 'mic'} className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-small font-semibold">
                    {formatTakeTime(take.recordedAt)}
                  </span>
                  <span className="text-micro text-ink-soft truncate">
                    {take.topic} · {formatClock(take.seconds)}
                  </span>
                </span>
                {take.wpm !== null && (
                  <span
                    className={cn(
                      'rounded-pill text-micro shrink-0 px-2 py-1 font-semibold tabular-nums',
                      TONE[PACE_TEXT[paceBand(take.wpm)].tone],
                    )}
                  >
                    {Math.round(take.wpm)} wpm
                  </span>
                )}
                {take.words > 0 && (
                  <span
                    className={cn(
                      'rounded-pill text-micro shrink-0 px-2 py-1 font-semibold tabular-nums',
                      TONE[scoreTone(take.score)],
                    )}
                  >
                    {take.score}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {more && (
        <div>
          <Button size="sm" variant="quiet" onClick={onLoadMore}>
            Show older takes
          </Button>
        </div>
      )}
    </section>
  );
}
