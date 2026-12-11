import Link from 'next/link';

import type { ScreenShell } from '@/components/gcp/screens/types';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { PageHeading } from '@/components/layout/PageHeading';
import {
  CASE_QUESTIONS,
  CASE_STUDIES,
  CASE_XP,
  caseId,
  caseProgress,
  caseStudyHref,
  PCA,
} from '@/lib/course/gcp-architect/catalog';
import { hueStyle } from '@/lib/course/hue';
import type { ProgressRecord } from '@/lib/course/progress';
import { cn } from '@/lib/utils';

export interface CaseStudiesScreenProps {
  shell: ScreenShell;
  progress: ProgressRecord;
}

/** The four case studies of the Cloud Architect exam, with the learner's drill results. */
export function CaseStudiesScreen({ shell, progress }: CaseStudiesScreenProps) {
  const total = caseProgress(progress.done);

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow={PCA.words.label} title="Case studies">
          The exam shows two of these four companies and sets about one question in four at them.
          Learn each one until you can name its needs from memory, then pass its drill.
        </PageHeading>

        <section
          aria-label="How to study a case study"
          className="bg-night-soft rounded-sheet text-on-night flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between md:p-7"
        >
          <div className="flex flex-col gap-2">
            <p className="eyebrow text-on-night-soft">How to study one</p>
            <p className="text-body text-on-night-soft max-w-2xl">
              Read the situation, then cover the answers and say which product meets each need. Read
              Google&apos;s official PDF once before the exam: the exam shows it in a side panel,
              and you save time when you know it already.
            </p>
          </div>
          <p className="flex shrink-0 flex-col items-start md:items-end">
            <span className="font-display text-key font-semibold">
              {total.done}/{total.total}
            </span>
            <span className="text-small text-on-night-soft">drills passed</span>
          </p>
        </section>

        <ul className="grid gap-4 md:grid-cols-2">
          {CASE_STUDIES.map((study, index) => {
            const hue = hueStyle(study.hue);
            const done = progress.done[caseId(study.slug)] !== undefined;
            return (
              <li key={study.slug}>
                <Link
                  href={caseStudyHref(study.slug)}
                  className={cn(
                    'bg-surface border-line rounded-card shadow-card hover:border-line-strong flex h-full flex-col gap-3 border border-t-4 p-5 transition-colors',
                    hue.edge,
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'rounded-pill text-micro text-ink px-2.5 py-0.5 font-mono font-semibold',
                        hue.fill,
                      )}
                    >
                      Case {index + 1}
                    </span>
                    <span
                      className={cn(
                        'text-small inline-flex items-center gap-1 font-semibold',
                        done ? 'text-easy' : 'text-brand-deep',
                      )}
                    >
                      {done ? (
                        <>
                          <Icon name="check" className="size-3.5" />
                          Passed
                        </>
                      ) : (
                        `+${CASE_XP} XP`
                      )}
                    </span>
                  </span>
                  <span className="text-title">{study.company}</span>
                  <span className="text-body text-ink-soft">{study.tagline}</span>
                  <span className="text-small text-ink-faint mt-auto">
                    {study.business.length + study.technical.length} needs ·{' '}
                    {study.solutions.length} answers · {CASE_QUESTIONS}-question drill
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </AppShell>
  );
}
