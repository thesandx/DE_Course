import type { Metadata } from 'next';

import { FlashcardsScreen } from '@/components/gcp/screens/FlashcardsScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Flashcards',
  description: 'GCP Professional Data Engineer flashcards, grouped by exam domain.',
};

export const dynamic = 'force-dynamic';

export default async function GcpFlashcardsPage() {
  const { progress, shell } = await requireGcpLearner('/gcp/practice/flashcards');
  return <FlashcardsScreen course={GCP} shell={shell} progress={progress} />;
}
