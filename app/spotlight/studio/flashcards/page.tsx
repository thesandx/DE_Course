import type { Metadata } from 'next';

import { Flashcards } from '@/components/gcp/Flashcards';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { ACTS, CARD_XP, cardsFor } from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Flashcards',
  description: 'Spotlight flashcards: the rules and formulas of every act.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightFlashcardsPage() {
  const { progress, shell } = await requireSpotlightLearner('/spotlight/studio/flashcards');
  const cards = cardsFor().map((card) => ({
    id: card.id,
    line: card.act,
    front: card.front,
    back: card.back,
  }));

  return (
    <AppShell {...shell}>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <PageHeading eyebrow="Studio" title="Flashcards">
            Read the front, say the answer out loud, then flip. Cards you know leave the pile.
          </PageHeading>
          <Flashcards
            course="spotlight"
            groupWord="act"
            cards={cards}
            lines={ACTS.map((act) => ({ slug: act.slug, short: act.title, hue: act.hue }))}
            known={cards
              .filter((card) => progress.done[card.id] !== undefined)
              .map((card) => card.id)}
            xpPerCard={CARD_XP}
          />
        </div>
      </main>
    </AppShell>
  );
}
