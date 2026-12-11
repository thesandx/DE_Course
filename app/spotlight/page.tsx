import type { Metadata } from 'next';

import { CourseJoin } from '@/components/course/CourseJoin';
import { AppShell } from '@/components/layout/AppShell';
import { SpotlightDashboard } from '@/components/spotlight/SpotlightDashboard';
import { getCourse } from '@/lib/course/courses';
import { actCode, ACTS, incidentsFor } from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

/**
 * The Spotlight course home. A learner in the course sees their dashboard:
 * rank, today's XP goal, the next lesson, the acts and the studio. A learner
 * not in it yet sees the acts and the button to join.
 */

export const metadata: Metadata = {
  title: 'Spotlight: speak on global tech stages',
  description:
    'Speak simple, clear English on global tech stages: 8 acts from your first recorded take to a keynote, with a studio of speaking rooms, drills and a final show.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightCoursePage() {
  const { name, joined, progress, summary, today, shell } = await requireSpotlightLearner(
    '/spotlight',
    { allowUnenrolled: true },
  );

  return (
    <AppShell {...shell}>
      {joined ? (
        <SpotlightDashboard name={name} progress={progress} summary={summary} today={today} />
      ) : (
        <CourseJoin
          course={getCourse('spotlight')}
          previewTitle="The 8 acts"
          preview={ACTS.map((act) => {
            const incidents = incidentsFor(act.slug).length;
            return {
              title: `${actCode(act)} · ${act.title}`,
              detail: `${act.lessons.length} lessons · 1 mission${incidents > 0 ? ` · ${incidents} stage moments` : ''}`,
              hue: act.hue,
            };
          })}
        />
      )}
    </AppShell>
  );
}
