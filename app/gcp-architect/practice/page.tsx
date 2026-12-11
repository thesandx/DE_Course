import type { Metadata } from 'next';

import { PracticeScreen } from '@/components/gcp/screens/PracticeScreen';
import { CASE_QUESTIONS, CASE_XP, caseProgress, PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Drills',
  description:
    'Case studies, flashcards, Service Sprint, labs, boss rounds and the mock exam for the Cloud Architect course.',
};

export const dynamic = 'force-dynamic';

export default async function PcaPracticePage() {
  const { progress, summary, shell } = await requirePcaLearner('/gcp-architect/practice');
  const cases = caseProgress(progress.done);
  return (
    <PracticeScreen
      course={PCA}
      shell={shell}
      progress={progress}
      summary={summary}
      questionCount={PCA.questions.length + cases.total * CASE_QUESTIONS}
      extraDrills={[
        {
          href: '/gcp-architect/case-studies',
          icon: 'globe',
          title: 'Case studies',
          body: 'The four companies the exam is built on: what they need, the design that fits, and a drill of 10 questions each.',
          meta: `${cases.done} of ${cases.total} passed · +${CASE_XP} XP each`,
        },
      ]}
    />
  );
}
