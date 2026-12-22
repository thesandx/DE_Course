import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StationRail } from '@/components/agents/StationRail';
import { CourseVideo } from '@/components/course/CourseVideo';
import { InlineText } from '@/components/course/InlineText';
import { ProgressRing } from '@/components/course/ProgressRing';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { buttonStyles } from '@/components/ui/Button';
import {
  DRILL_PASS_RATIO,
  getStation,
  hasDrill,
  incidentsFor,
  lessonHref,
  lessonId,
  stationCode,
  stationProgress,
  STATIONS,
} from '@/lib/course/agents/catalog';
import { LAB_ROOT } from '@/lib/course/agents/lab';
import { hueStyle } from '@/lib/course/hue';
import { stripInline } from '@/lib/course/markdown';
import { courseVideo, videoCaptionsHref, videoPosterHref } from '@/lib/course/videos';
import { cn } from '@/lib/utils';
import { getCourseVideoUrl } from '@/services/course-video.service';
import { requireAgentsLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ station: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const station = getStation((await params).station);
  return station === undefined
    ? { title: 'Station not found', description: 'This station does not exist.' }
    : {
        title: `${stationCode(station)}: ${station.title}`,
        description: stripInline(station.story),
      };
}

export const dynamic = 'force-dynamic';

/** One station: the day at work that frames it, then its lessons, mission and incident drill. */
export default async function AgentsStationPage({ params }: Props) {
  const { station: slug } = await params;
  const station = getStation(slug);
  if (station === undefined) notFound();

  const { progress, shell } = await requireAgentsLearner(`/agents/stations/${slug}`);
  // The video is optional: with no file in the bucket the URL is null, and the
  // page shows the station without a player.
  const video = courseVideo('agents', slug);
  const videoUrl = video === undefined ? null : await getCourseVideoUrl('agents', slug);
  const stats = stationProgress(station, progress.done);
  const next = station.lessons.find(
    (lesson) => progress.done[lessonId(station.slug, lesson.slug)] === undefined,
  );
  const drill = hasDrill(station.slug);
  const incidents = incidentsFor(station.slug).length;
  const after = STATIONS[STATIONS.indexOf(station) + 1];
  const action =
    next !== undefined
      ? {
          href: lessonHref(station.slug, next.slug),
          label: `${stats.lessonsDone === 0 ? 'Start with' : 'Carry on with'} ${next.title}`,
        }
      : !stats.missionDone
        ? { href: `/agents/stations/${slug}/mission`, label: 'Take the mission' }
        : drill && !stats.drillPassed
          ? { href: `/agents/stations/${slug}/drill`, label: 'Take the ticket' }
          : after !== undefined
            ? { href: `/agents/stations/${after.slug}`, label: `Next station: ${after.title}` }
            : { href: '/agents/practice/exam', label: 'Sit the final exam' };

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-5 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-col gap-3">
            <p className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn('size-2.5 rounded-full', hueStyle(station.hue).fill)}
              />
              <span className="eyebrow text-on-night-soft">
                {stationCode(station)} · {station.tag}
              </span>
            </p>
            <h1 className="text-display">{station.title}</h1>
            <p className="text-body text-on-night-soft max-w-2xl">
              <InlineText text={station.story} />
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href={action.href} className={buttonStyles({ className: 'max-w-full' })}>
                <span className="min-w-0 truncate">{action.label}</span>
                <Icon name="arrow-right" className="size-4 shrink-0" />
              </Link>
            </div>
          </div>
          <ProgressRing
            ratio={stats.ratio}
            label={`${station.title} progress`}
            size={112}
            thickness={10}
            tone="gold"
            surface="night"
            className="shrink-0"
          >
            <span className="flex flex-col items-center gap-0.5">
              <span className="text-title">
                {stats.lessonsDone}/{stats.lessonsTotal}
              </span>
              <span className="text-micro text-on-night-soft">lessons</span>
            </span>
          </ProgressRing>
        </header>

        {video !== undefined && videoUrl !== null && (
          <CourseVideo
            video={video}
            title="The station in one video"
            src={videoUrl}
            poster={videoPosterHref('agents', slug)}
            captionsSrc={videoCaptionsHref('agents', slug)}
          />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <section aria-labelledby="route-heading" className="flex flex-col gap-3 lg:col-span-8">
            <h2 id="route-heading" className="text-title">
              The line
            </h2>
            <StationRail station={station} done={progress.done} nextSlug={next?.slug} />
          </section>
          <aside className="flex flex-col gap-4 lg:col-span-4">
            <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
              <p className="eyebrow text-ink-faint">Your project</p>
              <h2 className="text-heading font-mono break-words">{LAB_ROOT}</h2>
              <p className="text-small text-ink-soft">
                Every station adds to this one project folder, so Basil grows from lesson to lesson.
                Create each file in VS Code, or paste the command that writes it.
              </p>
            </section>
            <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
              <p className="eyebrow text-ink-faint">Mission</p>
              <h2 className="text-heading">{station.mission.title}</h2>
              <p className="text-small text-ink-soft">
                <InlineText text={station.mission.brief} />
              </p>
            </section>
            {drill && (
              <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
                <p className="eyebrow text-ink-faint">Incident drill</p>
                <h2 className="text-heading">A ticket on the rail</h2>
                <p className="text-small text-ink-soft">
                  {`${incidents} real failures from this station. Read the logs and pick the cause. Get ${Math.ceil(incidents * DRILL_PASS_RATIO)} right to pass. It opens when every lesson is done.`}
                </p>
              </section>
            )}
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
