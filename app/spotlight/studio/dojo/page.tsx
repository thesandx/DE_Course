import type { Metadata } from 'next';

import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { RewriteDojo } from '@/components/spotlight/RewriteDojo';
import { DOJO, DOJO_XP, dojoId } from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Rewrite dojo',
  description: 'Rewrite foggy and India-only sentences in plain, global English.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightDojoPage() {
  const { progress, shell } = await requireSpotlightLearner('/spotlight/studio/dojo');
  const ids = DOJO.map((_, index) => dojoId(index));

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'Spotlight', href: '/spotlight' },
        { label: 'Studio', href: '/spotlight/studio' },
        { label: 'Rewrite dojo' },
      ]}
      back={{ fallbackHref: '/spotlight/studio', label: 'Back to the studio' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <PageHeading eyebrow="Studio" title="Rewrite dojo">
            Read the sentence, then write it the way a global speaker would say it. Any wording
            works if it keeps the meaning and drops the habit.
          </PageHeading>
          <RewriteDojo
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
