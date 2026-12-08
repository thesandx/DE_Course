import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { DockerLabStepCard } from '@/components/course/DockerLabStepCard';
import { InlineText } from '@/components/course/InlineText';
import { Prose } from '@/components/course/Prose';
import { CodeBlock } from '@/components/gcp/CodeBlock';
import { LabFinish, LabMeter, LabProgress } from '@/components/gcp/LabProgress';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { ChapterNotes } from '@/components/notes/ChapterNotes';
import { TextHighlighter } from '@/components/notes/TextHighlighter';
import { buttonStyles } from '@/components/ui/Button';
import { getTrack } from '@/lib/course/catalog';
import {
  breakSteps,
  composeProject,
  DOCKER_LAB_XP,
  dockerLabId,
  dockerLabPlan,
  dockerLabTicks,
  getDockerLab,
  labFolder,
  labLessons,
} from '@/lib/course/labs';
import { lessonId } from '@/lib/course/progress';
import { trackNumber, trackStyle } from '@/lib/course/track-style';
import { env } from '@/lib/env';
import { noteKeys } from '@/lib/notes/targets';
import { cn } from '@/lib/utils';
import { requireDeLearner } from '@/services/learner.service';
import { getNoteOrNull } from '@/services/notes.service';
import type { DockerLabStep } from '@/types/course';

interface Props {
  params: Promise<{ track: string }>;
}

function find(trackSlug: string) {
  const track = getTrack(trackSlug);
  const lab = getDockerLab(trackSlug);
  return track === undefined || lab === undefined ? undefined : { track, lab };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = find((await params).track);
  return found === undefined
    ? { title: 'Lab not found', description: 'This lab does not exist.' }
    : { title: `Docker lab: ${found.lab.title}`, description: found.lab.scenario };
}

export const dynamic = 'force-dynamic';

/**
 * The Docker lab of one DE track. The learner runs it on their own machine,
 * ticks each step, and can finish it only after ticking every cleanup step.
 * A lab is open from the start: the steps link to the lessons they practise.
 */
export default async function DeLabPage({ params }: Props) {
  const { track: trackSlug } = await params;
  const found = find(trackSlug);
  if (found === undefined) notFound();
  const { track, lab } = found;

  const { user, progress, shell } = await requireDeLearner(`/de/labs/${trackSlug}`);
  const noteKey = noteKeys.deLab(trackSlug);
  const note = await getNoteOrNull(user.uid, noteKey);
  const done = progress.done[dockerLabId(trackSlug)] !== undefined;
  const style = trackStyle(trackSlug);
  const trackHref = `/de/tracks/${trackSlug}`;
  const plan = dockerLabPlan(lab);
  const ticks = dockerLabTicks(plan);
  const lessonTitle = new Map(track.lessons.map((lesson) => [lesson.slug, lesson.title]));
  const lessonLinks = (step: DockerLabStep) =>
    step.lessons.flatMap((slug) => {
      const title = lessonTitle.get(slug);
      return title === undefined ? [] : [{ title, href: `${trackHref}/${slug}` }];
    });
  const readFirst = labLessons(lab).flatMap((slug) => {
    const title = lessonTitle.get(slug);
    return title === undefined
      ? []
      : [{ slug, title, done: progress.done[lessonId(trackSlug, slug)] !== undefined }];
  });

  const header = (
    <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-4 p-6 sm:p-8">
      <p className="flex flex-wrap items-center gap-2">
        <span className={cn('rounded-pill eyebrow text-ink px-3 py-1', style.fill)}>
          Docker lab · Track {trackNumber(trackSlug)}
        </span>
        <span className="eyebrow text-on-night-soft">{track.title}</span>
      </p>
      <h1 className="text-display">{lab.title}</h1>
      <div className="border-night-line bg-night-raised/60 rounded-card flex flex-col gap-1 border p-4">
        <p className="eyebrow text-gold">Scenario</p>
        <p className="text-body text-on-night-soft">{lab.scenario}</p>
      </div>
      <dl className="border-night-line mt-1 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-4">
        {[
          { label: 'Time', value: `~${lab.minutes} min` },
          { label: 'Steps', value: String(plan.steps.length + plan.cleanup.length) },
          { label: 'Break-it steps', value: String(breakSteps(lab)) },
          { label: 'Reward', value: done ? 'Earned' : `+${DOCKER_LAB_XP} XP` },
        ].map((stat) => (
          <div key={stat.label} className="flex flex-col gap-0.5">
            <dt className="eyebrow text-on-night-soft">{stat.label}</dt>
            <dd className="font-display text-heading font-semibold">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );

  const briefing = (
    <section
      aria-labelledby="briefing-heading"
      className="bg-surface border-line rounded-card shadow-card flex flex-col gap-5 border p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <p className="eyebrow text-ink-faint">Before you start</p>
        <h2 id="briefing-heading" className="text-title">
          What runs on your machine
        </h2>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="text-heading">Images</h3>
          <ul className="flex flex-col gap-2">
            {lab.images.map((image) => (
              <li key={image.ref} className="flex flex-col gap-0.5">
                <code className="text-small font-mono font-semibold break-all">{image.ref}</code>
                <span className="text-small text-ink-soft">
                  <InlineText text={image.why} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-sunken rounded-input flex flex-col gap-2 p-4">
          <h3 className="text-heading">Your machine</h3>
          <ul className="flex flex-col gap-1.5">
            <li className="text-small text-ink-soft flex gap-2">
              <Icon name="monitor" className="text-iris mt-0.5 size-4 shrink-0" />
              <span>
                About <b className="text-ink">{lab.memoryGb} GB</b> of memory free for Docker.
              </span>
            </li>
            <li className="text-small text-ink-soft flex gap-2">
              <Icon name="terminal" className="text-iris mt-0.5 size-4 shrink-0" />
              <span>
                Folder <code className="font-mono">{labFolder(trackSlug)}</code>, Compose project{' '}
                <code className="font-mono">{composeProject(trackSlug)}</code>.
              </span>
            </li>
            {lab.ports.map((port) => (
              <li key={port.port} className="text-small text-ink-soft flex gap-2">
                <Icon name="globe" className="text-iris mt-0.5 size-4 shrink-0" />
                <span>
                  <code className="font-mono">localhost:{port.port}</code>:{' '}
                  <InlineText text={port.what} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {lab.standIn !== undefined && (
        <div className="bg-medium-soft rounded-input flex flex-col gap-1 p-4">
          <p className="eyebrow text-medium">What stands in for the real thing</p>
          <Prose source={lab.standIn} />
        </div>
      )}
      {readFirst.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-heading">Lessons this lab practises</h3>
          <ul className="flex flex-wrap gap-2">
            {readFirst.map((lesson) => (
              <li key={lesson.slug}>
                <Link
                  href={`${trackHref}/${lesson.slug}`}
                  className="border-line rounded-pill text-small hover:bg-sunken inline-flex min-h-11 items-center gap-1.5 border px-3"
                >
                  {lesson.done && <Icon name="check" className="text-easy size-4" />}
                  {lesson.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h3 className="text-heading">Lab files</h3>
        <ul className="flex flex-col gap-1.5">
          {lab.files.map((file) => (
            <li key={file.name} className="text-small flex flex-col sm:flex-row sm:gap-2">
              <code className="font-mono font-semibold break-all">{file.name}</code>
              <span className="text-ink-soft">
                <InlineText text={file.about} />
              </span>
            </li>
          ))}
        </ul>
        <p className="text-small text-ink-soft">
          Step 2 writes every file for you. To fetch them in one go instead, download the setup
          script and run it with <code className="font-mono">bash</code>.
        </p>
        <a
          href={`/api/de-lab-files/${trackSlug}`}
          download={`delab-${trackSlug}.sh`}
          className={cn(buttonStyles({ variant: 'secondary', size: 'sm' }), 'w-fit')}
        >
          Download setup script
        </a>
      </div>
    </section>
  );

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'DE course', href: '/de' },
        { label: 'Docker labs', href: '/de/labs' },
        { label: track.title, href: trackHref },
        { label: 'Lab' },
      ]}
      back={{ fallbackHref: '/de/labs', label: 'Back to Docker labs' }}
    >
      <LabProgress station={`de-${lab.track}`}>
        <main className="flex w-full flex-col">
          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 md:py-8 lg:grid-cols-12 lg:items-start lg:gap-8">
            <article className="flex min-w-0 flex-col gap-4 lg:col-span-8">
              {header}
              <TextHighlighter noteKey={noteKey} scope="briefing">
                {briefing}
              </TextHighlighter>

              <h2 className="text-title pt-2">Steps</h2>
              <TextHighlighter noteKey={noteKey} scope="steps" className="flex flex-col gap-4">
                {plan.steps.map((step, index) => (
                  <DockerLabStepCard
                    key={ticks.steps[index]}
                    id={ticks.steps[index] ?? `step-${index + 1}`}
                    badge={String(index + 1)}
                    eyebrow={`Step ${index + 1} of ${plan.steps.length}`}
                    step={step}
                    lessons={lessonLinks(step)}
                    fill={style.fill}
                  />
                ))}
              </TextHighlighter>

              <section
                id="cleanup"
                aria-labelledby="cleanup-heading"
                className="bg-hard-soft border-hard-bar rounded-card flex scroll-mt-20 flex-col gap-2 border p-5 sm:p-6"
              >
                <p className="eyebrow text-hard">Mandatory</p>
                <h2 id="cleanup-heading" className="text-title">
                  Clean up everything
                </h2>
                <p className="text-body text-ink-soft">
                  Do every cleanup step, even if you stop half-way. Containers keep memory and CPU
                  busy in WSL until you remove them. The lab counts only when each step is ticked.
                </p>
              </section>
              {plan.cleanup.map((step, index) => (
                <DockerLabStepCard
                  key={ticks.cleanup[index]}
                  id={ticks.cleanup[index] ?? `cleanup-${index + 1}`}
                  badge={`C${index + 1}`}
                  eyebrow={`Cleanup ${index + 1} of ${plan.cleanup.length}`}
                  step={step}
                  lessons={[]}
                  fill={style.fill}
                  tone="cleanup"
                />
              ))}
              <section
                aria-labelledby="verify-heading"
                className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5 sm:p-6"
              >
                <h3 id="verify-heading" className="text-heading">
                  Prove nothing is left
                </h3>
                <p className="text-small text-ink-soft">
                  Each line should print a “No … left” message. Anything else is still running or
                  still on disk: remove it with the cleanup steps above.
                </p>
                <CodeBlock label="WSL terminal" code={lab.verify} />
              </section>

              <ChapterNotes
                noteKey={noteKey}
                title={`Docker lab: ${lab.title}`}
                initial={note}
                pipEnabled={env.assistantEnabled}
              />

              <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5 sm:p-6">
                <LabFinish
                  course="de"
                  itemId={dockerLabId(lab.track)}
                  done={done}
                  xp={DOCKER_LAB_XP}
                  cleanup={ticks.cleanup}
                  blockedReason="Tick every cleanup step first. Nothing the lab started should keep running."
                />
              </section>

              <nav aria-label="After the lab" className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href={trackHref}
                  className={cn(buttonStyles({ variant: 'secondary', size: 'lg' }), 'grow')}
                >
                  <Icon name="arrow-left" className="size-4" />
                  {track.title}
                </Link>
                <Link
                  href="/de/labs"
                  className={cn(buttonStyles({ variant: 'dark', size: 'lg' }), 'grow')}
                >
                  All Docker labs
                  <Icon name="arrow-right" className="size-4" />
                </Link>
              </nav>
            </article>

            <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-4">
              <section
                aria-labelledby="lab-progress-heading"
                className="bg-surface border-line rounded-card shadow-card flex flex-col gap-4 border p-5"
              >
                <h2 id="lab-progress-heading" className="text-heading">
                  Your progress
                </h2>
                <LabMeter ids={ticks.steps} label="Steps" />
                <LabMeter ids={ticks.cleanup} label="Cleanup" />
                <p className="text-micro text-ink-faint">
                  Ticks are kept in this browser. Finishing the lab saves it to your account.
                </p>
              </section>
              <section className="bg-surface border-line rounded-card shadow-card hidden flex-col gap-2 border p-5 lg:flex">
                <h2 className="text-heading">In this lab</h2>
                <ol className="flex flex-col gap-1">
                  {plan.steps.map((step, index) => (
                    <li key={step.title}>
                      <a
                        href={`#${ticks.steps[index] ?? ''}`}
                        className={cn(
                          'text-small hover:text-ink hover:bg-sunken rounded-input flex min-h-11 items-center gap-2 px-2',
                          step.kind === 'break' ? 'text-medium' : 'text-ink-soft',
                        )}
                      >
                        <span className="text-ink-faint w-5 shrink-0 font-mono">{index + 1}</span>
                        <span className="truncate">{step.title}</span>
                      </a>
                    </li>
                  ))}
                  <li>
                    <a
                      href="#cleanup"
                      className="text-small text-hard hover:bg-sunken rounded-input flex min-h-11 items-center gap-2 px-2 font-semibold"
                    >
                      <span className="w-5 shrink-0 font-mono">C</span>
                      Clean up
                    </a>
                  </li>
                </ol>
              </section>
            </aside>
          </div>
        </main>
      </LabProgress>
    </AppShell>
  );
}
