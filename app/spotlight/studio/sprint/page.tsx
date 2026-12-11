import type { Metadata } from 'next';

import { ServiceSprint } from '@/components/gcp/ServiceSprint';
import { AppShell } from '@/components/layout/AppShell';
import {
  SPRINT,
  SPRINT_SECONDS,
  SPRINT_TARGETS,
  SPRINT_XP,
  sprintId,
} from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Phrase sprint',
  description: 'A 60-second drill: pick the phrase or the tool that fits each moment on stage.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightSprintPage() {
  const { progress, shell } = await requireSpotlightLearner('/spotlight/studio/sprint');

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'Spotlight', href: '/spotlight' },
        { label: 'Studio', href: '/spotlight/studio' },
        { label: 'Phrase sprint' },
      ]}
      back={{ fallbackHref: '/spotlight/studio', label: 'Back to the studio' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <ServiceSprint
            course="spotlight"
            title="Phrase sprint"
            intro="A moment on stage appears; tap the phrase or the tool that fits it. On a real stage you have no time to think, so the right move must come fast."
            rounds={SPRINT}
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
