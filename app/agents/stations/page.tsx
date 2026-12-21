import type { Metadata } from 'next';

import { StationCard } from '@/components/agents/StationCard';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { stationProgress, STATIONS } from '@/lib/course/agents/catalog';
import { LAB_ROOT } from '@/lib/course/agents/lab';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Stations',
  description:
    'The kitchen of the ADK course: 13 stations from a first agent to a team of agents on Cloud Run.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsPortsPage() {
  const { progress, shell } = await requireAgentsLearner('/agents/stations');
  const nextStation = STATIONS.find((station) => !stationProgress(station, progress.done).cleared);

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow="ADK course" title="Stations">
          You build Basil, the host agent of a small restaurant called Larder &amp; Line. Each
          station is one day at work: something goes wrong, an ADK idea fixes it, and you build it
          yourself. Work through them in order. Your lab files live in{' '}
          <code className="font-mono">{LAB_ROOT}</code>.
        </PageHeading>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STATIONS.map((station) => (
            <li key={station.slug}>
              <StationCard
                station={station}
                done={progress.done}
                next={station.slug === nextStation?.slug}
              />
            </li>
          ))}
        </ul>
      </main>
    </AppShell>
  );
}
