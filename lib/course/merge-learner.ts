import type { CourseSlug } from '@/lib/course/courses';
import {
  type DayMap,
  type DoneMap,
  type LearnerRecord,
  MAX_DAYS_KEPT,
  type ProgressRecord,
} from '@/lib/course/progress';
import { MAX_SECONDS_PER_DAY } from '@/lib/course/study-time';

/**
 * Copies one learner's record into another's, for moving a phone number
 * between accounts (ADR-0027). Pure, so the rules are tested without Firestore.
 *
 * - A course joined in either is joined, from the earlier day.
 * - An item finished in either is finished, on the earlier day.
 * - Daily activity and study time add up, because both accounts studied.
 *   Study time stops at 24 hours a day.
 * - Only the newest `MAX_DAYS_KEPT` days stay, as on every write.
 * - The caller's Pip models stay; the other account's are used only when the
 *   caller has none.
 *
 * Nothing is taken away from `into`, so a merge can never lose progress.
 */
export function mergeLearnerRecords(into: LearnerRecord, from: LearnerRecord): LearnerRecord {
  const enrolled: Partial<Record<CourseSlug, string>> = { ...into.enrolled };
  for (const [slug, day] of entries(from.enrolled)) {
    enrolled[slug] = earlier(enrolled[slug], day);
  }

  const courses: Partial<Record<CourseSlug, ProgressRecord>> = { ...into.courses };
  for (const [slug, tracker] of entries(from.courses)) {
    const mine = courses[slug];
    courses[slug] = mine === undefined ? tracker : mergeTrackers(mine, tracker);
    // A course with progress is always a joined course.
    const firstDay = Object.values(tracker.done).sort()[0];
    if (enrolled[slug] === undefined && firstDay !== undefined) enrolled[slug] = firstDay;
  }

  // The caller's own Pip models stay; the other account's are a fallback.
  const pipModels = into.pipModels ?? from.pipModels;
  const merged: LearnerRecord = {
    enrolled,
    courses,
    ...(pipModels !== undefined && { pipModels }),
  };
  if (into.studyTime === undefined && from.studyTime === undefined) return merged;
  return {
    ...merged,
    studyTime: newestDays(addDays(into.studyTime ?? {}, from.studyTime ?? {}, MAX_SECONDS_PER_DAY)),
  };
}

function mergeTrackers(a: ProgressRecord, b: ProgressRecord): ProgressRecord {
  const done: Record<string, string> = { ...a.done };
  for (const [id, day] of Object.entries(b.done as DoneMap)) done[id] = earlier(done[id], day);
  return { done, days: newestDays(addDays(a.days, b.days, Number.POSITIVE_INFINITY)) };
}

function addDays(a: DayMap, b: DayMap, cap: number): Record<string, number> {
  const sum: Record<string, number> = { ...a };
  for (const [day, value] of Object.entries(b)) sum[day] = Math.min(cap, (sum[day] ?? 0) + value);
  return sum;
}

function newestDays(days: Record<string, number>): Record<string, number> {
  const kept: Record<string, number> = {};
  for (const day of Object.keys(days).sort().slice(-MAX_DAYS_KEPT)) kept[day] = days[day] ?? 0;
  return kept;
}

function earlier(a: string | undefined, b: string): string {
  return a === undefined || b < a ? b : a;
}

function entries<V>(record: Readonly<Partial<Record<CourseSlug, V>>>): Array<[CourseSlug, V]> {
  return (Object.entries(record) as Array<[CourseSlug, V | undefined]>).filter(
    (entry): entry is [CourseSlug, V] => entry[1] !== undefined,
  );
}
