/**
 * The Spotlight course catalogue: the acts and their lessons, the stage
 * incidents, the flashcards, the phrase sprint, the rewrite dojo, the studio
 * wins, and the game rules (item ids, XP, ranks, progress). Pure data and
 * pure functions, like `lib/course/k8s/catalog.ts` for the Kubernetes course.
 *
 * The order of `ACTS` is the season and the study order.
 */

import type { DoneMap } from '@/lib/course/progress';
import { act as boardroom } from '@/lib/course/spotlight/acts/boardroom';
import { act as greenroom } from '@/lib/course/spotlight/acts/greenroom';
import { act as host } from '@/lib/course/spotlight/acts/host';
import { act as keynote } from '@/lib/course/spotlight/acts/keynote';
import { act as plain } from '@/lib/course/spotlight/acts/plain';
import { act as story } from '@/lib/course/spotlight/acts/story';
import { act as structure } from '@/lib/course/spotlight/acts/structure';
import { act as voice } from '@/lib/course/spotlight/acts/voice';
import { CARDS } from '@/lib/course/spotlight/cards';
import { DOJO } from '@/lib/course/spotlight/dojo';
import { INCIDENTS } from '@/lib/course/spotlight/incidents';
import { PHRASE_GROUPS, PHRASE_SWAPS } from '@/lib/course/spotlight/phrases';
import { ROOMS, STUDIO_WIN_XP } from '@/lib/course/spotlight/rooms';
import { SPRINT } from '@/lib/course/spotlight/sprint';
import type { BankQuestion } from '@/types/gcp';
import type {
  SpotlightAct,
  SpotlightCard,
  SpotlightLesson,
  StageIncident,
} from '@/types/spotlight';

export const ACTS: readonly SpotlightAct[] = [
  greenroom,
  plain,
  voice,
  structure,
  story,
  boardroom,
  host,
  keynote,
];

export { CARDS, DOJO, INCIDENTS, PHRASE_GROUPS, PHRASE_SWAPS, ROOMS, SPRINT };

// ── Item ids ────────────────────────────────────────────────────────────────
// Progress records store these ids. Do not rename a slug after release, do
// not reorder CARDS inside an act, and add new dojo tasks at the end.

export function lessonId(act: string, lesson: string): string {
  return `lesson:${act}:${lesson}`;
}

export function missionId(act: string): string {
  return `mission:${act}`;
}

export function drillId(act: string): string {
  return `drill:${act}`;
}

export function cardId(act: string, index: number): string {
  return `card:${act}:${index}`;
}

export function dojoId(index: number): string {
  return `dojo:${index}`;
}

/** Sprint milestones: reach this many correct answers in one 60-second run. */
export const SPRINT_TARGETS = [10, 20] as const;

export function sprintId(target: number): string {
  return `sprint:${target}`;
}

export const EXAM_PASS_ID = 'exam:pass';

// ── Game rules ──────────────────────────────────────────────────────────────

/** A lesson is worth a base amount plus a share per check. */
export const LESSON_BASE_XP = 30;
export const CHECK_XP = 10;
export const MISSION_XP = 60;
export const DRILL_XP = 100;
export const CARD_XP = 2;
export const DOJO_XP = 5;
export { STUDIO_WIN_XP };
export const SPRINT_XP: Readonly<Record<number, number>> = { 10: 25, 20: 50 };
export const EXAM_XP = 250;

/** An act drill passes at this share of correct answers. */
export const DRILL_PASS_RATIO = 0.7;
export const EXAM_PASS_RATIO = 0.8;
export const EXAM_QUESTIONS = 20;
export const SPRINT_SECONDS = 60;

/** XP the learner aims to earn each day. The dashboard ring fills toward it. */
export const DAILY_XP_GOAL = 100;

export interface Rank {
  number: number;
  title: string;
  from: number;
  to: number | null;
}

/**
 * The ranks of the season, scaled to this course's XP (about 3,000 in all),
 * so Global Stage Legend needs nearly everything.
 */
const RANKS: ReadonlyArray<{ title: string; from: number }> = [
  { title: 'Babbler', from: 0 },
  { title: 'Clear Speaker', from: 100 },
  { title: 'Meetup Speaker', from: 250 },
  { title: 'Confident Presenter', from: 450 },
  { title: 'Storyteller', from: 700 },
  { title: 'Boardroom Voice', from: 1000 },
  { title: 'Show Host', from: 1400 },
  { title: 'Conference Speaker', from: 1900 },
  { title: 'Keynote Speaker', from: 2700 },
  { title: 'Global Stage Legend', from: 3400 },
];

export function rankFor(xp: number): Rank {
  let index = 0;
  RANKS.forEach((rank, i) => {
    if (xp >= rank.from) index = i;
  });
  const current = RANKS[index] ?? { title: 'Babbler', from: 0 };
  const next = RANKS[index + 1];
  return { number: index + 1, title: current.title, from: current.from, to: next?.from ?? null };
}

// ── Lookups ─────────────────────────────────────────────────────────────────

export function getAct(slug: string): SpotlightAct | undefined {
  return ACTS.find((act) => act.slug === slug);
}

export interface LessonRef {
  act: SpotlightAct;
  lesson: SpotlightLesson;
  index: number;
}

export function getLesson(actSlug: string, lessonSlug: string): LessonRef | undefined {
  const act = getAct(actSlug);
  if (act === undefined) return undefined;
  const index = act.lessons.findIndex((lesson) => lesson.slug === lessonSlug);
  const lesson = act.lessons[index];
  return lesson === undefined ? undefined : { act, lesson, index };
}

/** Every lesson with its act, in study order. */
export function allLessons(): LessonRef[] {
  return ACTS.flatMap((act) => act.lessons.map((lesson, index) => ({ act, lesson, index })));
}

/** "Act 3", the way the season names an act. */
export function actCode(act: SpotlightAct): string {
  return `Act ${act.number}`;
}

export function incidentsFor(actSlug: string): StageIncident[] {
  return INCIDENTS.filter((incident) => incident.act === actSlug);
}

/** True when the act ends with a drill. An act with no incidents has none. */
export function hasDrill(actSlug: string): boolean {
  return incidentsFor(actSlug).length > 0;
}

/** An incident as a quiz question. The quiz shows the transcript above the prompt. */
export function incidentQuestion(incident: StageIncident): BankQuestion {
  return {
    station: incident.act,
    prompt: `**${incident.title}.** ${incident.prompt}`,
    options: incident.options,
    answers: incident.answers,
    why: incident.why,
    code: incident.transcript,
  };
}

/**
 * The questions the final exam draws from for one act: the choice checks of
 * its lessons, the predictions of its labs and its incidents.
 */
export function examQuestionsFor(actSlug: string): BankQuestion[] {
  const act = getAct(actSlug);
  if (act === undefined) return [];
  const checks = act.lessons.flatMap((lesson) =>
    lesson.checks.flatMap((check) =>
      check.type === 'choice'
        ? [
            {
              station: act.slug,
              prompt: check.prompt,
              options: check.options,
              answers: check.answers,
              why: check.why,
            },
          ]
        : [],
    ),
  );
  const predictions = act.lessons.flatMap((lesson) =>
    lesson.lab.flatMap((step) =>
      step.predict === undefined ? [] : [{ station: act.slug, ...step.predict }],
    ),
  );
  return [...checks, ...predictions, ...incidentsFor(actSlug).map(incidentQuestion)];
}

export interface IndexedCard extends SpotlightCard {
  id: string;
}

/** The cards of one act, or of every act, each with its progress id. */
export function cardsFor(actSlug?: string): IndexedCard[] {
  const counters: Record<string, number> = {};
  const all = CARDS.map((card) => {
    const index = counters[card.act] ?? 0;
    counters[card.act] = index + 1;
    return { ...card, id: cardId(card.act, index) };
  });
  return actSlug === undefined ? all : all.filter((card) => card.act === actSlug);
}

export function lessonXp(lesson: SpotlightLesson): number {
  return LESSON_BASE_XP + CHECK_XP * lesson.checks.length;
}

function isIndex(text: string, length: number): boolean {
  const index = Number(text);
  return Number.isInteger(index) && String(index) === text && index >= 0 && index < length;
}

/** XP for one item id, or 0 for an id the catalogue does not know. */
export function spotlightXpForItem(itemId: string): number {
  const [kind, first, second, extra] = itemId.split(':');
  if (first === undefined || extra !== undefined) return 0;
  if (kind === 'lesson' && second !== undefined) {
    const ref = getLesson(first, second);
    return ref === undefined ? 0 : lessonXp(ref.lesson);
  }
  if (kind === 'card' && second !== undefined) {
    return isIndex(second, cardsFor(first).length) ? CARD_XP : 0;
  }
  if (second !== undefined) return 0;
  if (kind === 'mission') return getAct(first) === undefined ? 0 : MISSION_XP;
  if (kind === 'drill') return hasDrill(first) ? DRILL_XP : 0;
  if (kind === 'dojo') return isIndex(first, DOJO.length) ? DOJO_XP : 0;
  if (kind === 'sprint') return SPRINT_XP[Number(first)] ?? 0;
  if (kind === 'studio') return ROOMS.some((room) => room.win.id === first) ? STUDIO_WIN_XP : 0;
  if (itemId === EXAM_PASS_ID) return EXAM_XP;
  return 0;
}

export function isKnownSpotlightItem(itemId: string): boolean {
  return spotlightXpForItem(itemId) > 0;
}

export function spotlightTotalXp(done: DoneMap): number {
  return Object.keys(done).reduce((sum, id) => sum + spotlightXpForItem(id), 0);
}

// ── Progress ────────────────────────────────────────────────────────────────

export interface ActProgress {
  lessonsDone: number;
  lessonsTotal: number;
  missionDone: boolean;
  drillPassed: boolean;
  /** The drill opens once every lesson of the act is done. */
  drillOpen: boolean;
  /** True when the lessons, the mission and the drill are all done. */
  cleared: boolean;
  /** 0 to 1: lessons, the mission and the drill, each counting as one step. */
  ratio: number;
}

export function actProgress(act: SpotlightAct, done: DoneMap): ActProgress {
  const lessonsDone = act.lessons.filter(
    (lesson) => done[lessonId(act.slug, lesson.slug)] !== undefined,
  ).length;
  const drill = hasDrill(act.slug);
  const missionDone = done[missionId(act.slug)] !== undefined;
  const drillPassed = done[drillId(act.slug)] !== undefined;
  const total = act.lessons.length + 1 + (drill ? 1 : 0);
  const steps = lessonsDone + (missionDone ? 1 : 0) + (drill && drillPassed ? 1 : 0);
  return {
    lessonsDone,
    lessonsTotal: act.lessons.length,
    missionDone,
    drillPassed,
    drillOpen: lessonsDone === act.lessons.length,
    cleared: steps === total,
    ratio: steps / total,
  };
}

/** How far through the season the learner is: the mean progress of the acts. 0 to 1. */
export function seasonProgress(done: DoneMap): number {
  return ACTS.reduce((sum, act) => sum + actProgress(act, done).ratio, 0) / ACTS.length;
}

/** The first unfinished lesson in study order, or undefined when all are done. */
export function nextLesson(done: DoneMap): LessonRef | undefined {
  return allLessons().find((ref) => done[lessonId(ref.act.slug, ref.lesson.slug)] === undefined);
}

export function lessonHref(act: string, lesson: string): string {
  return `/spotlight/acts/${act}/${lesson}`;
}

export function actHref(act: string): string {
  return `/spotlight/acts/${act}`;
}
