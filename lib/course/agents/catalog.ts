/**
 * The catalogue of the course on AI agents: the stations and their lessons, the
 * incidents, the flashcards, the sprint deck, the dojo, and the game rules
 * (item ids, XP, ranks, progress). Pure data and pure functions, like
 * `lib/course/gcp/catalog.ts` for the GCP course.
 *
 * The order of `STATIONS` is the study order.
 */

import { CARDS } from '@/lib/course/agents/cards';
import { DOJO } from '@/lib/course/agents/dojo';
import { INCIDENTS } from '@/lib/course/agents/incidents';
import { SPRINT } from '@/lib/course/agents/sprint';
import { station as brigade } from '@/lib/course/agents/stations/brigade';
import { station as capstone } from '@/lib/course/agents/stations/capstone';
import { station as deploy } from '@/lib/course/agents/stations/deploy';
import { station as evals } from '@/lib/course/agents/stations/evals';
import { station as firstAgent } from '@/lib/course/agents/stations/first-agent';
import { station as grounding } from '@/lib/course/agents/stations/grounding';
import { station as humanInTheLoop } from '@/lib/course/agents/stations/human-in-the-loop';
import { station as memory } from '@/lib/course/agents/stations/memory';
import { station as ops } from '@/lib/course/agents/stations/ops';
import { station as safety } from '@/lib/course/agents/stations/safety';
import { station as setup } from '@/lib/course/agents/stations/setup';
import { station as suppliers } from '@/lib/course/agents/stations/suppliers';
import { station as tools } from '@/lib/course/agents/stations/tools';
import type { DoneMap } from '@/lib/course/progress';
import type { AgentCard, AgentIncident, AgentLesson, AgentStation } from '@/types/agents';
import type { BankQuestion } from '@/types/gcp';

export const STATIONS: readonly AgentStation[] = [
  setup,
  firstAgent,
  tools,
  grounding,
  memory,
  humanInTheLoop,
  brigade,
  safety,
  evals,
  deploy,
  suppliers,
  ops,
  capstone,
];

export { CARDS, DOJO, INCIDENTS, SPRINT };

// ── Item ids ────────────────────────────────────────────────────────────────
// Progress records store these ids. Do not rename a slug after release, do
// not reorder CARDS inside a station, and add new dojo tasks at the end.

export function lessonId(station: string, lesson: string): string {
  return `lesson:${station}:${lesson}`;
}

export function missionId(station: string): string {
  return `mission:${station}`;
}

export function drillId(station: string): string {
  return `drill:${station}`;
}

export function cardId(station: string, index: number): string {
  return `card:${station}:${index}`;
}

export function dojoId(index: number): string {
  return `dojo:${index}`;
}

/** Sprint milestones: reach this many correct answers in one 60-second run. */
export const SPRINT_TARGETS = [10, 20] as const;

export function sprintId(target: number): string {
  return `sprint:${target}`;
}

/** Short names the dojo accepts in place of a command. */
export const DOJO_ALIASES: Readonly<Record<string, string>> = { g: 'gcloud' };

export const EXAM_PASS_ID = 'exam:pass';

// ── Game rules ──────────────────────────────────────────────────────────────

/** A lesson is worth a base amount plus a share per check. */
export const LESSON_BASE_XP = 30;
export const CHECK_XP = 10;
export const MISSION_XP = 60;
export const DRILL_XP = 100;
export const CARD_XP = 2;
export const DOJO_XP = 5;
export const SPRINT_XP: Readonly<Record<number, number>> = { 10: 25, 20: 50 };
export const EXAM_XP = 250;

/** A station drill passes at this share of correct answers. */
export const DRILL_PASS_RATIO = 0.7;
export const EXAM_PASS_RATIO = 0.8;
export const EXAM_QUESTIONS = 25;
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
 * The ranks of the kitchen, scaled to this course's XP (4,025 in all), so
 * Chef-patron needs nearly everything.
 */
const RANKS: ReadonlyArray<{ title: string; from: number }> = [
  { title: 'Plongeur', from: 0 },
  { title: 'Commis', from: 150 },
  { title: 'Demi-chef', from: 350 },
  { title: 'Chef de partie', from: 700 },
  { title: 'Saucier', from: 1100 },
  { title: 'Sous-chef', from: 1600 },
  { title: 'Chef de cuisine', from: 2200 },
  { title: 'Head chef', from: 2800 },
  { title: 'Executive chef', from: 3400 },
  { title: 'Chef-patron', from: 3900 },
];

export function rankFor(xp: number): Rank {
  let index = 0;
  RANKS.forEach((rank, i) => {
    if (xp >= rank.from) index = i;
  });
  const current = RANKS[index] ?? { title: 'Plongeur', from: 0 };
  const next = RANKS[index + 1];
  return { number: index + 1, title: current.title, from: current.from, to: next?.from ?? null };
}

// ── Lookups ─────────────────────────────────────────────────────────────────

export function getStation(slug: string): AgentStation | undefined {
  return STATIONS.find((station) => station.slug === slug);
}

export interface LessonRef {
  station: AgentStation;
  lesson: AgentLesson;
  index: number;
}

export function getLesson(stationSlug: string, lessonSlug: string): LessonRef | undefined {
  const station = getStation(stationSlug);
  if (station === undefined) return undefined;
  const index = station.lessons.findIndex((lesson) => lesson.slug === lessonSlug);
  const lesson = station.lessons[index];
  return lesson === undefined ? undefined : { station, lesson, index };
}

/** Every lesson with its station, in study order. */
export function allLessons(): LessonRef[] {
  return STATIONS.flatMap((station) =>
    station.lessons.map((lesson, index) => ({ station, lesson, index })),
  );
}

/** "Station 3", the way the lessons name a station. */
export function stationCode(station: AgentStation): string {
  return `Station ${station.number}`;
}

export function incidentsFor(stationSlug: string): AgentIncident[] {
  return INCIDENTS.filter((incident) => incident.station === stationSlug);
}

/** True when the station ends with an incident drill. A station with no incidents has none. */
export function hasDrill(stationSlug: string): boolean {
  return incidentsFor(stationSlug).length > 0;
}

/** An incident as a quiz question. The quiz shows `code` above the prompt. */
export function incidentQuestion(incident: AgentIncident): BankQuestion {
  return {
    station: incident.station,
    prompt: `**${incident.title}.** ${incident.prompt}`,
    options: incident.options,
    answers: incident.answers,
    why: incident.why,
    code: incident.code,
  };
}

/**
 * The questions the final exam draws from for one station: the choice checks of
 * its lessons and its incidents.
 */
export function examQuestionsFor(stationSlug: string): BankQuestion[] {
  const station = getStation(stationSlug);
  if (station === undefined) return [];
  const checks = station.lessons.flatMap((lesson) =>
    lesson.checks.flatMap((check) =>
      check.type === 'choice'
        ? [
            {
              station: station.slug,
              prompt: check.prompt,
              options: check.options,
              answers: check.answers,
              why: check.why,
            },
          ]
        : [],
    ),
  );
  return [...checks, ...incidentsFor(stationSlug).map(incidentQuestion)];
}

export interface IndexedCard extends AgentCard {
  id: string;
}

/** The cards of one station, or of every station, each with its progress id. */
export function cardsFor(stationSlug?: string): IndexedCard[] {
  const counters: Record<string, number> = {};
  const all = CARDS.map((card) => {
    const index = counters[card.station] ?? 0;
    counters[card.station] = index + 1;
    return { ...card, id: cardId(card.station, index) };
  });
  return stationSlug === undefined ? all : all.filter((card) => card.station === stationSlug);
}

export function lessonXp(lesson: AgentLesson): number {
  return LESSON_BASE_XP + CHECK_XP * lesson.checks.length;
}

function isIndex(text: string, length: number): boolean {
  const index = Number(text);
  return Number.isInteger(index) && String(index) === text && index >= 0 && index < length;
}

/** XP for one item id, or 0 for an id the catalogue does not know. */
export function agentsXpForItem(itemId: string): number {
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
  if (kind === 'mission') return getStation(first) === undefined ? 0 : MISSION_XP;
  if (kind === 'drill') return hasDrill(first) ? DRILL_XP : 0;
  if (kind === 'dojo') return isIndex(first, DOJO.length) ? DOJO_XP : 0;
  if (kind === 'sprint') return SPRINT_XP[Number(first)] ?? 0;
  if (itemId === EXAM_PASS_ID) return EXAM_XP;
  return 0;
}

export function isKnownAgentsItem(itemId: string): boolean {
  return agentsXpForItem(itemId) > 0;
}

export function agentsTotalXp(done: DoneMap): number {
  return Object.keys(done).reduce((sum, id) => sum + agentsXpForItem(id), 0);
}

// ── Progress ────────────────────────────────────────────────────────────────

export interface StationProgress {
  lessonsDone: number;
  lessonsTotal: number;
  missionDone: boolean;
  drillPassed: boolean;
  /** The drill opens once every lesson at the station is done. */
  drillOpen: boolean;
  /** True when the lessons, the mission and the drill are all done. */
  cleared: boolean;
  /** 0 to 1: lessons, the mission and the drill, each counting as one step. */
  ratio: number;
}

export function stationProgress(station: AgentStation, done: DoneMap): StationProgress {
  const lessonsDone = station.lessons.filter(
    (lesson) => done[lessonId(station.slug, lesson.slug)] !== undefined,
  ).length;
  const drill = hasDrill(station.slug);
  const missionDone = done[missionId(station.slug)] !== undefined;
  const drillPassed = done[drillId(station.slug)] !== undefined;
  const total = station.lessons.length + 1 + (drill ? 1 : 0);
  const steps = lessonsDone + (missionDone ? 1 : 0) + (drill && drillPassed ? 1 : 0);
  return {
    lessonsDone,
    lessonsTotal: station.lessons.length,
    missionDone,
    drillPassed,
    drillOpen: lessonsDone === station.lessons.length,
    cleared: steps === total,
    ratio: steps / total,
  };
}

/** How far through the course the learner is: the mean progress of the stations. 0 to 1. */
export function courseProgress(done: DoneMap): number {
  return (
    STATIONS.reduce((sum, station) => sum + stationProgress(station, done).ratio, 0) /
    STATIONS.length
  );
}

/** The first unfinished lesson in study order, or undefined when all are done. */
export function nextLesson(done: DoneMap): LessonRef | undefined {
  return allLessons().find(
    (ref) => done[lessonId(ref.station.slug, ref.lesson.slug)] === undefined,
  );
}

export function lessonHref(station: string, lesson: string): string {
  return `/agents/stations/${station}/${lesson}`;
}
