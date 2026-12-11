import type { Metadata } from 'next';

import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { PhraseBank } from '@/components/spotlight/PhraseBank';
import { PHRASE_GROUPS, PHRASE_SWAPS } from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Phrase bank',
  description:
    'Ready phrases for every moment on stage, and the India-only habits to swap for global English, with search.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightPhrasesPage() {
  const { shell } = await requireSpotlightLearner('/spotlight/studio/phrases');

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow="Studio" title="Phrase bank">
          Phrases you can say without building them. Learn five a week, and use one in a real
          meeting the same day. Keep your accent: swap only the shortcuts.
        </PageHeading>
        <PhraseBank groups={PHRASE_GROUPS} swaps={PHRASE_SWAPS} />
      </main>
    </AppShell>
  );
}
