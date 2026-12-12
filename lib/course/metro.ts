/**
 * The metro courses: Google Cloud exam prep laid out as a metro map. Each exam
 * section is a line, each part of the section is a station, and each line ends
 * with a boss round. The GCP Professional Data Engineer course (`/gcp`) and
 * the GCP Professional Cloud Architect course (`/gcp-architect`) are both
 * metro courses. They share these game rules and the screens in
 * `components/gcp/`, and each has its own content.
 *
 * `createMetroCourse` turns one course's content into its catalogue: the
 * lookups, item ids, XP, ranks, progress and readiness. Pure data and pure
 * functions, like `lib/course/catalog.ts` for the DE course.
 */

import type { DoneMap } from '@/lib/course/progress';
import type {
  BankQuestion,
  Flashcard,
  GcpDiagram,
  GcpLab,
  GcpLine,
  GcpStation,
  SprintRound,
} from '@/types/gcp';

/** The slugs of the metro courses. Each one is also a course slug. */
export type MetroSlug = 'gcp' | 'gcp-architect';

// ── Item ids ────────────────────────────────────────────────────────────────
// Progress records store these ids. Do not rename a slug after release, and
// do not reorder a course's cards: a card's id is its position in its line's
// deck.

export function stationId(station: string): string {
  return `station:${station}`;
}

export function bossId(line: string): string {
  return `boss:${line}`;
}

export function cardId(line: string, index: number): string {
  return `card:${line}:${index}`;
}

/** The progress id of a lab. Do not rename a station slug after release. */
export function labId(station: string): string {
  return `lab:${station}`;
}

/** Sprint milestones: reach this many correct answers in one 60-second run. */
export const SPRINT_TARGETS = [10, 20] as const;

export function sprintId(target: number): string {
  return `sprint:${target}`;
}

export const MOCK_PASS_ID = 'mock:pass';

// ── Game rules ──────────────────────────────────────────────────────────────

/** A station is worth a base amount plus a share per key point it checks. */
export const STATION_BASE_XP = 30;
export const KEY_POINT_XP = 10;
export const BOSS_XP = 100;
export const CARD_XP = 2;
export const SPRINT_XP: Readonly<Record<number, number>> = { 10: 25, 20: 50 };
export const MOCK_XP = 250;
/** A lab is worth this much XP. Labs do not count toward exam readiness. */
export const LAB_XP = 50;

/** Boss rounds and the mock exam pass at this share of correct answers. */
export const PASS_RATIO = 0.7;
export const BOSS_QUESTIONS = 10;
export const MOCK_QUESTIONS = 50;
export const SPRINT_SECONDS = 60;

/** XP the learner aims to earn each day. The dashboard ring fills toward it. */
export const DAILY_XP_GOAL = 100;

export function stationXp(station: GcpStation): number {
  return STATION_BASE_XP + KEY_POINT_XP * station.keyPoints.length;
}

export interface Rank {
  number: number;
  title: string;
  from: number;
  to: number | null;
}

export interface StationRef {
  line: GcpLine;
  station: GcpStation;
  index: number;
}

export interface IndexedCard extends Flashcard {
  id: string;
}

export interface LineProgress {
  stationsDone: number;
  stationsTotal: number;
  bossBeaten: boolean;
  /** The boss round opens once every station on the line is done. */
  bossOpen: boolean;
  /** 0 to 1: stations and the boss, the boss counting as one station. */
  ratio: number;
}

export function lineProgress(line: GcpLine, done: DoneMap): LineProgress {
  const stationsDone = line.stations.filter(
    (station) => done[stationId(station.slug)] !== undefined,
  ).length;
  const bossBeaten = done[bossId(line.slug)] !== undefined;
  const total = line.stations.length + 1;
  return {
    stationsDone,
    stationsTotal: line.stations.length,
    bossBeaten,
    bossOpen: stationsDone === line.stations.length,
    ratio: (stationsDone + (bossBeaten ? 1 : 0)) / total,
  };
}

/** An item that only one course has, such as a case-study drill. */
export interface MetroExtraItem {
  title: string;
  href: string;
  xp: number;
}

/** The words that change from course to course. */
export interface MetroWords {
  /** The short name in crumbs and eyebrows, such as "GCP course". */
  label: string;
  /** The exam's name, such as "Professional Data Engineer". */
  exam: string;
  /** The role the exam certifies, for page copy, such as "data engineer". */
  role: string;
}

export interface MetroContent {
  slug: MetroSlug;
  /** The course's path, such as `/gcp`. Every link of the course starts with it. */
  base: string;
  words: MetroWords;
  /**
   * The start of every resource name a lab creates, before the station code:
   * «lab» makes «lab11» for station 1.1. The cleanup finds what is left by it.
   */
  labPrefix: string;
  lines: readonly GcpLine[];
  questions: readonly BankQuestion[];
  cards: readonly Flashcard[];
  sprint: readonly SprintRound[];
  labs: readonly GcpLab[];
  /** The ranks, lowest first. The first one starts at 0 XP. */
  ranks: ReadonlyArray<{ title: string; from: number }>;
  /** The concept diagrams, keyed by station slug. */
  diagrams: Readonly<Record<string, readonly GcpDiagram[]>>;
  /** Item ids that only this course has. Undefined for any other id. */
  extraItem?: (itemId: string) => MetroExtraItem | undefined;
}

export interface MetroCourse extends MetroContent {
  getLine: (slug: string) => GcpLine | undefined;
  getStation: (lineSlug: string, stationSlug: string) => StationRef | undefined;
  /** Every station with its line, in study order. */
  allStations: () => StationRef[];
  lineOfStation: (stationSlug: string) => GcpLine | undefined;
  questionsForLine: (lineSlug: string) => BankQuestion[];
  /** The cards of one line, or of every line, each with its progress id. */
  cardsFor: (lineSlug?: string) => IndexedCard[];
  getLab: (station: string) => GcpLab | undefined;
  /** The diagrams of one concept, in file order. `concept` is 1-based. */
  conceptDiagrams: (station: string, concept: number) => readonly GcpDiagram[];
  rankFor: (xp: number) => Rank;
  /** XP for one item id, or 0 for an id the catalogue does not know. */
  xpForItem: (itemId: string) => number;
  isKnownItem: (itemId: string) => boolean;
  totalXp: (done: DoneMap) => number;
  /** Exam readiness: line progress weighted by each section's share of the exam. 0 to 1. */
  examReadiness: (done: DoneMap) => number;
  /** Labs done and in all, across the course or on one line. */
  labProgress: (done: DoneMap, lineSlug?: string) => { done: number; total: number };
  /** The first unfinished station in study order, or undefined when all are done. */
  nextStation: (done: DoneMap) => StationRef | undefined;
  lineHref: (lineSlug: string) => string;
  stationHref: (lineSlug: string, stationSlug: string) => string;
  bossHref: (lineSlug: string) => string;
  labHref: (station: string) => string;
}

/** The catalogue of one metro course, from its content. */
export function createMetroCourse(content: MetroContent): MetroCourse {
  const { lines, questions, cards, labs, ranks, diagrams, base } = content;

  const getLine = (slug: string): GcpLine | undefined => lines.find((line) => line.slug === slug);

  const allStations = (): StationRef[] =>
    lines.flatMap((line) => line.stations.map((station, index) => ({ line, station, index })));

  const findStation = (stationSlug: string): StationRef | undefined =>
    allStations().find((ref) => ref.station.slug === stationSlug);

  const getStation = (lineSlug: string, stationSlug: string): StationRef | undefined => {
    const line = getLine(lineSlug);
    if (line === undefined) return undefined;
    const index = line.stations.findIndex((station) => station.slug === stationSlug);
    const station = line.stations[index];
    return station === undefined ? undefined : { line, station, index };
  };

  const questionsForLine = (lineSlug: string): BankQuestion[] => {
    const line = getLine(lineSlug);
    if (line === undefined) return [];
    const slugs = new Set(line.stations.map((station) => station.slug));
    return questions.filter((question) => slugs.has(question.station));
  };

  const cardsFor = (lineSlug?: string): IndexedCard[] => {
    const counters: Record<string, number> = {};
    const all = cards.map((card) => {
      const index = counters[card.line] ?? 0;
      counters[card.line] = index + 1;
      return { ...card, id: cardId(card.line, index) };
    });
    return lineSlug === undefined ? all : all.filter((card) => card.line === lineSlug);
  };

  const getLab = (station: string): GcpLab | undefined =>
    labs.find((lab) => lab.station === station);

  const rankFor = (xp: number): Rank => {
    let index = 0;
    ranks.forEach((rank, i) => {
      if (xp >= rank.from) index = i;
    });
    const current = ranks[index] ?? { title: ranks[0]?.title ?? '', from: 0 };
    const next = ranks[index + 1];
    return { number: index + 1, title: current.title, from: current.from, to: next?.from ?? null };
  };

  const xpForItem = (itemId: string): number => {
    const extra = content.extraItem?.(itemId);
    if (extra !== undefined) return extra.xp;
    const [kind, first, second] = itemId.split(':');
    if (first === undefined) return 0;
    if (kind === 'station') {
      const ref = findStation(first);
      return ref === undefined || second !== undefined ? 0 : stationXp(ref.station);
    }
    if (kind === 'lab') return getLab(first) === undefined || second !== undefined ? 0 : LAB_XP;
    if (kind === 'boss') return getLine(first) === undefined || second !== undefined ? 0 : BOSS_XP;
    if (kind === 'card' && second !== undefined) {
      const index = Number(second);
      return Number.isInteger(index) &&
        String(index) === second &&
        cardsFor(first)[index] !== undefined
        ? CARD_XP
        : 0;
    }
    if (kind === 'sprint' && second === undefined) return SPRINT_XP[Number(first)] ?? 0;
    if (itemId === MOCK_PASS_ID) return MOCK_XP;
    return 0;
  };

  const examReadiness = (done: DoneMap): number => {
    const weights = lines.reduce((sum, line) => sum + line.weight, 0);
    const weighted = lines.reduce(
      (sum, line) => sum + line.weight * lineProgress(line, done).ratio,
      0,
    );
    return weights === 0 ? 0 : weighted / weights;
  };

  const labProgress = (done: DoneMap, lineSlug?: string): { done: number; total: number } => {
    const line = lineSlug === undefined ? undefined : getLine(lineSlug);
    const stations = new Set(
      (line === undefined ? allStations().map((ref) => ref.station) : line.stations).map(
        (station) => station.slug,
      ),
    );
    const inScope = labs.filter((lab) => stations.has(lab.station));
    return {
      done: inScope.filter((lab) => done[labId(lab.station)] !== undefined).length,
      total: inScope.length,
    };
  };

  return {
    ...content,
    getLine,
    getStation,
    allStations,
    lineOfStation: (stationSlug) => findStation(stationSlug)?.line,
    questionsForLine,
    cardsFor,
    getLab,
    conceptDiagrams: (station, concept) =>
      (diagrams[station] ?? []).filter((diagram) => diagram.concept === concept),
    rankFor,
    xpForItem,
    isKnownItem: (itemId) => xpForItem(itemId) > 0,
    totalXp: (done) => Object.keys(done).reduce((sum, id) => sum + xpForItem(id), 0),
    examReadiness,
    labProgress,
    nextStation: (done) =>
      allStations().find((ref) => done[stationId(ref.station.slug)] === undefined),
    lineHref: (lineSlug) => `${base}/lines/${lineSlug}`,
    stationHref: (lineSlug, stationSlug) => `${base}/lines/${lineSlug}/${stationSlug}`,
    bossHref: (lineSlug) => `${base}/lines/${lineSlug}/boss`,
    labHref: (station) => `${base}/labs/${station}`,
  };
}
