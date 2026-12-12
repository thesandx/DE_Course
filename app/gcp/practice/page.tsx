import type { Metadata } from 'next';

import { PracticeScreen } from '@/components/gcp/screens/PracticeScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Drills',
  description: 'Flashcards, Service Sprint, boss rounds and the mock exam for the GCP course.',
};

export const dynamic = 'force-dynamic';

export default async function GcpPracticePage() {
  const { progress, summary, shell } = await requireGcpLearner('/gcp/practice');
  return (
    <PracticeScreen
      course={GCP}
      shell={shell}
      progress={progress}
      summary={summary}
      questionCount={GCP.questions.length}
    />
  );
}
