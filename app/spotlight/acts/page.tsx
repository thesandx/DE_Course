import type { Metadata } from 'next';

import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { ActCard } from '@/components/spotlight/ActCard';
import { actProgress, ACTS } from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Acts',
  description:
    'The season of the Spotlight course: 8 acts from the green room to the keynote stage.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightActsPage() {
  const { progress, shell } = await requireSpotlightLearner('/spotlight/acts');
  const nextAct = ACTS.find((act) => !actProgress(act, progress.done).cleared);

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow="Spotlight" title="Acts">
          Your season goes from the green room to the main stage. Each act starts with a moment that
          goes wrong on stage, gives you the one tool that fixes it, and makes you say it out loud.
          Play the acts in order.
        </PageHeading>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACTS.map((act) => (
            <li key={act.slug}>
              <ActCard act={act} done={progress.done} next={act.slug === nextAct?.slug} />
            </li>
          ))}
        </ul>
      </main>
    </AppShell>
  );
}
