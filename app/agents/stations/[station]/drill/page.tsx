import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { QuizRun } from '@/components/gcp/QuizRun';
import { AppShell } from '@/components/layout/AppShell';
import { buttonStyles } from '@/components/ui/Button';
import {
  DRILL_PASS_RATIO,
  DRILL_XP,
  drillId,
  getStation,
  incidentQuestion,
  incidentsFor,
  stationCode,
  stationProgress,
} from '@/lib/course/agents/catalog';
import { requireAgentsLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ station: string }>;
}

const STORY =
  'It is 8 pm on a full house and a ticket lands on the rail. Each incident shows what the logs printed. Read them the way you would during service, then pick the answer.';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const station = getStation((await params).station);
  return station === undefined || incidentsFor(station.slug).length === 0
    ? { title: 'Drill not found', description: 'This incident drill does not exist.' }
    : { title: `Incident drill: ${station.title}`, description: STORY };
}

export const dynamic = 'force-dynamic';

/** The incident drill at the end of a station. Locked until every lesson at the station is done. */
export default async function AgentsDrillPage({ params }: Props) {
  const { station: slug } = await params;
  const station = getStation(slug);
  const incidents = incidentsFor(slug);
  if (station === undefined || incidents.length === 0) notFound();

  const { progress, shell } = await requireAgentsLearner(`/agents/stations/${slug}/drill`);
  const stats = stationProgress(station, progress.done);
  const done = stats.drillPassed;

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'ADK course', href: '/agents' },
        { label: stationCode(station), href: `/agents/stations/${slug}` },
        { label: 'Incident drill' },
      ]}
      back={{ fallbackHref: `/agents/stations/${slug}`, label: `Back to ${station.title}` }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          {stats.drillOpen || done ? (
            <QuizRun
              course="agents"
              mode="boss"
              words={{
                kind: 'Incident drill',
                start: 'Take the ticket',
                passed: 'Incidents resolved',
                meter: 'Open incidents',
                meterEmpty: 'All resolved',
                meterUnit: 'open',
                right: 'Resolved. Correct.',
                code: 'Logs',
              }}
              title={`${station.title}: a ticket on the rail`}
              story={STORY}
              groups={[
                {
                  line: { slug: station.slug, short: station.title, weight: 1 },
                  questions: incidents.map(incidentQuestion),
                },
              ]}
              count={incidents.length}
              passRatio={DRILL_PASS_RATIO}
              itemId={drillId(slug)}
              xp={DRILL_XP}
              done={done}
              backHref={`/agents/stations/${slug}`}
              backLabel={`Back to ${station.title}`}
            />
          ) : (
            <section className="bg-surface border-line rounded-sheet shadow-card flex flex-col items-start gap-4 border p-6 md:p-8">
              <p className="eyebrow text-ink-faint">Incident drill · locked</p>
              <h1 className="text-display">{station.title}: a ticket on the rail</h1>
              <p className="text-body text-ink-soft">{STORY}</p>
              <p className="text-body">
                Finish every lesson at this station to unlock it:{' '}
                <strong>
                  {stats.lessonsDone} of {stats.lessonsTotal}
                </strong>{' '}
                done.
              </p>
              <Link href={`/agents/stations/${slug}`} className={buttonStyles({ size: 'lg' })}>
                Back to the lessons
              </Link>
            </section>
          )}
        </div>
      </main>
    </AppShell>
  );
}
