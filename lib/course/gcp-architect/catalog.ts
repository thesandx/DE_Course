/**
 * The Cloud Architect course catalogue: lines, stations, the question bank,
 * flashcards, the sprint deck, the labs, the diagrams and the case studies.
 * The game rules are shared with the GCP Professional Data Engineer course:
 * see `lib/course/metro.ts`. Pure data and pure functions.
 *
 * The order of `PCA_LINES` is the exam guide's section order and the study
 * order. The rules for the content are in `lib/course/gcp-architect/README.md`.
 */

import { CARDS } from '@/lib/course/gcp-architect/cards';
import { CASE_STUDIES } from '@/lib/course/gcp-architect/case-studies';
import { DIAGRAMS } from '@/lib/course/gcp-architect/diagrams';
import { LABS } from '@/lib/course/gcp-architect/labs';
import { line as design } from '@/lib/course/gcp-architect/lines/design';
import { line as implementation } from '@/lib/course/gcp-architect/lines/implementation';
import { line as operations } from '@/lib/course/gcp-architect/lines/operations';
import { line as processes } from '@/lib/course/gcp-architect/lines/processes';
import { line as provision } from '@/lib/course/gcp-architect/lines/provision';
import { line as security } from '@/lib/course/gcp-architect/lines/security';
import { QUESTIONS } from '@/lib/course/gcp-architect/questions';
import { SPRINT } from '@/lib/course/gcp-architect/sprint';
import { createMetroCourse, type MetroExtraItem } from '@/lib/course/metro';
import type { DoneMap } from '@/lib/course/progress';
import type { CaseStudy } from '@/types/gcp';

/** A case-study drill is worth this much XP, once, when the learner passes it. */
export const CASE_XP = 75;

/** A case-study drill draws this many questions from its case study's pool. */
export const CASE_QUESTIONS = 10;

/** Every case-study question, across the four case studies. */
export const CASE_POOL_SIZE = CASE_STUDIES.reduce((sum, study) => sum + study.questions.length, 0);

/**
 * The share of the real exam that the case studies carry. The exam shows two
 * of the four case studies and asks about one question in four on them.
 */
export const CASE_SHARE = 0.24;

/** How many case studies one mock exam draws, as the real exam does. */
export const MOCK_CASE_STUDIES = 2;

/** The progress id of a case-study drill. Do not rename a case study slug after release. */
export function caseId(slug: string): string {
  return `case:${slug}`;
}

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return CASE_STUDIES.find((study) => study.slug === slug);
}

export function caseStudyHref(slug: string): string {
  return `/gcp-architect/case-studies/${slug}`;
}

function caseItem(itemId: string): MetroExtraItem | undefined {
  const [kind, slug, extra] = itemId.split(':');
  if (kind !== 'case' || slug === undefined || extra !== undefined) return undefined;
  const study = getCaseStudy(slug);
  if (study === undefined) return undefined;
  return { title: `Case study: ${study.company}`, href: caseStudyHref(slug), xp: CASE_XP };
}

/**
 * The ranks, scaled to this course's XP. The stations, bosses, case studies
 * and the mock exam give about 2,630 XP; flashcards, sprints and the labs
 * add more as a bonus. The top rank needs nearly all of the core.
 */
const RANKS: ReadonlyArray<{ title: string; from: number }> = [
  { title: 'Cloud trainee', from: 0 },
  { title: 'Cloud engineer', from: 200 },
  { title: 'Solutions engineer', from: 500 },
  { title: 'Cloud architect', from: 950 },
  { title: 'Senior architect', from: 1450 },
  { title: 'Principal architect', from: 1950 },
  { title: 'Exam-ready', from: 2400 },
];

/** The GCP Professional Cloud Architect course, as a metro course. */
export const PCA = createMetroCourse({
  slug: 'gcp-architect',
  base: '/gcp-architect',
  words: { label: 'PCA course', exam: 'Professional Cloud Architect', role: 'cloud architect' },
  labPrefix: 'pca',
  lines: [design, provision, security, processes, implementation, operations],
  questions: QUESTIONS,
  cards: CARDS,
  sprint: SPRINT,
  labs: LABS,
  ranks: RANKS,
  diagrams: DIAGRAMS,
  extraItem: caseItem,
});

export { CASE_STUDIES };

/** The case-study drills the learner passed, and how many there are. */
export function caseProgress(done: DoneMap): { done: number; total: number } {
  return {
    done: CASE_STUDIES.filter((study) => done[caseId(study.slug)] !== undefined).length,
    total: CASE_STUDIES.length,
  };
}

/** One case study as a group of the mock exam: the questions and the share of the exam it takes. */
export interface CaseGroup {
  line: { slug: string; short: string; weight: number };
  questions: CaseStudy['questions'];
}

/**
 * The case-study groups of one mock exam. The real exam shows two of the four
 * case studies, so a mock draws two at random. Each one takes half of
 * `CASE_SHARE`, on the same 100-point scale as the line weights.
 */
export function mockCaseGroups(random: () => number = Math.random): CaseGroup[] {
  const pool = [...CASE_STUDIES];
  const picked: CaseStudy[] = [];
  while (picked.length < MOCK_CASE_STUDIES && pool.length > 0) {
    const [study] = pool.splice(Math.floor(random() * pool.length), 1);
    if (study !== undefined) picked.push(study);
  }
  const weight = (CASE_SHARE * 100) / MOCK_CASE_STUDIES;
  return picked.map((study) => ({
    line: { slug: study.slug, short: study.company, weight },
    questions: study.questions,
  }));
}
