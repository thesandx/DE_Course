import type { Metadata } from 'next';

import { Flashcards } from '@/components/gcp/Flashcards';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { CARD_XP, cardsFor, STATIONS } from '@/lib/course/agents/catalog';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Flashcards',
  description: 'Flashcards on AI agents and ADK, grouped by station.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsFlashcardsPage() {
  const { progress, shell } = await requireAgentsLearner('/agents/practice/flashcards');
  const cards = cardsFor().map((card) => ({
    id: card.id,
    line: card.station,
    front: card.front,
    back: card.back,
  }));

  return (
    <AppShell {...shell}>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <PageHeading eyebrow="Drills" title="Flashcards">
            Read the front, say the answer in your head, then flip. Cards you know leave the pile.
          </PageHeading>
          <Flashcards
            course="agents"
            groupWord="station"
            cards={cards}
            lines={STATIONS.map((station) => ({
              slug: station.slug,
              short: station.title,
              hue: station.hue,
            }))}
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
