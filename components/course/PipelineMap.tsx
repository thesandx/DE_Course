import Link from 'next/link';

import { cn } from '@/lib/utils';

/** One stage of the run graph: a track and how much of it is done. */
export interface PipelineStage {
  slug: string;
  title: string;
  /** From 0 to 1: lessons and problems done over the total. */
  ratio: number;
}

export interface PipelineMapProps {
  stages: readonly PipelineStage[];
  /** The track of the next lesson. It shows as the running stage. */
  runningSlug?: string | undefined;
}

type StageState = 'success' | 'running' | 'queued';

const STATE_LABEL: Record<StageState, string> = {
  success: 'success',
  running: 'running',
  queued: 'queued',
};

const STATE_DOT: Record<StageState, string> = {
  success: 'bg-brand',
  running: 'bg-iris motion-safe:animate-pulse',
  queued: 'bg-line-strong',
};

function stateOf(stage: PipelineStage, runningSlug: string | undefined): StageState {
  if (stage.ratio >= 1) return 'success';
  if (stage.slug === runningSlug) return 'running';
  return 'queued';
}

/**
 * The Data Engineering home's signature: every track as one stage of a
 * pipeline run, in order, with its state. It is the "Pipeline" world of
 * ADR-0029. The colours come from the world's tokens, so it reads in both modes.
 */
export function PipelineMap({ stages, runningSlug }: PipelineMapProps) {
  const succeeded = stages.filter((stage) => stage.ratio >= 1).length;
  return (
    <section
      aria-labelledby="pipeline-heading"
      className="bg-surface border-line rounded-card shadow-card flex flex-col gap-4 border p-5 md:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="eyebrow text-ink-faint">Run graph</p>
          <h2 id="pipeline-heading" className="text-title">
            Your pipeline
          </h2>
        </div>
        <p className="text-small text-ink-soft font-mono">
          {succeeded}/{stages.length} stages green
        </p>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {stages.map((stage, index) => {
          const state = stateOf(stage, runningSlug);
          const percent = Math.round(stage.ratio * 100);
          return (
            <li key={stage.slug} className="min-w-0">
              <Link
                href={`/de/tracks/${stage.slug}`}
                aria-label={`Stage ${index + 1}, ${stage.title}: ${STATE_LABEL[state]}, ${percent}%`}
                className={cn(
                  'rounded-input hover:border-line-strong flex min-h-11 flex-col gap-1.5 border px-3 py-2.5 transition-colors',
                  state === 'running' ? 'border-iris bg-sunken' : 'border-line bg-paper',
                )}
              >
                <span className="text-micro text-ink-faint flex items-center gap-1.5 font-mono">
                  <span
                    aria-hidden="true"
                    className={cn('size-2 rounded-full', STATE_DOT[state])}
                  />
                  {String(index + 1).padStart(2, '0')} · {STATE_LABEL[state]}
                </span>
                <span className="text-small truncate font-semibold">{stage.title}</span>
                <span
                  aria-hidden="true"
                  className="bg-sunken rounded-pill relative h-1 overflow-hidden"
                >
                  <span
                    className={cn(
                      'rounded-pill absolute inset-y-0 left-0',
                      state === 'running' ? 'bg-iris' : 'bg-brand',
                    )}
                    style={{ width: `${percent}%` }}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
