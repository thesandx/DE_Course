import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { InlineText } from '@/components/course/InlineText';
import { CodeBlock } from '@/components/gcp/CodeBlock';
import { LabFinish, LabMeter, LabProgress, LabTick } from '@/components/gcp/LabProgress';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { PausedScript } from '@/components/spotlight/PausedScript';
import { buttonStyles } from '@/components/ui/Button';
import { hueStyle } from '@/lib/course/hue';
import { stripInline } from '@/lib/course/markdown';
import {
  actCode,
  actHref,
  ACTS,
  getAct,
  hasDrill,
  MISSION_XP,
  missionId,
} from '@/lib/course/spotlight/catalog';
import { cn } from '@/lib/utils';
import { requireSpotlightLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ act: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const act = getAct((await params).act);
  return act === undefined
    ? { title: 'Mission not found', description: 'This mission does not exist.' }
    : {
        title: `Mission: ${act.mission.title}`,
        description: stripInline(act.mission.brief),
      };
}

export const dynamic = 'force-dynamic';

const CARD =
  'bg-surface border-line rounded-card shadow-card flex flex-col gap-4 border p-5 sm:p-6';

/** The tick ids of a mission: one per task, then the cool-down journal. */
function missionTicks(count: number): { tasks: string[]; cooldown: string } {
  return {
    tasks: Array.from({ length: count }, (_, index) => `task-${index + 1}`),
    cooldown: 'cooldown',
  };
}

/**
 * The mission of an act: tasks with no steps given, one sample answer kept
 * closed, then the cool-down journal. The mission counts once every task and
 * the journal are ticked.
 */
export default async function SpotlightMissionPage({ params }: Props) {
  const { act: slug } = await params;
  const act = getAct(slug);
  if (act === undefined) notFound();

  const { progress, shell } = await requireSpotlightLearner(`${actHref(slug)}/mission`);
  const { mission } = act;
  const itemId = missionId(slug);
  const done = progress.done[itemId] !== undefined;
  const ticks = missionTicks(mission.tasks.length);
  const hue = hueStyle(act.hue);
  const after = ACTS[ACTS.indexOf(act) + 1];
  const onward = hasDrill(slug)
    ? { href: `${actHref(slug)}/drill`, label: 'Stage drill: spot what went wrong' }
    : after !== undefined
      ? { href: actHref(after.slug), label: `Next act: ${after.title}` }
      : { href: '/spotlight/studio/exam', label: 'Take the final show' };

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'Spotlight', href: '/spotlight' },
        { label: actCode(act), href: actHref(slug) },
        { label: 'Mission' },
      ]}
      back={{ fallbackHref: actHref(slug), label: `Back to ${act.title}` }}
    >
      <LabProgress station={`spotlight-${slug}-mission`}>
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-4 p-6 sm:p-8">
              <p className="flex flex-wrap items-center gap-2">
                <span className={cn('rounded-pill eyebrow text-ink px-3 py-1', hue.fill)}>
                  {actCode(act)} · Mission
                </span>
                <span className="eyebrow text-on-night-soft">
                  {done ? 'Done' : `+${MISSION_XP} XP`}
                </span>
              </p>
              <h1 className="text-display">{mission.title}</h1>
              <p className="text-body text-on-night-soft">
                <InlineText text={mission.brief} />
              </p>
              <p className="text-small text-on-night-soft">
                No steps this time. Use what the lessons of this act taught you, and say every task
                out loud.
              </p>
            </header>

            <section aria-labelledby="tasks-heading" className={CARD}>
              <div className="flex flex-col gap-1">
                <p className="eyebrow text-ink-faint">Your brief</p>
                <h2 id="tasks-heading" className="text-title">
                  Tasks
                </h2>
              </div>
              <LabMeter ids={[...ticks.tasks, ticks.cooldown]} label="Mission progress" />
              <ol className="flex flex-col gap-3">
                {mission.tasks.map((task, index) => (
                  <li
                    key={task}
                    className={cn('flex flex-col gap-1 border-l-4 py-1 pl-4', hue.rail)}
                  >
                    <p className="text-body">
                      <span className="text-ink-faint font-mono">{index + 1}. </span>
                      <InlineText text={task} />
                    </p>
                    <LabTick id={ticks.tasks[index] ?? `task-${index + 1}`} label="Done" />
                  </li>
                ))}
              </ol>
              {mission.hint !== undefined && (
                <details className="border-line rounded-input border">
                  <summary className="text-body hover:bg-sunken rounded-input flex min-h-11 cursor-pointer items-center px-4 font-semibold">
                    Show a hint
                  </summary>
                  <p className="text-body text-ink-soft px-4 pb-4">
                    <InlineText text={mission.hint} />
                  </p>
                </details>
              )}
              <details className="border-line rounded-input border">
                <summary className="text-body hover:bg-sunken rounded-input flex min-h-11 cursor-pointer items-center px-4 font-semibold">
                  Show one sample answer
                </summary>
                <div className="flex min-w-0 flex-col gap-2 p-3 pt-0">
                  <p className="text-small text-ink-soft px-1">
                    Try the tasks first. This is one way to do them, not the only way.
                  </p>
                  <PausedScript text={mission.solution} />
                </div>
              </details>
            </section>

            <section id="cooldown" aria-labelledby="cooldown-heading" className={CARD}>
              <div className="flex flex-col gap-1">
                <p className="eyebrow text-brand-deep">Before you leave the stage</p>
                <h2 id="cooldown-heading" className="text-title">
                  Cool-down journal
                </h2>
                <p className="text-small text-ink-soft">
                  Copy this into your notes and fill in the blanks. Next week, read it before you
                  record again.
                </p>
              </div>
              <CodeBlock label="Journal" code={act.cooldown} />
              <LabTick id={ticks.cooldown} label="I wrote my cool-down" />
            </section>

            <section aria-label="Finish the mission" className={CARD}>
              <LabFinish
                course="spotlight"
                itemId={itemId}
                done={done}
                xp={MISSION_XP}
                cleanup={[...ticks.tasks, ticks.cooldown]}
                label="Finish mission"
                doneLabel="Mission finished"
                blockedReason="Tick every task and the cool-down journal first."
              />
            </section>

            <nav aria-label="What comes next">
              <Link
                href={onward.href}
                className={cn(buttonStyles({ variant: 'dark', size: 'lg' }), 'w-full')}
              >
                <span className="truncate">{onward.label}</span>
                <Icon name="arrow-right" className="size-4" />
              </Link>
            </nav>
          </div>
        </main>
      </LabProgress>
    </AppShell>
  );
}
