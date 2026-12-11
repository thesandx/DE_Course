import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CourseVideo } from '@/components/course/CourseVideo';
import { InlineText } from '@/components/course/InlineText';
import { ProgressRing } from '@/components/course/ProgressRing';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { ActRoute } from '@/components/spotlight/ActRoute';
import { buttonStyles } from '@/components/ui/Button';
import { hueStyle } from '@/lib/course/hue';
import { stripInline } from '@/lib/course/markdown';
import {
  actCode,
  actHref,
  actProgress,
  ACTS,
  DRILL_PASS_RATIO,
  getAct,
  hasDrill,
  incidentsFor,
  lessonHref,
  lessonId,
  ROOMS,
} from '@/lib/course/spotlight/catalog';
import { roomHref, studioWinId } from '@/lib/course/spotlight/rooms';
import { courseVideo, videoCaptionsHref, videoPosterHref } from '@/lib/course/videos';
import { cn } from '@/lib/utils';
import { getCourseVideoUrl } from '@/services/course-video.service';
import { requireSpotlightLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ act: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const act = getAct((await params).act);
  return act === undefined
    ? { title: 'Act not found', description: 'This act does not exist.' }
    : { title: `${actCode(act)}: ${act.title}`, description: stripInline(act.story) };
}

export const dynamic = 'force-dynamic';

/** One act: the scene that frames it, then its lessons, studio rooms, mission and stage drill. */
export default async function SpotlightActPage({ params }: Props) {
  const { act: slug } = await params;
  const act = getAct(slug);
  if (act === undefined) notFound();

  const { progress, shell } = await requireSpotlightLearner(actHref(slug));
  // The film is optional: with no file in the bucket the URL is null, and the
  // page shows the act without a player.
  const video = courseVideo('spotlight', slug);
  const videoUrl = video === undefined ? null : await getCourseVideoUrl('spotlight', slug);
  const stats = actProgress(act, progress.done);
  const next = act.lessons.find(
    (lesson) => progress.done[lessonId(act.slug, lesson.slug)] === undefined,
  );
  const drill = hasDrill(act.slug);
  const incidents = incidentsFor(act.slug).length;
  const rooms = ROOMS.filter((room) => room.act === act.slug);
  const after = ACTS[ACTS.indexOf(act) + 1];
  const action =
    next !== undefined
      ? {
          href: lessonHref(act.slug, next.slug),
          label: `${stats.lessonsDone === 0 ? 'Start with' : 'Go on to'} ${next.title}`,
        }
      : !stats.missionDone
        ? { href: `${actHref(slug)}/mission`, label: 'Take the mission' }
        : drill && !stats.drillPassed
          ? { href: `${actHref(slug)}/drill`, label: 'Start the stage drill' }
          : after !== undefined
            ? { href: actHref(after.slug), label: `Next act: ${after.title}` }
            : { href: '/spotlight/studio/exam', label: 'Take the final show' };

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-5 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 flex-col gap-3">
            <p className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn('size-2.5 rounded-full', hueStyle(act.hue).fill)}
              />
              <span className="eyebrow text-on-night-soft">
                {actCode(act)} · {act.tag}
              </span>
            </p>
            <h1 className="text-display">{act.title}</h1>
            <p className="text-body text-on-night-soft max-w-2xl">
              <InlineText text={act.story} />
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
            label={`${act.title} progress`}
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
            title="The act in one video"
            src={videoUrl}
            poster={videoPosterHref('spotlight', slug)}
            captionsSrc={videoCaptionsHref('spotlight', slug)}
          />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <section aria-labelledby="route-heading" className="flex flex-col gap-3 lg:col-span-8">
            <h2 id="route-heading" className="text-title">
              The running order
            </h2>
            <ActRoute act={act} done={progress.done} nextSlug={next?.slug} />
          </section>
          <aside className="flex flex-col gap-4 lg:col-span-4">
            {rooms.length > 0 && (
              <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
                <p className="eyebrow text-ink-faint">Studio rooms</p>
                <ul className="flex flex-col gap-2">
                  {rooms.map((room) => {
                    const won = progress.done[studioWinId(room.win.id)] !== undefined;
                    return (
                      <li key={room.id}>
                        <Link
                          href={roomHref(room.id)}
                          className="hover:bg-sunken rounded-input flex min-h-11 items-start gap-3 p-2"
                        >
                          <Icon
                            name={won ? 'trophy' : 'mic'}
                            filled={won}
                            className={cn(
                              'mt-0.5 size-4 shrink-0',
                              won ? 'text-gold-deep' : 'text-brand-deep',
                            )}
                          />
                          <span className="flex min-w-0 flex-col">
                            <span className="text-body font-semibold">{room.title}</span>
                            <span className="text-small text-ink-soft line-clamp-2">
                              {room.blurb}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
              <p className="eyebrow text-ink-faint">Mission</p>
              <h2 className="text-heading">{act.mission.title}</h2>
              <p className="text-small text-ink-soft">
                <InlineText text={act.mission.brief} />
              </p>
            </section>
            {drill && (
              <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
                <p className="eyebrow text-ink-faint">Stage drill</p>
                <h2 className="text-heading">Spot what went wrong on stage</h2>
                <p className="text-small text-ink-soft">
                  {`${incidents} real moments from this act. Read what the speaker said and pick what went wrong. Get ${Math.ceil(incidents * DRILL_PASS_RATIO)} right to pass. It opens when every lesson is done.`}
                </p>
              </section>
            )}
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
