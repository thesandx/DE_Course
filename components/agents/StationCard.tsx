import Link from 'next/link';

import { Icon } from '@/components/layout/Icon';
import { lessonId, stationCode, stationProgress } from '@/lib/course/agents/catalog';
import { hueStyle } from '@/lib/course/hue';
import type { DoneMap } from '@/lib/course/progress';
import { cn } from '@/lib/utils';
import type { AgentStation } from '@/types/agents';

export interface StationCardProps {
  station: AgentStation;
  done: DoneMap;
  /** True for the first station that is not cleared yet. */
  next?: boolean;
}

/**
 * A station as a tile: its number and name, a dot per lesson, and the flag at
 * the end that turns gold when the station is cleared.
 */
export function StationCard({ station, done, next = false }: StationCardProps) {
  const hue = hueStyle(station.hue);
  const progress = stationProgress(station, done);
  return (
    <Link
      href={`/agents/stations/${station.slug}`}
      className={cn(
        'bg-surface rounded-card shadow-card hover:shadow-raised flex h-full flex-col gap-3 border border-t-4 p-5 transition-shadow',
        next ? 'border-ink' : 'border-line',
        hue.edge,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow text-ink-faint">{stationCode(station)}</span>
        {(progress.cleared || next) && (
          <span
            className={cn(
              'text-small rounded-pill border px-2.5 py-0.5 font-semibold',
              progress.cleared ? 'bg-easy-soft text-easy border-easy-bar' : 'border-line',
            )}
          >
            {progress.cleared ? 'Cleared' : 'Next station'}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-heading">{station.title}</h3>
        <p className="text-small text-ink-soft">{station.tag}</p>
      </div>
      <div className="relative flex items-center justify-between py-2" aria-hidden="true">
        <span
          className={cn('rounded-pill absolute inset-x-1 top-1/2 h-1 -translate-y-1/2', hue.fill)}
        />
        {station.lessons.map((lesson) => (
          <span
            key={lesson.slug}
            className={cn('relative inline-grid size-4 place-items-center rounded-full', hue.fill)}
          >
            {done[lessonId(station.slug, lesson.slug)] === undefined && (
              <span className="bg-surface size-2 rounded-full" />
            )}
          </span>
        ))}
        <span
          className={cn(
            'rounded-box relative inline-grid size-6 place-items-center',
            progress.cleared ? 'bg-gold text-gold-ink' : 'bg-night text-on-night',
          )}
        >
          <Icon name="trophy" filled className="size-3" />
        </span>
      </div>
      <p className="text-small text-ink-soft mt-auto">
        {progress.lessonsDone} of {progress.lessonsTotal} lessons
        {progress.missionDone ? ' · mission done' : ''}
        {progress.drillPassed ? ' · drill passed' : ''}
      </p>
    </Link>
  );
}
