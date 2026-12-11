import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { QuizRun } from '@/components/gcp/QuizRun';
import { AppShell } from '@/components/layout/AppShell';
import { buttonStyles } from '@/components/ui/Button';
import {
  actCode,
  actHref,
  actProgress,
  DRILL_PASS_RATIO,
  DRILL_XP,
  drillId,
  getAct,
  incidentQuestion,
  incidentsFor,
} from '@/lib/course/spotlight/catalog';
import { requireSpotlightLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ act: string }>;
}

const STORY =
  'Each moment below went wrong on a real stage. Read what the speaker said, the way a coach would, then pick what went wrong.';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const act = getAct((await params).act);
  return act === undefined || incidentsFor(act.slug).length === 0
    ? { title: 'Drill not found', description: 'This stage drill does not exist.' }
    : { title: `Stage drill: ${act.title}`, description: STORY };
}

export const dynamic = 'force-dynamic';

/** The stage drill at the end of an act. Locked until every lesson of the act is done. */
export default async function SpotlightDrillPage({ params }: Props) {
  const { act: slug } = await params;
  const act = getAct(slug);
  const incidents = incidentsFor(slug);
  if (act === undefined || incidents.length === 0) notFound();

  const { progress, shell } = await requireSpotlightLearner(`${actHref(slug)}/drill`);
  const stats = actProgress(act, progress.done);
  const done = stats.drillPassed;

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'Spotlight', href: '/spotlight' },
        { label: actCode(act), href: actHref(slug) },
        { label: 'Stage drill' },
      ]}
      back={{ fallbackHref: actHref(slug), label: `Back to ${act.title}` }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          {stats.drillOpen || done ? (
            <QuizRun
              course="spotlight"
              mode="boss"
              words={{
                kind: 'Stage drill',
                start: 'Start the drill',
                passed: 'Drill passed',
                meter: 'Moments left',
                meterEmpty: 'All fixed',
                meterUnit: 'left',
                right: 'Right. That is what went wrong.',
                code: 'What happened',
              }}
              title={`${act.title}: what went wrong?`}
              story={STORY}
              groups={[
                {
                  line: { slug: act.slug, short: act.title, weight: 1 },
                  questions: incidents.map(incidentQuestion),
                },
              ]}
              count={incidents.length}
              passRatio={DRILL_PASS_RATIO}
              itemId={drillId(slug)}
              xp={DRILL_XP}
              done={done}
              backHref={actHref(slug)}
              backLabel={`Back to ${act.title}`}
            />
          ) : (
            <section className="bg-surface border-line rounded-sheet shadow-card flex flex-col items-start gap-4 border p-6 md:p-8">
              <p className="eyebrow text-ink-faint">Stage drill · locked</p>
              <h1 className="text-display">{act.title}: what went wrong?</h1>
              <p className="text-body text-ink-soft">{STORY}</p>
              <p className="text-body">
                Finish every lesson of this act to unlock it:{' '}
                <strong>
                  {stats.lessonsDone} of {stats.lessonsTotal}
                </strong>{' '}
                done.
              </p>
              <Link href={actHref(slug)} className={buttonStyles({ size: 'lg' })}>
                Back to the lessons
              </Link>
            </section>
          )}
        </div>
      </main>
    </AppShell>
  );
}
