import type { Metadata } from 'next';
import Link from 'next/link';

import { CodeBlock } from '@/components/gcp/CodeBlock';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { PageHeading } from '@/components/layout/PageHeading';
import { getTrack } from '@/lib/course/catalog';
import {
  breakStepsLabel,
  DOCKER_LAB_XP,
  DOCKER_LABS,
  dockerLabId,
  dockerLabPlan,
} from '@/lib/course/labs';
import { trackNumber, trackStyle } from '@/lib/course/track-style';
import { cn } from '@/lib/utils';
import { requireDeLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Docker labs',
  description:
    'One hands-on lab per DE track, run in Docker on your own machine: real images, step-by-step tasks, the output to expect, break-it steps and a cleanup.',
};

export const dynamic = 'force-dynamic';

const WSL_SETUP = `# Once, in Windows PowerShell: install WSL 2 with Ubuntu
wsl --install -d Ubuntu

# Then install Docker Desktop and turn on Settings > Resources >
# WSL integration > Ubuntu. Or install Docker Engine inside Ubuntu.

# In the Ubuntu terminal: prove Docker works
docker run --rm hello-world
docker compose version`;

const WSL_MEMORY = `# C:\\Users\\<you>\\.wslconfig  (then run: wsl --shutdown)
[wsl2]
memory=8GB
processors=4`;

/** Every Docker lab, in the study order of the tracks. Every lab is open from the start. */
export default async function DeLabsPage() {
  const { progress, shell } = await requireDeLearner('/de/labs');
  const finished = DOCKER_LABS.filter(
    (lab) => progress.done[dockerLabId(lab.track)] !== undefined,
  ).length;

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow="DE course" title="Docker labs">
          Each track has one hands-on lab that runs in Docker on your own machine. You pull real
          images, run every step in your WSL terminal, compare your output with the expected output,
          break things on purpose, and remove everything at the end.
        </PageHeading>

        <section
          aria-labelledby="setup-heading"
          className="bg-night-soft rounded-sheet text-on-night flex flex-col gap-5 p-6 md:p-7"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-2">
              <p className="eyebrow text-on-night-soft">Before your first lab</p>
              <h2 id="setup-heading" className="text-title">
                Docker in WSL, once
              </h2>
              <p className="text-body text-on-night-soft max-w-2xl">
                Every lab assumes Docker with Compose v2 inside WSL 2 (Ubuntu). The labs use pinned
                image versions, so your output matches the page. Give WSL at least 8 GB: the Spark,
                Airflow, Kafka and AI labs need 3 to 5 GB while they run.
              </p>
            </div>
            <p className="flex shrink-0 flex-col items-start md:items-end">
              <span className="font-display text-key font-semibold">
                {finished}/{DOCKER_LABS.length}
              </span>
              <span className="text-small text-on-night-soft">labs done</span>
            </p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <CodeBlock label="Set up Docker" code={WSL_SETUP} />
            <CodeBlock label="Give WSL enough memory" code={WSL_MEMORY} />
          </div>
        </section>

        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DOCKER_LABS.map((lab) => {
            const track = getTrack(lab.track);
            const style = trackStyle(lab.track);
            const done = progress.done[dockerLabId(lab.track)] !== undefined;
            const steps = dockerLabPlan(lab).steps.length;
            return (
              <li key={lab.track} className="min-w-0">
                <Link
                  href={`/de/labs/${lab.track}`}
                  className={cn(
                    'bg-surface border-line rounded-card shadow-card hover:shadow-raised flex h-full flex-col gap-2 border border-t-4 p-4 transition-shadow',
                    style.edge,
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="eyebrow text-ink-faint truncate">
                      Track {trackNumber(lab.track)} · {track?.title ?? lab.track}
                    </span>
                    <span
                      className={cn(
                        'text-small inline-flex shrink-0 items-center gap-1 font-semibold',
                        done ? 'text-easy' : 'text-brand-deep',
                      )}
                    >
                      {done ? (
                        <>
                          <Icon name="check" className="size-3.5" />
                          Done
                        </>
                      ) : (
                        `+${DOCKER_LAB_XP} XP`
                      )}
                    </span>
                  </span>
                  <span className="text-body font-semibold">{lab.title}</span>
                  <span className="text-small text-ink-soft">
                    ~{lab.minutes} min · {steps} steps · {breakStepsLabel(lab)} · {lab.memoryGb} GB
                  </span>
                  <span className="flex flex-wrap gap-1.5 pt-1">
                    {lab.images.map((image) => (
                      <span
                        key={image.ref}
                        className="bg-sunken text-micro text-ink-soft rounded-pill px-2.5 py-0.5 font-mono break-all"
                      >
                        {image.ref}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </AppShell>
  );
}
