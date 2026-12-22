import Link from 'next/link';

import { ProgressRing } from '@/components/course/ProgressRing';
import { StudyCalendar } from '@/components/course/StudyCalendar';
import { Icon, type IconName } from '@/components/layout/Icon';
import { buttonStyles } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import {
  CARD_XP,
  EXAM_QUESTIONS,
  EXAM_XP,
  lessonHref,
  lessonXp,
  nextLesson,
  stationCode,
  stationProgress,
  STATIONS,
} from '@/lib/course/agents/catalog';
import type { AgentsSummary } from '@/lib/course/agents/summary';
import { hueStyle } from '@/lib/course/hue';
import type { ProgressRecord } from '@/lib/course/progress';
import { CALENDAR_WEEKS } from '@/lib/course/summary';
import { cn } from '@/lib/utils';

import { StationCard } from './StationCard';

export interface AgentsDashboardProps {
  name: string;
  progress: ProgressRecord;
  summary: AgentsSummary;
  today: string;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function HeroStat({
  icon,
  tile,
  value,
  label,
}: {
  icon: IconName;
  tile: string;
  value: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn('rounded-input inline-grid size-9 shrink-0 place-items-center', tile)}>
        <Icon name={icon} filled={icon === 'flame' || icon === 'trophy'} className="size-4" />
      </span>
      <span className="flex flex-col">
        <span className="text-heading font-semibold">{value}</span>
        <span className="text-small text-on-night-soft">{label}</span>
      </span>
    </div>
  );
}

/**
 * The ADK course home: rank, today's XP goal and streak in the hero,
 * the next lesson one tap away, the progress of each station, the line, and the
 * drills. Every number comes from the tracker of this course only.
 */
export function AgentsDashboard({ name, progress, summary, today }: AgentsDashboardProps) {
  const next = nextLesson(progress.done);
  const firstName = name.split(' ')[0] ?? name;
  const goalRatio = Math.min(summary.xpToday / summary.dailyGoal, 1);
  const continueHref =
    next === undefined ? '/agents/practice/exam' : lessonHref(next.station.slug, next.lesson.slug);
  const continueLabel =
    next === undefined ? 'Sit the final exam' : `Carry on: ${next.lesson.title}`;
  const nextStation = STATIONS.find((station) => !stationProgress(station, progress.done).cleared);

  const stats = [
    {
      icon: 'flame',
      tile: 'bg-gold-deep/20 text-gold-deep',
      value: plural(summary.streak, 'day'),
      label: 'Streak',
    },
    {
      icon: 'trophy',
      tile: 'bg-gold/20 text-gold',
      value: `${summary.stationsCleared} / ${summary.stationsTotal}`,
      label: 'Stations cleared',
    },
    {
      icon: 'check',
      tile: 'bg-easy-bar/20 text-easy-bar',
      value: `${summary.lessonsDone} / ${summary.lessonsTotal}`,
      label: 'Lessons',
    },
    {
      icon: 'star',
      tile: 'bg-gold/20 text-gold',
      value: `${summary.xp}`,
      label: summary.rank.to === null ? 'XP' : `of ${summary.rank.to} XP`,
    },
  ] as const;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 md:gap-6 md:px-8 md:py-6">
      <section
        aria-labelledby="greeting"
        className="bg-night-glow rounded-sheet text-on-night shadow-raised relative overflow-hidden p-6 md:p-8"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-3">
            <span className="border-night-line bg-night-raised rounded-pill text-small inline-flex w-fit items-center gap-2 border px-3 py-1 font-semibold">
              <span aria-hidden="true" className="bg-gold-deep size-1.5 rounded-full" />
              Rank {summary.rank.number} · {summary.rank.title}
            </span>
            <h1 id="greeting" className="font-poster text-display">
              Hi, {firstName}
            </h1>
            <p className="text-body text-on-night-soft max-w-md">
              {next !== undefined
                ? `Next: ${stationCode(next.station)}, ${next.station.title}. ${next.station.tag}.`
                : 'Every lesson is done. Finish the missions and the drills, then pass the final exam.'}
            </p>
          </div>
          {/* cn() does not merge classes, so the ring hides through its wrapper. */}
          <div className="hidden shrink-0 md:block">
            <ProgressRing
              ratio={goalRatio}
              label="Today's XP goal"
              size={104}
              thickness={10}
              tone="gold"
              surface="night"
            >
              <span className="flex flex-col items-center gap-0.5">
                <span className="text-title">{summary.xpToday}</span>
                <span className="text-micro text-on-night-soft">of {summary.dailyGoal} today</span>
              </span>
            </ProgressRing>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-4 md:hidden">
          <ProgressRing
            ratio={goalRatio}
            label="Today's XP goal"
            size={76}
            thickness={8}
            tone="gold"
            surface="night"
          >
            <span className="text-body font-semibold">{summary.xpToday}</span>
          </ProgressRing>
          <div className="flex flex-col gap-1">
            <p className="text-body font-semibold">
              {summary.xpToday} of {summary.dailyGoal} XP today
            </p>
            <p className="text-small text-on-night-soft">
              {goalRatio >= 1
                ? 'Daily goal met. Service!'
                : `${summary.dailyGoal - summary.xpToday} XP to today's goal`}
            </p>
          </div>
        </div>

        <dl className="border-night-line mt-6 grid grid-cols-2 gap-4 border-t pt-5 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <HeroStat icon={stat.icon} tile={stat.tile} value={stat.value} label={stat.label} />
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href={continueHref} className={buttonStyles({ className: 'w-full sm:w-auto' })}>
            <span className="truncate">{continueLabel}</span>
            {next !== undefined && <span className="shrink-0">· +{lessonXp(next.lesson)} XP</span>}
          </Link>
          <Link
            href="/agents/practice"
            className={buttonStyles({ variant: 'night', className: 'w-full sm:w-auto' })}
          >
            Open the drills
          </Link>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2 md:gap-6">
        <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-5 border p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="eyebrow text-ink-faint">The kitchen</p>
              <h2 className="text-heading">Progress by station</h2>
            </div>
            <span className="border-line bg-surface rounded-pill text-small shrink-0 border px-2.5 py-0.5 font-semibold">
              {Math.round(summary.course * 100)}% overall
            </span>
          </div>
          <ul className="flex flex-col gap-2.5">
            {STATIONS.map((station) => {
              const ratio = stationProgress(station, progress.done).ratio;
              return (
                <li key={station.slug} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={cn('size-2.5 shrink-0 rounded-full', hueStyle(station.hue).fill)}
                  />
                  <span className="text-small w-28 shrink-0 truncate font-semibold sm:w-36">
                    {station.title}
                  </span>
                  <span className="bg-sunken rounded-pill relative h-1.5 flex-1 overflow-hidden">
                    <span
                      className={cn(
                        'rounded-pill absolute inset-y-0 left-0',
                        hueStyle(station.hue).fill,
                      )}
                      style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 4 : 0)}%` }}
                    />
                  </span>
                  <span className="text-small text-ink-soft w-10 shrink-0 text-right font-mono">
                    {Math.round(ratio * 100)}%
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-small text-ink-faint">
            A station counts its lessons, its mission and its incident drill.
          </p>
        </section>

        <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-5 border p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="eyebrow text-ink-faint">Consistency</p>
              <h2 className="text-heading">Study calendar</h2>
            </div>
            <span className="border-line bg-surface rounded-pill text-small shrink-0 border px-2.5 py-0.5 font-semibold">
              best {plural(summary.bestStreak, 'day')}
            </span>
          </div>
          <StudyCalendar days={progress.days} today={today} weeks={CALENDAR_WEEKS} />
          <Progress
            label={
              summary.rank.to === null ? 'Top rank reached' : `To rank ${summary.rank.number + 1}`
            }
            value={summary.rankRatio * 100}
            valueText={
              summary.rank.to === null
                ? `${summary.xp} XP`
                : `${summary.xp} / ${summary.rank.to} XP`
            }
          />
        </section>
      </div>

      <section aria-labelledby="route-heading" className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="eyebrow text-ink-faint">The line</p>
            <h2 id="route-heading" className="text-title">
              {STATIONS.length} stations, one agent
            </h2>
          </div>
          <Link
            href="/agents/stations"
            className="text-small text-brand-deep inline-flex min-h-11 items-center font-semibold hover:underline"
          >
            All stations →
          </Link>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STATIONS.map((station) => (
            <li key={station.slug}>
              <StationCard
                station={station}
                done={progress.done}
                next={station.slug === nextStation?.slug}
              />
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="drills-heading"
        className="bg-night-soft rounded-sheet text-on-night flex flex-col gap-5 p-6 md:p-7"
      >
        <div className="flex flex-col gap-1">
          <p className="eyebrow text-on-night-soft">Practice</p>
          <h2 id="drills-heading" className="text-title">
            Drills
          </h2>
        </div>
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: '/agents/practice/dojo',
              title: 'CLI dojo',
              detail: `${summary.dojoSolved} of ${summary.dojoTotal} commands typed from memory`,
            },
            {
              href: '/agents/practice/sprint',
              title: 'Pick the tool',
              detail: '60 seconds: match each situation to its ADK piece',
            },
            {
              href: '/agents/practice/flashcards',
              title: 'Flashcards',
              detail: `${summary.cardsKnown} of ${summary.cardsTotal} known · +${CARD_XP} XP each`,
            },
            {
              href: '/agents/practice/exam',
              title: 'Final exam',
              detail: summary.examPassed
                ? 'Passed · replay any time'
                : `${EXAM_QUESTIONS} questions · +${EXAM_XP} XP for a pass`,
            },
          ].map((drill) => (
            <li key={drill.href}>
              <Link
                href={drill.href}
                className="border-night-line bg-night-raised/60 hover:border-on-night-soft rounded-card flex h-full flex-col gap-1 border p-5 transition-colors"
              >
                <span className="text-heading">{drill.title}</span>
                <span className="text-small text-on-night-soft">{drill.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
