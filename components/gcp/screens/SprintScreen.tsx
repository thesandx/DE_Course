import { ServiceSprint } from '@/components/gcp/ServiceSprint';
import { AppShell } from '@/components/layout/AppShell';
import {
  type MetroCourse,
  SPRINT_SECONDS,
  SPRINT_TARGETS,
  SPRINT_XP,
  sprintId,
} from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';

import type { ScreenShell } from './types';

export interface SprintScreenProps {
  course: MetroCourse;
  shell: ScreenShell;
  progress: ProgressRecord;
}

/** The 60-second service sprint of a metro course. */
export function SprintScreen({ course, shell, progress }: SprintScreenProps) {
  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: course.words.label, href: course.base },
        { label: 'Drills', href: `${course.base}/practice` },
        { label: 'Service Sprint' },
      ]}
      back={{ fallbackHref: `${course.base}/practice`, label: 'Back to drills' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <ServiceSprint
            course={course.slug}
            rounds={course.sprint}
            seconds={SPRINT_SECONDS}
            milestones={SPRINT_TARGETS.map((target) => ({
              target,
              itemId: sprintId(target),
              xp: SPRINT_XP[target] ?? 0,
              done: progress.done[sprintId(target)] !== undefined,
            }))}
          />
        </div>
      </main>
    </AppShell>
  );
}
