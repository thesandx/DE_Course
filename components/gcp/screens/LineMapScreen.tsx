import { LineCard } from '@/components/gcp/LineCard';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import type { MetroCourse } from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';

import type { ScreenShell } from './types';

export interface LineMapScreenProps {
  course: MetroCourse;
  shell: ScreenShell;
  progress: ProgressRecord;
}

/** Every line of a metro course as a tile. */
export function LineMapScreen({ course, shell, progress }: LineMapScreenProps) {
  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow={course.words.label} title="Line map">
          Each exam section is a line and each part of it is a station. Ride a line end to end, then
          beat its boss. Start with the line you feel weakest on, or ride them in order.
        </PageHeading>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {course.lines.map((line) => (
            <li key={line.slug}>
              <LineCard course={course} line={line} done={progress.done} />
            </li>
          ))}
        </ul>
      </main>
    </AppShell>
  );
}
