import type { Metadata } from 'next';

import { QuizRun } from '@/components/gcp/QuizRun';
import { AppShell } from '@/components/layout/AppShell';
import {
  ACTS,
  EXAM_PASS_ID,
  EXAM_PASS_RATIO,
  EXAM_QUESTIONS,
  EXAM_XP,
  examQuestionsFor,
} from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Final show',
  description:
    'The Spotlight final show: 20 questions from every act, lesson checks, predictions and stage moments, with a review of every miss.',
};

export const dynamic = 'force-dynamic';

export default async function SpotlightExamPage() {
  const { progress, shell } = await requireSpotlightLearner('/spotlight/studio/exam');
  // An act's share of the exam follows the size of its question bank.
  const groups = ACTS.map((act) => {
    const questions = examQuestionsFor(act.slug);
    return {
      line: { slug: act.slug, short: act.title, weight: questions.length },
      questions,
    };
  }).filter((group) => group.questions.length > 0);

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'Spotlight', href: '/spotlight' },
        { label: 'Studio', href: '/spotlight/studio' },
        { label: 'Final show' },
      ]}
      back={{ fallbackHref: '/spotlight/studio', label: 'Back to the studio' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <QuizRun
            course="spotlight"
            mode="mock"
            words={{
              kind: 'Final show',
              start: 'Start the final show',
              passed: 'Final show passed',
              breakdown: 'Score by act',
              code: 'What happened',
            }}
            title="Final show"
            story="Twenty questions from every act: the checks of the lessons, the predictions of the practice and the moments of the stage drills. Read what the speaker said before you read the options."
            groups={groups}
            count={EXAM_QUESTIONS}
            passRatio={EXAM_PASS_RATIO}
            itemId={EXAM_PASS_ID}
            xp={EXAM_XP}
            done={progress.done[EXAM_PASS_ID] !== undefined}
            backHref="/spotlight"
            backLabel="Back to the course"
          />
        </div>
      </main>
    </AppShell>
  );
}
