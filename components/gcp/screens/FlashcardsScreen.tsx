import { Flashcards } from '@/components/gcp/Flashcards';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeading } from '@/components/layout/PageHeading';
import { CARD_XP, type MetroCourse } from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';

import type { ScreenShell } from './types';

export interface FlashcardsScreenProps {
  course: MetroCourse;
  shell: ScreenShell;
  progress: ProgressRecord;
}

/** Every flashcard of a metro course, grouped by line. */
export function FlashcardsScreen({ course, shell, progress }: FlashcardsScreenProps) {
  const cards = course.cardsFor();
  return (
    <AppShell {...shell}>
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <PageHeading eyebrow="Drills" title="Flashcards">
            Read the front, say the answer in your head, then flip. Cards you know leave the pile.
          </PageHeading>
          <Flashcards
            course={course.slug}
            cards={cards}
            lines={course.lines.map((line) => ({
              slug: line.slug,
              short: line.short,
              hue: line.hue,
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
