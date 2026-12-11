import { Icon } from '@/components/layout/Icon';
import { STUDIO_WIN_XP } from '@/lib/course/spotlight/catalog';
import { cn } from '@/lib/utils';

export interface StudioFrameProps {
  title: string;
  /** One line on what the learner does in the room. */
  intro: string;
  children: React.ReactNode;
}

/** The card every studio room sits in: a label, a title and one line of help. */
export function StudioFrame({ title, intro, children }: StudioFrameProps) {
  return (
    <section
      aria-label={`Studio: ${title}`}
      className="bg-surface border-line rounded-card shadow-card flex min-w-0 flex-col gap-5 border p-5 sm:p-6"
    >
      <header className="flex flex-col gap-1">
        <p className="eyebrow text-brand-deep">Studio</p>
        <h2 className="text-title">{title}</h2>
        <p className="text-small text-ink-soft">{intro}</p>
      </header>
      {children}
    </section>
  );
}

export interface WinLineProps {
  won: boolean;
  /** What the learner does to earn the win. */
  target: string;
  error: string | null;
}

/** The room's one-time win at its foot: the target, or the win once earned. */
export function WinLine({ won, target, error }: WinLineProps) {
  return (
    <div className="border-line flex flex-col gap-1 border-t pt-3">
      <p
        aria-live="polite"
        className={cn('text-small flex items-start gap-2', won ? 'text-easy' : 'text-ink-soft')}
      >
        <Icon name={won ? 'trophy' : 'star'} filled={won} className="mt-0.5 size-4 shrink-0" />
        <span>
          {won ? (
            <strong>Studio win saved. +{STUDIO_WIN_XP} XP.</strong>
          ) : (
            <>
              <strong className="text-ink">Studio win, +{STUDIO_WIN_XP} XP once:</strong> {target}
            </>
          )}
        </span>
      </p>
      {error !== null && <p className="text-small text-hard">{error}</p>}
    </div>
  );
}

export interface MetricProps {
  value: string;
  label: string;
  tone?: 'ok' | 'meh' | 'no' | 'plain';
}

const METRIC_TONE = {
  ok: 'bg-easy-soft text-easy',
  meh: 'bg-medium-soft text-medium',
  no: 'bg-hard-soft text-hard',
  plain: 'bg-sunken text-ink',
} as const;

/** One number of a result, coloured by how good it is. */
export function Metric({ value, label, tone = 'plain' }: MetricProps) {
  return (
    <div className={cn('rounded-input flex flex-col gap-0.5 p-3', METRIC_TONE[tone])}>
      <span className="font-display text-title leading-none font-semibold">{value}</span>
      <span className="text-micro">{label}</span>
    </div>
  );
}
