import Link from 'next/link';

import { QuizRun } from '@/components/gcp/QuizRun';
import { AppShell } from '@/components/layout/AppShell';
import { buttonStyles } from '@/components/ui/Button';
import {
  BOSS_QUESTIONS,
  BOSS_XP,
  bossId,
  lineProgress,
  type MetroCourse,
  PASS_RATIO,
} from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';
import type { GcpLine } from '@/types/gcp';

import type { ScreenShell } from './types';

export interface BossScreenProps {
  course: MetroCourse;
  line: GcpLine;
  shell: ScreenShell;
  progress: ProgressRecord;
}

/** The boss round at the end of a line. Locked until every station on the line is done. */
export function BossScreen({ course, line, shell, progress }: BossScreenProps) {
  const stats = lineProgress(line, progress.done);
  const done = stats.bossBeaten;
  const lineHref = course.lineHref(line.slug);

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: course.words.label, href: course.base },
        { label: `Line ${line.number}`, href: lineHref },
        { label: 'Boss round' },
      ]}
      back={{ fallbackHref: lineHref, label: `Back to line ${line.number}` }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          {stats.bossOpen || done ? (
            <QuizRun
              course={course.slug}
              mode="boss"
              title={line.boss.title}
              story={line.boss.story}
              groups={[
                {
                  line: { slug: line.slug, short: line.short, weight: line.weight },
                  questions: course.questionsForLine(line.slug),
                },
              ]}
              count={BOSS_QUESTIONS}
              passRatio={PASS_RATIO}
              itemId={bossId(line.slug)}
              xp={BOSS_XP}
              done={done}
              backHref={lineHref}
              backLabel={`Back to line ${line.number}`}
            />
          ) : (
            <section className="bg-surface border-line rounded-sheet shadow-card flex flex-col items-start gap-4 border p-6 md:p-8">
              <p className="eyebrow text-ink-faint">Boss round · locked</p>
              <h1 className="text-display">{line.boss.title}</h1>
              <p className="text-body text-ink-soft">{line.boss.story}</p>
              <p className="text-body">
                Finish every station on this line to unlock it:{' '}
                <strong>
                  {stats.stationsDone} of {stats.stationsTotal}
                </strong>{' '}
                done.
              </p>
              <Link href={lineHref} className={buttonStyles({ size: 'lg' })}>
                Back to the stations
              </Link>
            </section>
          )}
        </div>
      </main>
    </AppShell>
  );
}
