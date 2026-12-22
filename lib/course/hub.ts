/**
 * The numbers the course hub shows for each course a learner joined: XP, the
 * level line, the streak, how far through the course they are, and the next
 * step. Pure: derived from the learner record and each catalogue.
 */

import {
  courseProgress as agentsProgress,
  lessonHref as agentsLessonHref,
  lessonXp as agentsLessonXp,
  nextLesson as nextAgentsLesson,
  stationCode,
} from '@/lib/course/agents/catalog';
import { summarizeAgents } from '@/lib/course/agents/summary';
import { isKnownItem, nextLesson, PROBLEMS, TRACKS } from '@/lib/course/catalog';
import { type CourseSlug } from '@/lib/course/courses';
import {
  lessonHref,
  lessonXp,
  nextLesson as nextK8sLesson,
  portCode,
  voyageProgress,
} from '@/lib/course/k8s/catalog';
import { summarizeK8s } from '@/lib/course/k8s/summary';
import { stationXp } from '@/lib/course/metro';
import { metroCourse } from '@/lib/course/metro-courses';
import { summarizeMetro } from '@/lib/course/metro-summary';
import { courseRecord, type LearnerRecord, LESSON_XP } from '@/lib/course/progress';
import {
  actCode,
  lessonHref as spotlightLessonHref,
  lessonXp as spotlightLessonXp,
  nextLesson as nextSpotlightLesson,
  seasonProgress,
} from '@/lib/course/spotlight/catalog';
import { summarizeSpotlight } from '@/lib/course/spotlight/summary';
import { summarize } from '@/lib/course/summary';

export interface HubCourseStats {
  course: CourseSlug;
  xp: number;
  levelLine: string;
  streak: number;
  /** 0 to 1. */
  ratio: number;
  /** What `ratio` measures, for the ring's label. */
  ratioLabel: string;
  /** One line on the next step. */
  nextLabel: string;
  nextHref: string;
  /** XP the next step is worth, or null when the course is finished. */
  nextXp: number | null;
}

export function hubStats(record: LearnerRecord, course: CourseSlug, today: string): HubCourseStats {
  const progress = courseRecord(record, course);
  const metro = metroCourse(course);
  if (metro !== undefined) {
    const summary = summarizeMetro(metro, progress, today);
    const next = metro.nextStation(progress.done);
    return {
      course,
      xp: summary.xp,
      levelLine: `Rank ${summary.rank.number} · ${summary.rank.title}`,
      streak: summary.streak,
      ratio: metro.examReadiness(progress.done),
      ratioLabel: 'Exam readiness',
      nextLabel:
        next === undefined
          ? 'Sit the mock exam'
          : `Station ${next.station.code}: ${next.station.title}`,
      nextHref:
        next === undefined
          ? `${metro.base}/practice/mock`
          : metro.stationHref(next.line.slug, next.station.slug),
      nextXp: next === undefined ? null : stationXp(next.station),
    };
  }
  if (course === 'k8s') {
    const summary = summarizeK8s(progress, today);
    const next = nextK8sLesson(progress.done);
    return {
      course,
      xp: summary.xp,
      levelLine: `Rank ${summary.rank.number} · ${summary.rank.title}`,
      streak: summary.streak,
      ratio: voyageProgress(progress.done),
      ratioLabel: 'Voyage progress',
      nextLabel:
        next === undefined ? 'Sit the final exam' : `${portCode(next.port)}: ${next.lesson.title}`,
      nextHref:
        next === undefined ? '/k8s/practice/exam' : lessonHref(next.port.slug, next.lesson.slug),
      nextXp: next === undefined ? null : lessonXp(next.lesson),
    };
  }
  if (course === 'spotlight') {
    const summary = summarizeSpotlight(progress, today);
    const next = nextSpotlightLesson(progress.done);
    return {
      course,
      xp: summary.xp,
      levelLine: `Rank ${summary.rank.number} · ${summary.rank.title}`,
      streak: summary.streak,
      ratio: seasonProgress(progress.done),
      ratioLabel: 'Season progress',
      nextLabel:
        next === undefined ? 'Take the final show' : `${actCode(next.act)}: ${next.lesson.title}`,
      nextHref:
        next === undefined
          ? '/spotlight/studio/exam'
          : spotlightLessonHref(next.act.slug, next.lesson.slug),
      nextXp: next === undefined ? null : spotlightLessonXp(next.lesson),
    };
  }
  if (course === 'agents') {
    const summary = summarizeAgents(progress, today);
    const next = nextAgentsLesson(progress.done);
    return {
      course,
      xp: summary.xp,
      levelLine: `Rank ${summary.rank.number} · ${summary.rank.title}`,
      streak: summary.streak,
      ratio: agentsProgress(progress.done),
      ratioLabel: 'Kitchen progress',
      nextLabel:
        next === undefined
          ? 'Sit the final exam'
          : `${stationCode(next.station)}: ${next.lesson.title}`,
      nextHref:
        next === undefined
          ? '/agents/practice/exam'
          : agentsLessonHref(next.station.slug, next.lesson.slug),
      nextXp: next === undefined ? null : agentsLessonXp(next.lesson),
    };
  }
  const summary = summarize(progress, today);
  const next = nextLesson(progress.done);
  const items = TRACKS.reduce((sum, track) => sum + track.lessons.length, 0) + PROBLEMS.length;
  return {
    course,
    xp: summary.xp,
    levelLine: `Level ${summary.level.number} · ${summary.level.title}`,
    streak: summary.streak,
    ratio: items === 0 ? 0 : Object.keys(progress.done).filter(isKnownItem).length / items,
    ratioLabel: 'Course progress',
    nextLabel: next === undefined ? 'Practise the problems' : `Next lesson: ${next.lesson.title}`,
    nextHref:
      next === undefined ? '/de/problems' : `/de/tracks/${next.track.slug}/${next.lesson.slug}`,
    nextXp: next === undefined ? null : LESSON_XP,
  };
}
