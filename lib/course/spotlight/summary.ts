/**
 * One Spotlight learner's numbers, derived once per page: XP and rank,
 * streaks, today's XP toward the daily goal, lessons, missions and drills
 * done, the progress through the season and recent activity. Pure, like
 * `lib/course/gcp/summary.ts` for the GCP course.
 */

import {
  activityGrid,
  bestStreak,
  type ProgressRecord,
  streak,
  xpOnDay,
} from '@/lib/course/progress';
import {
  actCode,
  actProgress,
  ACTS,
  allLessons,
  CARDS,
  DAILY_XP_GOAL,
  DOJO,
  drillId,
  EXAM_PASS_ID,
  getAct,
  getLesson,
  hasDrill,
  lessonHref,
  lessonId,
  missionId,
  type Rank,
  rankFor,
  ROOMS,
  seasonProgress,
  spotlightTotalXp,
  spotlightXpForItem,
} from '@/lib/course/spotlight/catalog';
import { roomHref } from '@/lib/course/spotlight/rooms';
import { CALENDAR_WEEKS } from '@/lib/course/summary';

export interface SpotlightRecentItem {
  id: string;
  title: string;
  href: string;
  day: string;
  xp: number;
}

export interface SpotlightSummary {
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
  actsCleared: number;
  actsTotal: number;
  cardsKnown: number;
  cardsTotal: number;
  dojoSolved: number;
  dojoTotal: number;
  studioWins: number;
  studioTotal: number;
  examPassed: boolean;
  /** 0 to 1: the mean progress of the acts. */
  season: number;
  activeDays: number;
  recent: SpotlightRecentItem[];
}

/** The title and link for an item id, or undefined for ids not worth listing. */
function describe(id: string): { title: string; href: string } | undefined {
  const [kind, first, second] = id.split(':');
  if (first === undefined) return undefined;
  if (kind === 'lesson' && second !== undefined) {
    const ref = getLesson(first, second);
    return ref && { title: ref.lesson.title, href: lessonHref(first, second) };
  }
  const act = getAct(first);
  if (kind === 'mission' && act !== undefined) {
    return {
      title: `Mission done: ${act.mission.title}`,
      href: `/spotlight/acts/${first}/mission`,
    };
  }
  if (kind === 'drill' && act !== undefined) {
    return { title: `Stage drill passed: ${actCode(act)}`, href: `/spotlight/acts/${first}/drill` };
  }
  if (kind === 'studio') {
    const room = ROOMS.find((item) => item.win.id === first);
    return room && { title: `Studio win: ${room.title}`, href: roomHref(room.id) };
  }
  if (id === EXAM_PASS_ID) return { title: 'Final exam passed', href: '/spotlight/studio/exam' };
  return undefined;
}

export function summarizeSpotlight(
  record: ProgressRecord,
  today: string,
  recentCount = 4,
): SpotlightSummary {
  const xp = spotlightTotalXp(record.done);
  const rank = rankFor(xp);
  const rankRatio = rank.to === null ? 1 : (xp - rank.from) / (rank.to - rank.from);
  const grid = activityGrid(record.days, today, CALENDAR_WEEKS).flat();
  const ids = Object.keys(record.done).filter((id) => spotlightXpForItem(id) > 0);

  const recent = Object.entries(record.done)
    .sort(([idA, dayA], [idB, dayB]) => dayB.localeCompare(dayA) || idA.localeCompare(idB))
    .flatMap(([id, day]) => {
      const item = describe(id);
      return item === undefined ? [] : [{ id, day, xp: spotlightXpForItem(id), ...item }];
    })
    .slice(0, recentCount);

  return {
    xp,
    rank,
    rankRatio,
    streak: streak(record.days, today),
    bestStreak: bestStreak(record.days),
    xpToday: xpOnDay(record, today, spotlightXpForItem),
    dailyGoal: DAILY_XP_GOAL,
    lessonsDone: allLessons().filter(
      (ref) => record.done[lessonId(ref.act.slug, ref.lesson.slug)] !== undefined,
    ).length,
    lessonsTotal: allLessons().length,
    missionsDone: ACTS.filter((act) => record.done[missionId(act.slug)] !== undefined).length,
    drillsPassed: ACTS.filter((act) => record.done[drillId(act.slug)] !== undefined).length,
    drillsTotal: ACTS.filter((act) => hasDrill(act.slug)).length,
    actsCleared: ACTS.filter((act) => actProgress(act, record.done).cleared).length,
    actsTotal: ACTS.length,
    cardsKnown: ids.filter((id) => id.startsWith('card:')).length,
    cardsTotal: CARDS.length,
    dojoSolved: ids.filter((id) => id.startsWith('dojo:')).length,
    dojoTotal: DOJO.length,
    studioWins: ids.filter((id) => id.startsWith('studio:')).length,
    studioTotal: ROOMS.length,
    examPassed: record.done[EXAM_PASS_ID] !== undefined,
    season: seasonProgress(record.done),
    activeDays: grid.filter((cell) => cell.count > 0).length,
    recent,
  };
}
