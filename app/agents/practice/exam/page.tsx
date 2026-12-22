import type { Metadata } from 'next';

import { QuizRun } from '@/components/gcp/QuizRun';
import { AppShell } from '@/components/layout/AppShell';
import {
  EXAM_PASS_ID,
  EXAM_PASS_RATIO,
  EXAM_QUESTIONS,
  EXAM_XP,
  examQuestionsFor,
  STATIONS,
} from '@/lib/course/agents/catalog';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Final exam',
  description:
    'The final exam of the ADK course: 25 questions from every station, lesson checks and incidents, with a review of every miss.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsExamPage() {
  const { progress, shell } = await requireAgentsLearner('/agents/practice/exam');
  // A station's share of the exam follows the size of its question bank.
  const groups = STATIONS.map((station) => {
    const questions = examQuestionsFor(station.slug);
    return {
      line: { slug: station.slug, short: station.title, weight: questions.length },
      questions,
    };
  }).filter((group) => group.questions.length > 0);

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'ADK course', href: '/agents' },
        { label: 'Drills', href: '/agents/practice' },
        { label: 'Final exam' },
      ]}
      back={{ fallbackHref: '/agents/practice', label: 'Back to drills' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <QuizRun
            course="agents"
            mode="mock"
            words={{
              kind: 'Final exam',
              start: 'Start the final exam',
              passed: 'Final exam passed',
              breakdown: 'Score by station',
              code: 'Logs',
            }}
            title="Final exam"
            story="Twenty-five questions from every station: the checks of the lessons and the incidents of the drills. Read the logs before you read the options."
            groups={groups}
            count={EXAM_QUESTIONS}
            passRatio={EXAM_PASS_RATIO}
            itemId={EXAM_PASS_ID}
            xp={EXAM_XP}
            done={progress.done[EXAM_PASS_ID] !== undefined}
            backHref="/agents"
            backLabel="Back to the course"
          />
        </div>
      </main>
    </AppShell>
  );
}
