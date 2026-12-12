import type { Metadata } from 'next';

import { FlashcardsScreen } from '@/components/gcp/screens/FlashcardsScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Flashcards',
  description: 'GCP Professional Cloud Architect flashcards, grouped by exam section.',
};

export const dynamic = 'force-dynamic';

export default async function PcaFlashcardsPage() {
  const { progress, shell } = await requirePcaLearner('/gcp-architect/practice/flashcards');
  return <FlashcardsScreen course={PCA} shell={shell} progress={progress} />;
}
