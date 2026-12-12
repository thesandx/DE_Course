/**
 * The GCP course catalogue: lines, stations, the question bank, flashcards,
 * the sprint deck, and the game rules (item ids, XP, ranks, readiness).
 * The rules are shared with the Cloud Architect course: see
 * `lib/course/metro.ts`. Pure data and pure functions.
 *
 * The order of `LINES` is the exam guide's domain order and the study order.
 */

import { CARDS } from '@/lib/course/gcp/cards';
import { DIAGRAMS } from '@/lib/course/gcp/diagrams';
import { LABS } from '@/lib/course/gcp/labs';
import { line as analysis } from '@/lib/course/gcp/lines/analysis';
import { line as design } from '@/lib/course/gcp/lines/design';
import { line as ingest } from '@/lib/course/gcp/lines/ingest';
import { line as operations } from '@/lib/course/gcp/lines/operations';
import { line as storage } from '@/lib/course/gcp/lines/storage';
import { QUESTIONS } from '@/lib/course/gcp/questions';
import { SPRINT } from '@/lib/course/gcp/sprint';
import { createMetroCourse } from '@/lib/course/metro';

export {
  BOSS_QUESTIONS,
  BOSS_XP,
  bossId,
  CARD_XP,
  cardId,
  DAILY_XP_GOAL,
  type IndexedCard,
  KEY_POINT_XP,
  LAB_XP,
  labId,
  type LineProgress,
  lineProgress,
  MOCK_PASS_ID,
  MOCK_QUESTIONS,
  MOCK_XP,
  PASS_RATIO,
  type Rank,
  SPRINT_SECONDS,
  SPRINT_TARGETS,
  SPRINT_XP,
  sprintId,
  STATION_BASE_XP,
  stationId,
  type StationRef,
  stationXp,
} from '@/lib/course/metro';

/**
 * The lab's ranks, scaled to this course's XP (about 2,100 without the
 * hands-on labs, which add 950 more as a bonus), so the
 * top rank needs nearly everything: every station, boss and the mock exam.
 */
const RANKS: ReadonlyArray<{ title: string; from: number }> = [
  { title: 'Trainee', from: 0 },
  { title: 'Junior DE', from: 150 },
  { title: 'Data Engineer', from: 400 },
  { title: 'Senior DE', from: 750 },
  { title: 'Staff DE', from: 1150 },
  { title: 'Principal DE', from: 1600 },
  { title: 'Exam-ready', from: 2000 },
];

/** The GCP Professional Data Engineer course, as a metro course. */
export const GCP = createMetroCourse({
  slug: 'gcp',
  base: '/gcp',
  words: { label: 'GCP course', exam: 'Professional Data Engineer', role: 'data engineer' },
  labPrefix: 'lab',
  lines: [design, ingest, storage, analysis, operations],
  questions: QUESTIONS,
  cards: CARDS,
  sprint: SPRINT,
  labs: LABS,
  ranks: RANKS,
  diagrams: DIAGRAMS,
});

export const LINES = GCP.lines;
export { CARDS, LABS, QUESTIONS, SPRINT };

export const getLine = GCP.getLine;
export const getStation = GCP.getStation;
export const allStations = GCP.allStations;
export const lineOfStation = GCP.lineOfStation;
export const questionsForLine = GCP.questionsForLine;
export const cardsFor = GCP.cardsFor;
export const getLab = GCP.getLab;
export const rankFor = GCP.rankFor;
export const gcpXpForItem = GCP.xpForItem;
export const isKnownGcpItem = GCP.isKnownItem;
export const gcpTotalXp = GCP.totalXp;
export const examReadiness = GCP.examReadiness;
export const labProgress = GCP.labProgress;
export const nextStation = GCP.nextStation;
