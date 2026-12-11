import type { Metadata } from 'next';
import Link from 'next/link';

import { AppShell } from '@/components/layout/AppShell';
import { Icon, type IconName } from '@/components/layout/Icon';
import { PageHeading } from '@/components/layout/PageHeading';
import { hueStyle } from '@/lib/course/hue';
import {
  actCode,
  actHref,
  actProgress,
  ACTS,
  CARD_XP,
  DOJO_XP,
  DRILL_XP,
  EXAM_PASS_RATIO,
  EXAM_QUESTIONS,
  EXAM_XP,
  getAct,
  hasDrill,
  incidentsFor,
  ROOMS,
  SPRINT_SECONDS,
  SPRINT_TARGETS,
  SPRINT_XP,
  sprintId,
  STUDIO_WIN_XP,
} from '@/lib/course/spotlight/catalog';
import { roomHref, studioWinId } from '@/lib/course/spotlight/rooms';
import { cn } from '@/lib/utils';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Studio',
  description:
    'The practice rooms of the Spotlight course: the Mic Lab, Topic Roulette, shadowing, word stress, the essence ladder, the talk builder, the host desk and the breath coach, plus drills and the final show.',
};

export const dynamic = 'force-dynamic';

const ROOM_ICON: Readonly<Record<string, IconName>> = {
  mic: 'mic',
  roulette: 'spark',
  shadow: 'play',
  stress: 'star',
  ladder: 'list',
  build: 'note',
  host: 'person',
  breath: 'clock',
};

export default async function SpotlightStudioPage() {
  const { progress, summary, shell } = await requireSpotlightLearner('/spotlight/studio');
  const sprintsDone = SPRINT_TARGETS.filter(
    (target) => progress.done[sprintId(target)] !== undefined,
  );

  const drills: ReadonlyArray<{
    href: string;
    icon: IconName;
    title: string;
    body: string;
    meta: string;
  }> = [
    {
      href: '/spotlight/studio/dojo',
      icon: 'spark',
      title: 'Rewrite dojo',
      body: 'A long, foggy sentence appears. Rewrite it in plain, strong English.',
      meta: `${summary.dojoSolved} of ${summary.dojoTotal} solved · +${DOJO_XP} XP each`,
    },
    {
      href: '/spotlight/studio/sprint',
      icon: 'clock',
      title: 'Phrase sprint',
      body: `${SPRINT_SECONDS} seconds: pick the phrase that fits each moment on stage.`,
      meta: SPRINT_TARGETS.map(
        (target) =>
          `${target} right ${sprintsDone.includes(target) ? '✓' : `+${SPRINT_XP[target] ?? 0} XP`}`,
      ).join(' · '),
    },
    {
      href: '/spotlight/studio/flashcards',
      icon: 'book',
      title: 'Flashcards',
      body: 'The rules and formulas of every act, one card at a time. Flip, then say if you knew it.',
      meta: `${summary.cardsKnown} of ${summary.cardsTotal} known · +${CARD_XP} XP per new card`,
    },
    {
      href: '/spotlight/studio/phrases',
      icon: 'search',
      title: 'Phrase bank',
      body: 'Ready phrases for every moment, and the India-only habits to swap on a global call.',
      meta: 'Search and hear',
    },
    {
      href: '/spotlight/studio/exam',
      icon: 'trophy',
      title: 'Final show',
      body: `${EXAM_QUESTIONS} questions from every act: lesson checks, predictions and stage moments.`,
      meta: summary.examPassed
        ? 'Passed'
        : `Pass at ${Math.round(EXAM_PASS_RATIO * 100)}% · +${EXAM_XP} XP`,
    },
  ];

  return (
    <AppShell {...shell}>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-8 md:py-8">
        <PageHeading eyebrow="Spotlight" title="Studio">
          Practice rooms for your daily 20 minutes. Use them as often as you like. Each room gives a
          one-time win of +{STUDIO_WIN_XP} XP, and every minute here counts toward your streak.
        </PageHeading>

        <section aria-labelledby="rooms-heading" className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-3">
            <h2 id="rooms-heading" className="text-title">
              Practice rooms
            </h2>
            <span className="border-line bg-surface rounded-pill text-small shrink-0 border px-2.5 py-0.5 font-semibold">
              {summary.studioWins} of {summary.studioTotal} wins
            </span>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROOMS.map((room) => {
              const won = progress.done[studioWinId(room.win.id)] !== undefined;
              const act = getAct(room.act);
              return (
                <li key={room.id}>
                  <Link
                    href={roomHref(room.id)}
                    className={cn(
                      'bg-surface border-line rounded-card shadow-card hover:shadow-raised flex h-full flex-col gap-3 border border-t-4 p-5 transition-shadow',
                      act === undefined ? 'border-t-line' : hueStyle(act.hue).edge,
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="bg-sunken rounded-input inline-grid size-10 place-items-center">
                        <Icon name={ROOM_ICON[room.id] ?? 'mic'} className="size-5" />
                      </span>
                      {won && (
                        <span className="bg-easy-soft text-easy border-easy-bar rounded-pill text-small border px-2.5 py-0.5 font-semibold">
                          Won
                        </span>
                      )}
                    </span>
                    <span className="text-heading">{room.title}</span>
                    <span className="text-small text-ink-soft line-clamp-3">{room.blurb}</span>
                    <span className="text-micro text-ink-faint mt-auto">
                      {act === undefined ? '' : `${actCode(act)} · ${act.title}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="drills-heading" className="flex flex-col gap-4">
          <h2 id="drills-heading" className="text-title">
            Drills
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
        </section>

        <section aria-labelledby="stage-heading" className="flex flex-col gap-4">
          <h2 id="stage-heading" className="text-title">
            Stage drills
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ACTS.filter((act) => hasDrill(act.slug)).map((act) => {
              const stats = actProgress(act, progress.done);
              const open = stats.drillOpen || stats.drillPassed;
              const left = stats.lessonsTotal - stats.lessonsDone;
              return (
                <li key={act.slug}>
                  <Link
                    href={`${actHref(act.slug)}/drill`}
                    className={cn(
                      'rounded-card flex h-full flex-col gap-1 border border-l-4 p-4',
                      hueStyle(act.hue).rail,
                      open ? 'bg-surface border-line shadow-card' : 'bg-sunken border-line',
                    )}
                  >
                    <span className="eyebrow text-ink-faint">
                      {actCode(act)} · {incidentsFor(act.slug).length} moments
                    </span>
                    <span className="text-body font-semibold">{act.title}</span>
                    <span className="text-small text-ink-soft">
                      {stats.drillPassed
                        ? 'Passed'
                        : open
                          ? `Open · +${DRILL_XP} XP`
                          : `Locked · ${left} ${left === 1 ? 'lesson' : 'lessons'} to go`}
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
