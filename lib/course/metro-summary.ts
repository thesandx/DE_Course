/**
 * One metro learner's numbers, derived once per page: XP and rank, streaks,
 * today's XP toward the daily goal, stations and bosses done, readiness and
 * recent activity. Pure, like `lib/course/summary.ts` for the DE course.
 * Both metro courses (`lib/course/metro.ts`) use it.
 */

import {
  bossId,
  DAILY_XP_GOAL,
  type MetroCourse,
  MOCK_PASS_ID,
  type Rank,
  stationId,
} from '@/lib/course/metro';
import {
  activityGrid,
  bestStreak,
  type ProgressRecord,
  streak,
  xpOnDay,
} from '@/lib/course/progress';
import { CALENDAR_WEEKS } from '@/lib/course/summary';

export interface MetroRecentItem {
  id: string;
  title: string;
  href: string;
  day: string;
  xp: number;
}

export interface MetroSummary {
  xp: number;
  rank: Rank;
  /** 0 to 1: progress from this rank to the next. 1 at the top rank. */
  rankRatio: number;
  streak: number;
  bestStreak: number;
  xpToday: number;
  dailyGoal: number;
  stationsDone: number;
  stationsTotal: number;
  bossesBeaten: number;
  linesTotal: number;
  cardsKnown: number;
  cardsTotal: number;
  mockPassed: boolean;
  labsDone: number;
  labsTotal: number;
  /** 0 to 1, weighted by each section's share of the exam. */
  readiness: number;
  activeDays: number;
  recent: MetroRecentItem[];
}

/** The title and link for an item id, or undefined for ids not worth listing. */
function describe(course: MetroCourse, id: string): { title: string; href: string } | undefined {
  const extra = course.extraItem?.(id);
  if (extra !== undefined) return { title: extra.title, href: extra.href };
  const [kind, first] = id.split(':');
  if (kind === 'station' && first !== undefined) {
    const ref = course.allStations().find((item) => item.station.slug === first);
    return ref && { title: ref.station.title, href: course.stationHref(ref.line.slug, first) };
  }
  if (kind === 'boss' && first !== undefined) {
    const line = course.getLine(first);
    return line && { title: `Boss beaten: ${line.boss.title}`, href: course.bossHref(first) };
  }
  if (kind === 'lab' && first !== undefined) {
    const lab = course.getLab(first);
    return lab && { title: `Lab done: ${lab.title}`, href: course.labHref(first) };
  }
  if (id === MOCK_PASS_ID)
    return { title: 'Mock exam passed', href: `${course.base}/practice/mock` };
  return undefined;
}

export function summarizeMetro(
  course: MetroCourse,
  record: ProgressRecord,
  today: string,
  recentCount = 4,
): MetroSummary {
  const xp = course.totalXp(record.done);
  const rank = course.rankFor(xp);
  const rankRatio = rank.to === null ? 1 : (xp - rank.from) / (rank.to - rank.from);
  const grid = activityGrid(record.days, today, CALENDAR_WEEKS).flat();
  const ids = Object.keys(record.done);
  const stations = course.allStations();
  const labs = course.labProgress(record.done);

  const recent = Object.entries(record.done)
    .sort(([idA, dayA], [idB, dayB]) => dayB.localeCompare(dayA) || idA.localeCompare(idB))
    .flatMap(([id, day]) => {
      const item = describe(course, id);
      return item === undefined ? [] : [{ id, day, xp: course.xpForItem(id), ...item }];
    })
    .slice(0, recentCount);

  return {
    xp,
    rank,
    rankRatio,
    streak: streak(record.days, today),
    bestStreak: bestStreak(record.days),
    xpToday: xpOnDay(record, today, course.xpForItem),
    dailyGoal: DAILY_XP_GOAL,
    stationsDone: stations.filter((ref) => record.done[stationId(ref.station.slug)] !== undefined)
      .length,
    stationsTotal: stations.length,
    bossesBeaten: course.lines.filter((line) => record.done[bossId(line.slug)] !== undefined)
      .length,
    linesTotal: course.lines.length,
    cardsKnown: ids.filter((id) => id.startsWith('card:') && course.xpForItem(id) > 0).length,
    cardsTotal: course.cards.length,
    mockPassed: record.done[MOCK_PASS_ID] !== undefined,
    labsDone: labs.done,
    labsTotal: labs.total,
    readiness: course.examReadiness(record.done),
    activeDays: grid.filter((cell) => cell.count > 0).length,
    recent,
  };
}
