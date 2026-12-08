import Link from 'next/link';

import { InlineText } from '@/components/course/InlineText';
import { Prose } from '@/components/course/Prose';
import { CodeBlock } from '@/components/gcp/CodeBlock';
import { LabTick } from '@/components/gcp/LabProgress';
import { Icon } from '@/components/layout/Icon';
import { cn } from '@/lib/utils';
import type { DockerLabStep } from '@/types/course';

export interface DockerLabStepCardProps {
  /** The anchor and the tick id, such as "step-3" or "cleanup-1". */
  id: string;
  /** What the badge says, such as "3" or "C1". */
  badge: string;
  /** "Step 3 of 14" or "Cleanup 1 of 2". */
  eyebrow: string;
  step: DockerLabStep;
  /** The lessons the step practises, with their links. */
  lessons: readonly { title: string; href: string }[];
  /** The `fill` class of the track's hue, for the badge. */
  fill: string;
  tone?: 'step' | 'cleanup';
}

/**
 * One step of a Docker lab: why it matters, an optional prediction, the
 * commands for the WSL terminal, the output to expect, and where to look in
 * a browser. A break-it step wears the amber tone. The tick at the foot is
 * the only client part.
 */
export function DockerLabStepCard({
  id,
  badge,
  eyebrow,
  step,
  lessons,
  fill,
  tone = 'step',
}: DockerLabStepCardProps) {
  const broken = tone === 'step' && step.kind === 'break';

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        'bg-surface rounded-card shadow-card flex scroll-mt-20 flex-col gap-4 border p-5 sm:p-6',
        tone === 'cleanup' ? 'border-hard-bar' : broken ? 'border-medium-bar' : 'border-line',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'rounded-input text-small inline-grid h-9 min-w-9 shrink-0 place-items-center px-2 font-mono font-semibold',
            tone === 'cleanup'
              ? 'bg-hard-soft text-hard'
              : broken
                ? 'bg-medium-soft text-medium'
                : cn(fill, 'text-ink'),
          )}
        >
          {badge}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p
            className={cn(
              'eyebrow',
              tone === 'cleanup' ? 'text-hard' : broken ? 'text-medium' : 'text-ink-faint',
            )}
          >
            {broken ? `${eyebrow} · Break it` : eyebrow}
          </p>
          <h3 id={`${id}-heading`} className="text-heading">
            {step.title}
          </h3>
        </div>
      </div>

      {lessons.length > 0 && (
        <ul aria-label="Lessons practised" className="flex flex-wrap gap-2">
          {lessons.map((lesson) => (
            <li key={lesson.href}>
              <Link
                href={lesson.href}
                className="bg-sunken text-micro text-ink-soft rounded-pill hover:text-ink inline-flex min-h-8 items-center px-3 py-1 font-medium"
              >
                {lesson.title}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Prose source={step.body} />

      {step.predict !== undefined && (
        <div className="bg-medium-soft rounded-input flex flex-col gap-1 p-4">
          <p className="eyebrow text-medium">Predict first</p>
          <p className="text-body">
            <InlineText text={step.predict} />
          </p>
        </div>
      )}

      {step.shell !== undefined && <CodeBlock label="WSL terminal" code={step.shell} />}

      {step.check !== undefined && (
        <div className="bg-easy-soft rounded-input flex flex-col gap-1 p-4">
          <p className="eyebrow text-easy">You should see</p>
          <Prose source={step.check} />
        </div>
      )}

      {step.ui !== undefined && (
        <div className="bg-sunken border-line rounded-input flex flex-col gap-1 border p-4">
          <p className="eyebrow text-ink-soft flex items-center gap-1.5">
            <Icon name="monitor" className="size-4" />
            See it in the browser
          </p>
          <Prose source={step.ui} />
        </div>
      )}

      <div className="border-line border-t pt-2">
        <LabTick id={id} label={tone === 'cleanup' ? 'I removed this' : 'I did this step'} />
      </div>
    </section>
  );
}
