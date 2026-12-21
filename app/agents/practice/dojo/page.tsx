import type { Metadata } from 'next';

import { CommandDojo } from '@/components/k8s/CommandDojo';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { DOJO, DOJO_ALIASES, DOJO_XP, dojoId } from '@/lib/course/agents/catalog';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'CLI dojo',
  description: 'Type real adk, gcloud and curl commands from memory, one task at a time.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsDojoPage() {
  const { progress, shell } = await requireAgentsLearner('/agents/practice/dojo');
  const ids = DOJO.map((_, index) => dojoId(index));

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'ADK course', href: '/agents' },
        { label: 'Drills', href: '/agents/practice' },
        { label: 'CLI dojo' },
      ]}
      back={{ fallbackHref: '/agents/practice', label: 'Back to drills' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <PageHeading eyebrow="Drills" title="CLI dojo">
            Read the task, then type the command you would run. The alias{' '}
            <code className="font-mono">g</code> works for gcloud.
          </PageHeading>
          <CommandDojo
            course="agents"
            shell="WSL · brigade"
            aliases={DOJO_ALIASES}
            nudge="Check the command, the names and the flags."
            tasks={DOJO}
            ids={ids}
            solved={ids.filter((id) => progress.done[id] !== undefined)}
            xpPerTask={DOJO_XP}
          />
        </div>
      </main>
    </AppShell>
  );
}
