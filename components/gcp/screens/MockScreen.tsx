import { type QuizGroup, QuizRun } from '@/components/gcp/QuizRun';
import { AppShell } from '@/components/layout/AppShell';
import {
  type MetroCourse,
  MOCK_PASS_ID,
  MOCK_QUESTIONS,
  MOCK_XP,
  PASS_RATIO,
} from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';

import type { ScreenShell } from './types';

export interface MockScreenProps {
  course: MetroCourse;
  shell: ScreenShell;
  progress: ProgressRecord;
  /** The story above the start button. */
  story: string;
  /** Question groups beyond the lines, such as two case studies. */
  extraGroups?: readonly QuizGroup[];
  /**
   * The share of the exam that the lines carry, from 0 to 1. The extra groups
   * carry the rest. Default 1: the lines only.
   */
  lineShare?: number;
}

/**
 * The mock exam of a metro course: 50 questions drawn from each line in
 * proportion to its share of the real exam, plus any extra groups.
 */
export function MockScreen({
  course,
  shell,
  progress,
  story,
  extraGroups = [],
  lineShare = 1,
}: MockScreenProps) {
  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: course.words.label, href: course.base },
        { label: 'Drills', href: `${course.base}/practice` },
        { label: 'Mock exam' },
      ]}
      back={{ fallbackHref: `${course.base}/practice`, label: 'Back to drills' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <QuizRun
            course={course.slug}
            mode="mock"
            title="Mock exam"
            story={story}
            groups={[
              ...course.lines.map((line) => ({
                line: { slug: line.slug, short: line.short, weight: line.weight * lineShare },
                questions: course.questionsForLine(line.slug),
              })),
              ...extraGroups,
            ]}
            count={MOCK_QUESTIONS}
            passRatio={PASS_RATIO}
            itemId={MOCK_PASS_ID}
            xp={MOCK_XP}
            done={progress.done[MOCK_PASS_ID] !== undefined}
            backHref={course.base}
            backLabel="Back to the course"
          />
        </div>
      </main>
    </AppShell>
  );
}
