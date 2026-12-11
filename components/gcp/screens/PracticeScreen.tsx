import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { Icon, type IconName } from '@/components/layout/Icon';
import { PageHeading } from '@/components/layout/PageHeading';
import { hueStyle } from '@/lib/course/hue';
import {
  BOSS_XP,
  CARD_XP,
  LAB_XP,
  lineProgress,
  type MetroCourse,
  MOCK_QUESTIONS,
  MOCK_XP,
  SPRINT_SECONDS,
  SPRINT_TARGETS,
  SPRINT_XP,
  sprintId,
} from '@/lib/course/metro';
import type { MetroSummary } from '@/lib/course/metro-summary';
import type { ProgressRecord } from '@/lib/course/progress';
import { cn } from '@/lib/utils';

import type { ScreenShell } from './types';

export interface PracticeDrill {
  href: string;
  icon: IconName;
  title: string;
  body: string;
  meta: string;
}

export interface PracticeScreenProps {
  course: MetroCourse;
  shell: ScreenShell;
  progress: ProgressRecord;
  summary: MetroSummary;
  /** How many questions the mock exam can draw from. */
  questionCount: number;
  /** Drills that only this course has. They come first. */
  extraDrills?: readonly PracticeDrill[];
}

/** The drills of a metro course: flashcards, the sprint, the labs, the mock exam and the bosses. */
export function PracticeScreen({
  course,
  shell,
  progress,
  summary,
  questionCount,
  extraDrills = [],
}: PracticeScreenProps) {
  const { base } = course;
  const sprintsDone = SPRINT_TARGETS.filter(
    (target) => progress.done[sprintId(target)] !== undefined,
  );

  const drills: readonly PracticeDrill[] = [
    ...extraDrills,
    {
      href: `${base}/practice/flashcards`,
      icon: 'book',
      title: 'Flashcards',
      body: 'The facts the exam leans on, one card at a time. Flip, then say if you knew it.',
      meta: `${summary.cardsKnown} of ${summary.cardsTotal} known · +${CARD_XP} XP per new card`,
    },
    {
      href: `${base}/practice/sprint`,
      icon: 'clock',
      title: 'Service Sprint',
      body: `${SPRINT_SECONDS} seconds: match each requirement to the service that fits.`,
      meta: SPRINT_TARGETS.map(
        (target) =>
          `${target} right ${sprintsDone.includes(target) ? '✓' : `+${SPRINT_XP[target] ?? 0} XP`}`,
      ).join(' · '),
    },
    {
      href: `${base}/labs`,
      icon: 'spark',
      title: 'Hands-on labs',
      body: 'Each exam section done for real in your Google Cloud project, with a cleanup at the end.',
      meta: `${summary.labsDone} of ${summary.labsTotal} done · +${LAB_XP} XP each`,
    },
    {
      href: `${base}/practice/mock`,
      icon: 'trophy',
      title: 'Mock exam',
      body: `${MOCK_QUESTIONS} scenario questions drawn from all ${questionCount}, weighted like the real exam.`,
      meta: summary.mockPassed ? 'Passed' : `Pass at 70% · +${MOCK_XP} XP`,
    },
  ];

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow={course.words.label} title="Drills">
          Short games that make the facts stick. They earn XP toward your rank and keep your streak
          alive on days with no new station.
        </PageHeading>

        <ul className="grid gap-4 md:grid-cols-2">
          {drills.map((drill) => (
            <li key={drill.href}>
              <Link
                href={drill.href}
                className="bg-surface border-line rounded-card shadow-card hover:shadow-raised flex h-full flex-col gap-3 border p-5 transition-shadow"
              >
                <span className="bg-sunken rounded-input inline-grid size-10 place-items-center">
                  <Icon name={drill.icon} className="size-5" />
                </span>
                <span className="text-heading">{drill.title}</span>
                <span className="text-body text-ink-soft">{drill.body}</span>
                <span className="text-small text-iris mt-auto font-semibold">{drill.meta}</span>
              </Link>
            </li>
          ))}
        </ul>

        <section aria-labelledby="bosses-heading" className="flex flex-col gap-4">
          <h2 id="bosses-heading" className="text-title">
            Boss rounds
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {course.lines.map((line) => {
              const stats = lineProgress(line, progress.done);
              const open = stats.bossOpen || stats.bossBeaten;
              return (
                <li key={line.slug}>
                  <Link
                    href={course.bossHref(line.slug)}
                    className={cn(
                      'rounded-card flex h-full flex-col gap-1 border border-l-4 p-4',
                      hueStyle(line.hue).rail,
                      open ? 'bg-surface border-line shadow-card' : 'bg-sunken border-line',
                    )}
                  >
                    <span className="eyebrow text-ink-faint">Line {line.number}</span>
                    <span className="text-body font-semibold">{line.boss.title}</span>
                    <span className="text-small text-ink-soft">
                      {stats.bossBeaten
                        ? 'Beaten'
                        : open
                          ? `Open · +${BOSS_XP} XP`
                          : `Locked · ${stats.stationsTotal - stats.stationsDone} stations to go`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </AppShell>
  );
}
