import type { Metadata } from 'next';

import { ServiceSprint } from '@/components/gcp/ServiceSprint';
import { AppShell } from '@/components/layout/AppShell';
import {
  SPRINT,
  SPRINT_SECONDS,
  SPRINT_TARGETS,
  SPRINT_XP,
  sprintId,
} from '@/lib/course/agents/catalog';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Pick the tool',
  description: 'A 60-second drill: match each situation to the ADK piece that fits.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsSprintPage() {
  const { progress, shell } = await requireAgentsLearner('/agents/practice/sprint');

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'ADK course', href: '/agents' },
        { label: 'Drills', href: '/agents/practice' },
        { label: 'Pick the tool' },
      ]}
      back={{ fallbackHref: '/agents/practice', label: 'Back to drills' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <ServiceSprint
            course="agents"
            title="Pick the tool"
            intro="A situation appears; tap the ADK feature, callback or command that fits it. Naming the right piece fast is most of agent design."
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
