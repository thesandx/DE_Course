import type { Metadata } from 'next';

import { Cheatsheet } from '@/components/k8s/Cheatsheet';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { COMMANDS, ROSETTA } from '@/lib/course/agents/cheatsheet';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Cheatsheet',
  description: 'Web app ideas beside their ADK match, and the commands of the labs, with search.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsCheatsheetPage() {
  const { shell } = await requireAgentsLearner('/agents/practice/cheatsheet');

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow="Drills" title="Cheatsheet">
          What you know from web apps, and its name in ADK. Keep this page open beside your
          terminal.
        </PageHeading>
        <Cheatsheet
          title="Web app to ADK"
          from="Web app"
          to="ADK"
          placeholder="Search: session, eval, deploy, chaos"
          rosetta={ROSETTA.map((row) => ({ from: row.webApp, to: row.adk, note: row.note }))}
          groups={COMMANDS}
        />
      </main>
    </AppShell>
  );
}
