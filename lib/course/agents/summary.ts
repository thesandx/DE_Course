/**
 * One learner's numbers in the course on AI agents, derived once per page: XP and rank,
 * streaks, today's XP toward the daily goal, lessons, missions and drills
 * done, the progress through the course and recent activity. Pure, like
 * `lib/course/gcp/summary.ts` for the GCP course.
 */

import {
  agentsTotalXp,
  agentsXpForItem,
  allLessons,
  CARDS,
  courseProgress,
  DAILY_XP_GOAL,
  DOJO,
  drillId,
  EXAM_PASS_ID,
  getLesson,
  getStation,
  hasDrill,
  lessonHref,
  lessonId,
  missionId,
  type Rank,
  rankFor,
  stationCode,
  stationProgress,
  STATIONS,
} from '@/lib/course/agents/catalog';
import {
  activityGrid,
  bestStreak,
  type ProgressRecord,
  streak,
  xpOnDay,
} from '@/lib/course/progress';
import { CALENDAR_WEEKS } from '@/lib/course/summary';

export interface AgentsRecentItem {
  id: string;
  title: string;
  href: string;
  day: string;
  xp: number;
}

export interface AgentsSummary {
  xp: number;
  rank: Rank;
  /** 0 to 1: progress from this rank to the next. 1 at the top rank. */
  rankRatio: number;
  streak: number;
  bestStreak: number;
  xpToday: number;
  dailyGoal: number;
  lessonsDone: number;
  lessonsTotal: number;
  missionsDone: number;
  drillsPassed: number;
  drillsTotal: number;
  stationsCleared: number;
  stationsTotal: number;
  cardsKnown: number;
  cardsTotal: number;
  dojoSolved: number;
  dojoTotal: number;
  examPassed: boolean;
  /** 0 to 1: the mean progress of the stations. */
  course: number;
  activeDays: number;
  recent: AgentsRecentItem[];
}

/** The title and link for an item id, or undefined for ids not worth listing. */
function describe(id: string): { title: string; href: string } | undefined {
  const [kind, first, second] = id.split(':');
  if (first === undefined) return undefined;
  if (kind === 'lesson' && second !== undefined) {
    const ref = getLesson(first, second);
    return ref && { title: ref.lesson.title, href: lessonHref(first, second) };
  }
  const station = getStation(first);
  if (kind === 'mission' && station !== undefined) {
    return {
      title: `Mission done: ${station.mission.title}`,
      href: `/agents/stations/${first}/mission`,
    };
  }
  if (kind === 'drill' && station !== undefined) {
    return {
      title: `Incident drill passed: ${stationCode(station)}`,
      href: `/agents/stations/${first}/drill`,
    };
  }
  if (id === EXAM_PASS_ID) return { title: 'Final exam passed', href: '/agents/practice/exam' };
  return undefined;
}

export function summarizeAgents(
  record: ProgressRecord,
  today: string,
  recentCount = 4,
): AgentsSummary {
  const xp = agentsTotalXp(record.done);
  const rank = rankFor(xp);
  const rankRatio = rank.to === null ? 1 : (xp - rank.from) / (rank.to - rank.from);
  const grid = activityGrid(record.days, today, CALENDAR_WEEKS).flat();
  const ids = Object.keys(record.done).filter((id) => agentsXpForItem(id) > 0);

  const recent = Object.entries(record.done)
    .sort(([idA, dayA], [idB, dayB]) => dayB.localeCompare(dayA) || idA.localeCompare(idB))
    .flatMap(([id, day]) => {
      const item = describe(id);
      return item === undefined ? [] : [{ id, day, xp: agentsXpForItem(id), ...item }];
    })
    .slice(0, recentCount);

  return {
    xp,
    rank,
    rankRatio,
    streak: streak(record.days, today),
    bestStreak: bestStreak(record.days),
    xpToday: xpOnDay(record, today, agentsXpForItem),
    dailyGoal: DAILY_XP_GOAL,
    lessonsDone: allLessons().filter(
      (ref) => record.done[lessonId(ref.station.slug, ref.lesson.slug)] !== undefined,
    ).length,
    lessonsTotal: allLessons().length,
    missionsDone: STATIONS.filter((station) => record.done[missionId(station.slug)] !== undefined)
      .length,
    drillsPassed: STATIONS.filter((station) => record.done[drillId(station.slug)] !== undefined)
      .length,
    drillsTotal: STATIONS.filter((station) => hasDrill(station.slug)).length,
    stationsCleared: STATIONS.filter((station) => stationProgress(station, record.done).cleared)
      .length,
    stationsTotal: STATIONS.length,
    cardsKnown: ids.filter((id) => id.startsWith('card:')).length,
    cardsTotal: CARDS.length,
    dojoSolved: ids.filter((id) => id.startsWith('dojo:')).length,
    dojoTotal: DOJO.length,
    examPassed: record.done[EXAM_PASS_ID] !== undefined,
    course: courseProgress(record.done),
    activeDays: grid.filter((cell) => cell.count > 0).length,
    recent,
  };
}
