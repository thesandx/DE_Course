import type { Metadata } from 'next';

import { CourseJoin } from '@/components/course/CourseJoin';
import { GcpDashboard } from '@/components/gcp/GcpDashboard';
import { AppShell } from '@/components/layout/AppShell';
import { getCourse } from '@/lib/course/courses';
import { CASE_QUESTIONS, CASE_XP, caseProgress, PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

/**
 * The Cloud Architect course home. A learner in the course sees their
 * dashboard: rank, today's XP goal, readiness, the network of lines and the
 * case studies. A learner not in it yet sees the six lines and the button to join.
 */

export const metadata: Metadata = {
  title: 'GCP Professional Cloud Architect',
  description:
    'Prepare for the Google Cloud Professional Cloud Architect exam: six exam sections as metro lines, the four case studies, labs, flashcards and a mock exam.',
};

export const dynamic = 'force-dynamic';

export default async function GcpArchitectCoursePage() {
  const { name, joined, progress, summary, today, shell } = await requirePcaLearner(
    '/gcp-architect',
    { allowUnenrolled: true },
  );
  const cases = caseProgress(progress.done);

  return (
    <AppShell {...shell}>
      {joined ? (
        <GcpDashboard
          course={PCA}
          questionCount={PCA.questions.length + cases.total * CASE_QUESTIONS}
          name={name}
          progress={progress}
          summary={summary}
          today={today}
          extraDrills={[
            {
              href: '/gcp-architect/case-studies',
              title: 'Case studies',
              detail: `${cases.done} of ${cases.total} passed · +${CASE_XP} XP each`,
            },
          ]}
        />
      ) : (
        <CourseJoin
          course={getCourse('gcp-architect')}
          previewTitle="The six lines"
          preview={PCA.lines.map((line) => ({
            title: line.title,
            detail: `${line.stations.length} stations · ${line.weight}% of the exam · boss: ${line.boss.title}`,
            hue: line.hue,
          }))}
        />
      )}
    </AppShell>
  );
}
