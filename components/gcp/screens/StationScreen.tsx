import Link from 'next/link';

import { CourseVideo } from '@/components/course/CourseVideo';
import { InlineText } from '@/components/course/InlineText';
import { Prose } from '@/components/course/Prose';
import { ConceptDiagram } from '@/components/gcp/ConceptDiagram';
import { StationChecks } from '@/components/gcp/StationChecks';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { ChapterNotes } from '@/components/notes/ChapterNotes';
import { TextHighlighter } from '@/components/notes/TextHighlighter';
import { buttonStyles } from '@/components/ui/Button';
import type { ServerNote } from '@/hooks/useNoteSync';
import { hueStyle } from '@/lib/course/hue';
import {
  LAB_XP,
  labId,
  type MetroCourse,
  stationId,
  type StationRef,
  stationXp,
} from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';
import { courseVideo, videoCaptionsHref, videoPosterHref } from '@/lib/course/videos';
import { noteKeys } from '@/lib/notes/targets';
import { cn } from '@/lib/utils';

import type { ScreenShell } from './types';

export interface StationScreenProps {
  course: MetroCourse;
  found: StationRef;
  shell: ScreenShell;
  progress: ProgressRecord;
  /** The learner's note for the station, or null when they have none. */
  note: ServerNote | null;
  /** The signed URL of the station video, or null when the file is not in the bucket. */
  videoUrl: string | null;
  /** True when Pip can read and tidy notes. */
  pipEnabled: boolean;
}

/**
 * A station: the mission that frames it, the explainer video, the concepts to
 * read (each opens with a diagram), the key points to remember, then the
 * checkpoint. The station counts once every checkpoint is right.
 */
export function StationScreen({
  course,
  found,
  shell,
  progress,
  note,
  videoUrl,
  pipEnabled,
}: StationScreenProps) {
  const { line, station, index } = found;
  const noteKey = noteKeys.station(station.slug, course.slug);
  const video = courseVideo(course.slug, station.slug);
  const itemId = stationId(station.slug);
  const done = progress.done[itemId] !== undefined;
  const previous = line.stations[index - 1];
  const next = line.stations[index + 1];
  const hue = hueStyle(line.hue);
  const lab = course.getLab(station.slug);
  const labDone = progress.done[labId(station.slug)] !== undefined;
  const stationHref = (slug: string): string => course.stationHref(line.slug, slug);

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: course.words.label, href: course.base },
        { label: `Line ${line.number}`, href: course.lineHref(line.slug) },
        { label: station.title },
      ]}
      back={{ fallbackHref: course.lineHref(line.slug), label: `Back to line ${line.number}` }}
    >
      <main className="flex w-full flex-col">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 md:py-8 lg:grid-cols-12 lg:items-start lg:gap-8">
          <article className="flex min-w-0 flex-col gap-4 lg:col-span-8">
            <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-4 p-6 sm:p-8">
              <p className="flex flex-wrap items-center gap-2">
                <span className={cn('rounded-pill eyebrow text-ink px-3 py-1', hue.fill)}>
                  Station {station.code}
                </span>
                <span className="eyebrow text-on-night-soft">
                  Line {line.number} · {line.short}
                </span>
              </p>
              <h1 className="text-display">{station.title}</h1>
              {station.mission !== '' && (
                <div className="border-night-line bg-night-raised/60 rounded-card flex flex-col gap-1 border p-4">
                  <p className="eyebrow text-gold">Mission</p>
                  <p className="text-body text-on-night-soft">{station.mission}</p>
                </div>
              )}
              <dl className="border-night-line mt-1 grid grid-cols-3 gap-4 border-t pt-5">
                {[
                  { label: 'Concepts', value: String(station.concepts.length) },
                  { label: 'Checkpoints', value: String(station.keyPoints.length) },
                  { label: 'Reward', value: done ? 'Earned' : `+${stationXp(station)} XP` },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col gap-0.5">
                    <dt className="eyebrow text-on-night-soft">{stat.label}</dt>
                    <dd className="font-display text-heading font-semibold">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </header>

            {video !== undefined && videoUrl !== null && (
              <CourseVideo
                video={video}
                title="The station in one video"
                src={videoUrl}
                poster={videoPosterHref(course.slug, station.slug)}
                captionsSrc={videoCaptionsHref(course.slug, station.slug)}
              />
            )}

            {station.concepts.map((concept, conceptIndex) => (
              <section
                key={concept.title}
                id={`concept-${conceptIndex + 1}`}
                aria-labelledby={`concept-${conceptIndex + 1}-heading`}
                className="bg-surface border-line rounded-card shadow-card flex scroll-mt-20 flex-col gap-4 border p-5 sm:p-6"
              >
                <p className="eyebrow text-ink-faint">Concept {conceptIndex + 1}</p>
                <h2 id={`concept-${conceptIndex + 1}-heading`} className="text-title">
                  {concept.title}
                </h2>
                {course
                  .conceptDiagrams(station.slug, conceptIndex + 1)
                  .map((diagram, diagramIndex) => (
                    <ConceptDiagram
                      key={diagram.title}
                      diagram={diagram}
                      id={`concept-${conceptIndex + 1}-diagram-${diagramIndex + 1}`}
                    />
                  ))}
                <TextHighlighter noteKey={noteKey} scope={`concept-${conceptIndex + 1}`}>
                  <Prose source={concept.body} />
                </TextHighlighter>
              </section>
            ))}

            {station.keyPoints.length > 0 && (
              <section
                aria-labelledby="key-points-heading"
                className="bg-surface border-line rounded-card shadow-card flex flex-col gap-4 border p-5 sm:p-6"
              >
                <p className="eyebrow text-ink-faint">Remember</p>
                <h2 id="key-points-heading" className="text-title">
                  Key points
                </h2>
                <TextHighlighter noteKey={noteKey} scope="key-points">
                  <ol className="flex flex-col gap-4">
                    {station.keyPoints.map((point, pointIndex) => (
                      <li
                        key={point.point}
                        className={cn('flex flex-col gap-2 border-l-4 pl-4', hue.rail)}
                      >
                        <p className="text-body font-semibold">
                          <span className="text-ink-faint font-mono">{pointIndex + 1}. </span>
                          <InlineText text={point.point} />
                        </p>
                        {point.more !== undefined && <Prose source={point.more} />}
                      </li>
                    ))}
                  </ol>
                </TextHighlighter>
              </section>
            )}

            <ChapterNotes
              noteKey={noteKey}
              title={`${station.code} ${station.title}`}
              initial={note}
              pipEnabled={pipEnabled}
            />

            <StationChecks
              course={course.slug}
              itemId={itemId}
              checks={station.keyPoints.map((point) => point.check)}
              done={done}
              xp={stationXp(station)}
              {...(previous !== undefined
                ? {
                    previous: (
                      <Link
                        href={stationHref(previous.slug)}
                        className={buttonStyles({ variant: 'secondary', size: 'lg' })}
                      >
                        <Icon name="arrow-left" className="size-4" />
                        Previous
                      </Link>
                    ),
                  }
                : {})}
            />

            {lab !== undefined && (
              <section
                aria-labelledby="lab-heading"
                className={cn(
                  'rounded-card flex flex-col gap-3 border p-5 sm:p-6',
                  done
                    ? 'bg-night-soft text-on-night border-night-line'
                    : 'bg-sunken border-line border-dashed',
                )}
              >
                <p className={cn('eyebrow', done ? 'text-gold' : 'text-ink-faint')}>
                  Hands-on lab · {done ? (labDone ? 'Done' : 'Open') : 'Opens when you finish'}
                </p>
                <h2 id="lab-heading" className="text-title">
                  {lab.title}
                </h2>
                <p className={cn('text-small', done ? 'text-on-night-soft' : 'text-ink-soft')}>
                  {`Do this station for real in the Google Cloud console and Cloud Shell, with a cleanup at the end. About ${lab.minutes} minutes.`}
                </p>
                <Link
                  href={course.labHref(station.slug)}
                  className={cn(
                    buttonStyles({ variant: done ? 'primary' : 'secondary' }),
                    'self-start',
                  )}
                >
                  {done
                    ? labDone
                      ? 'Open the lab again'
                      : `Start the lab · +${LAB_XP} XP`
                    : 'Preview the lab'}
                  <Icon name="arrow-right" className="size-4" />
                </Link>
              </section>
            )}

            <nav aria-label="Next station">
              <Link
                href={next !== undefined ? stationHref(next.slug) : course.bossHref(line.slug)}
                className={cn(buttonStyles({ variant: 'dark', size: 'lg' }), 'w-full')}
              >
                {next !== undefined
                  ? `Next stop: ${next.code} ${next.title}`
                  : `Terminus: ${line.boss.title}`}
                <Icon name="arrow-right" className="size-4" />
              </Link>
            </nav>
          </article>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-4">
            <section
              aria-labelledby="outline-heading"
              className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5"
            >
              <h2 id="outline-heading" className="text-heading">
                On this station
              </h2>
              <ol className="flex flex-col gap-1">
                {station.concepts.map((concept, conceptIndex) => (
                  <li key={concept.title}>
                    <a
                      href={`#concept-${conceptIndex + 1}`}
                      className="text-small text-ink-soft hover:text-ink hover:bg-sunken rounded-input flex min-h-11 items-center gap-2 px-2"
                    >
                      <span className="text-ink-faint w-5 font-mono">{conceptIndex + 1}</span>
                      {concept.title}
                    </a>
                  </li>
                ))}
              </ol>
            </section>
            <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
              <h2 className="text-heading">Line {line.number}</h2>
              <ol className="flex flex-col gap-1">
                {line.stations.map((item) => {
                  const itemDone = progress.done[stationId(item.slug)] !== undefined;
                  const current = item.slug === station.slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={stationHref(item.slug)}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                          'text-small rounded-input flex min-h-11 items-center gap-2 px-2',
                          current
                            ? 'bg-sunken text-ink font-semibold'
                            : 'text-ink-soft hover:text-ink',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'inline-grid size-5 shrink-0 place-items-center rounded-full',
                            hue.fill,
                          )}
                        >
                          {itemDone ? (
                            <Icon name="check" className="size-3" />
                          ) : (
                            <span className="bg-surface size-2 rounded-full" />
                          )}
                        </span>
                        <span className="font-mono">{item.code}</span>
                        <span className="truncate">{item.title}</span>
                        {itemDone && <span className="sr-only"> (done)</span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
