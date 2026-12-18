/**
 * The interviewer packet of a finished mock: what a hiring committee, or a
 * debrief led by a Bar Raiser, reads instead of the interview itself. One
 * feedback form per round (a rating, the evidence, the concerns and a level
 * signal), the committee's reading of the whole loop, and what to fix.
 *
 * Two writers fill the same shape:
 *
 * - `draftPacket` writes it from the facts of the run alone: the score of each
 *   round, the tests, the hints, the clock, and the signals Pip credited with
 *   a quote or the learner ticked. Free, and there with no model key.
 * - Pip writes the notes as an interviewer would (`app/api/mock/packet/`), and
 *   `mergePipPacket` lays them over the draft. Each piece of evidence Pip adds
 *   carries an exact quote from the learner's own text. The rating of each
 *   round stays the one from its score, so the packet and the scorecard agree.
 *
 * Pure and free of the catalogue, so the mock screen can import it.
 */

import { z } from 'zod';

import { ratingFor, type VerdictLabel } from '@/lib/course/mock-score';
import type { PipGrade } from '@/lib/course/mock-session';
import type { Company } from '@/types/course';

/** The bar the loop hires against. */
export type TargetLevel = 'senior' | 'staff';

/** Where a round puts the candidate, against the loop's bar. */
export const LEVEL_SIGNALS = ['below', 'borderline', 'at', 'above'] as const;
export type LevelSignal = (typeof LEVEL_SIGNALS)[number];

export interface PacketEvidence {
  /** What the candidate did, as an interviewer writes it. */
  note: string;
  /** The candidate's own words that show it, when there are some. */
  quote?: string;
  /** The learner ticked this signal; nobody checked it. */
  selfCheck?: boolean;
}

export interface RoundPacket {
  name: string;
  questions: readonly string[];
  score: number;
  rating: VerdictLabel;
  level: LevelSignal;
  /** One line, signal to judgement. Empty on a draft. */
  headline: string;
  evidence: readonly PacketEvidence[];
  concerns: readonly string[];
}

export interface PacketFix {
  fix: string;
  /** A line the learner could say next time. Pip writes these; a draft has none. */
  say?: string;
}

export interface Packet {
  source: 'draft' | 'pip';
  recommendation: VerdictLabel;
  /** The committee's reading of the whole loop. */
  committee: string;
  rounds: readonly RoundPacket[];
  improve: readonly PacketFix[];
}

/** Who decides, and how they read the packet. */
export interface Decider {
  who: string;
  how: string;
}

const DECIDERS: Readonly<Partial<Record<Company, Decider>>> = {
  google: {
    who: 'A hiring committee',
    how: 'Senior engineers who never met you read every interviewer’s notes and decide. Nothing you said reaches them unless an interviewer typed it.',
  },
  meta: {
    who: 'A hiring committee',
    how: 'Each interviewer submits written feedback with a rating. A committee reads the packet with the recruiter’s summary and decides, so each round’s notes must stand alone.',
  },
  amazon: {
    who: 'A debrief led by the Bar Raiser',
    how: 'Each interviewer writes feedback and votes before reading the others. In the debrief the Bar Raiser keeps the talk on evidence and can veto the hire.',
  },
  microsoft: {
    who: 'The hiring manager and the “as appropriate” interviewer',
    how: 'Interviewers pass written notes along the loop. A senior leader in the last round reads them and has a strong say in the decision.',
  },
  uber: {
    who: 'A panel debrief',
    how: 'The interviewers meet with the hiring manager and argue from their written notes. A note with no evidence carries little weight in the room.',
  },
};

const DEFAULT_DECIDER: Decider = {
  who: 'A debrief of the panel',
  how: 'The interviewers share written feedback, and the hiring manager decides with them. The notes are the record: what nobody wrote down does not count.',
};

export function deciderFor(company: Company | undefined): Decider {
  return (company !== undefined ? DECIDERS[company] : undefined) ?? DEFAULT_DECIDER;
}

/** The level names a company uses, from below the bar to above it. */
const LEVEL_CODES: Readonly<Partial<Record<Company, readonly [string, string, string]>>> = {
  google: ['L4', 'L5', 'L6'],
  meta: ['E4', 'E5', 'E6'],
  amazon: ['L5', 'L6', 'L7'],
};

/** "At the senior bar (L5)", in the loop's own terms. */
export function levelLabel(
  level: LevelSignal,
  target: TargetLevel,
  company: Company | undefined,
): string {
  const codes = company !== undefined ? LEVEL_CODES[company] : undefined;
  const [lower, bar, higher] = codes ?? [undefined, undefined, undefined];
  const code = (value: string | undefined) => (value === undefined ? '' : ` (${value})`);
  if (target === 'staff') {
    // A staff loop has nothing above it here. Below the staff bar is a senior signal.
    const staffBar = codes === undefined ? undefined : higher;
    if (level === 'below') return `Below the staff bar: a senior signal${code(bar)}`;
    if (level === 'borderline') return `On the staff line${code(staffBar)}`;
    return `At the staff bar${code(staffBar)}`;
  }
  if (level === 'below') return `Below the senior bar${code(lower)}`;
  if (level === 'borderline') return `On the senior line${code(bar)}`;
  if (level === 'at') return `At the senior bar${code(bar)}`;
  return `Above the senior bar: a staff signal${code(higher)}`;
}

/** The level signal a rating alone supports. */
export function levelFor(rating: VerdictLabel, target: TargetLevel): LevelSignal {
  if (rating === 'Strong hire') return target === 'staff' ? 'at' : 'above';
  if (rating === 'Hire') return 'at';
  if (rating === 'Lean hire') return 'borderline';
  return 'below';
}

/**
 * A level a writer may claim for a rating: never above the bar on a round
 * that did not pass, never at or above it on a round that failed. A staff
 * loop has no level above its bar.
 */
export function clampLevel(
  level: LevelSignal,
  rating: VerdictLabel,
  target: TargetLevel,
): LevelSignal {
  const order = LEVEL_SIGNALS.indexOf(level);
  let most = LEVEL_SIGNALS.indexOf('above');
  if (target === 'staff') most = LEVEL_SIGNALS.indexOf('at');
  if (rating === 'Hire') most = Math.min(most, LEVEL_SIGNALS.indexOf('at'));
  if (rating === 'Lean hire') most = Math.min(most, LEVEL_SIGNALS.indexOf('at'));
  if (rating === 'Lean no hire') most = LEVEL_SIGNALS.indexOf('borderline');
  if (rating === 'No hire') most = LEVEL_SIGNALS.indexOf('below');
  return LEVEL_SIGNALS[Math.min(order, most)] ?? 'below';
}

/** One question of a finished round, as the draft needs it. */
export interface PacketQuestionInput {
  title: string;
  signals: readonly string[];
  runnable: boolean;
  hints: number;
  tests: { passed: number; total: number } | null;
  covered: readonly number[];
  pip?: PipGrade | undefined;
  /** What the learner wrote: the draft or the code. Empty when nothing. */
  written: string;
}

export interface PacketRoundInput {
  name: string;
  score: number;
  timedOut: boolean;
  usedMs: number;
  limitMs: number;
  questions: readonly PacketQuestionInput[];
}

/** A round below this goes on the list of fixes. */
const FIX_BELOW = 0.7;
const MAX_MISSED_PER_QUESTION = 3;
export const MAX_FIXES = 5;

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The facts of a question that any interviewer would note, whoever writes the packet. */
export function factNotes(
  question: PacketQuestionInput,
  score: number,
): { evidence: PacketEvidence[]; concerns: string[] } {
  const evidence: PacketEvidence[] = [];
  const concerns: string[] = [];
  if (question.runnable) {
    if (question.tests === null) concerns.push(`${question.title}: never submitted a solution.`);
    else if (question.tests.passed >= question.tests.total)
      evidence.push({
        note: `${question.title}: the solution passed all ${question.tests.total} tests.`,
      });
    else
      concerns.push(
        `${question.title}: the solution passed ${question.tests.passed} of ${question.tests.total} tests.`,
      );
  } else if (question.written.trim() === '') {
    concerns.push(`${question.title}: wrote nothing down, so the notes have nothing to quote.`);
  }
  if (question.hints > 0)
    concerns.push(
      `${question.title}: needed ${plural(question.hints, 'hint', 'hints')} to move forward.`,
    );
  else if (score >= 0.55 && question.written.trim() !== '')
    evidence.push({ note: `${question.title}: got there without a hint.` });
  return { evidence, concerns };
}

/** The facts of the round's clock. */
function clockNotes(round: PacketRoundInput): { evidence: PacketEvidence[]; concerns: string[] } {
  if (round.timedOut) return { evidence: [], concerns: ['Ran out of time before finishing.'] };
  const spare = Math.floor((round.limitMs - round.usedMs) / 60_000);
  if (round.score >= FIX_BELOW && round.limitMs > 0 && spare >= 5)
    return { evidence: [{ note: `Finished with ${spare} min to spare.` }], concerns: [] };
  return { evidence: [], concerns: [] };
}

function signalNotes(question: PacketQuestionInput): {
  evidence: PacketEvidence[];
  missed: string[];
} {
  const evidence: PacketEvidence[] = [];
  const shown = new Set<number>();
  if (question.pip !== undefined) {
    for (const item of question.pip.covered) {
      const signal = question.signals[item.signal];
      if (signal === undefined || shown.has(item.signal)) continue;
      shown.add(item.signal);
      evidence.push({ note: signal, quote: item.evidence });
    }
  } else {
    for (const index of question.covered) {
      const signal = question.signals[index];
      if (signal === undefined || shown.has(index)) continue;
      shown.add(index);
      evidence.push({ note: signal, selfCheck: true });
    }
  }
  const missed = question.signals.filter((_, index) => !shown.has(index));
  return { evidence, missed };
}

function lowerFirst(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

function upperFirst(text: string): string {
  return text.length === 0 ? text : text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * "no evidence that the candidate estimates the event rate". Almost every signal starts with a
 * verb such as "Names" or "Estimates"; the few that do not are quoted instead.
 */
function noEvidenceOf(signal: string): string {
  const first = signal.split(' ')[0] ?? '';
  return /^[A-Z][a-z]+s$/.test(first)
    ? `no evidence that the candidate ${lowerFirst(signal)}`
    : `no evidence of “${signal}”`;
}

function committeeDraft(
  recommendation: VerdictLabel,
  rounds: readonly RoundPacket[],
  missedByRound: ReadonlyMap<number, string[]>,
): string {
  if (rounds.length === 0) return '';
  const sorted = rounds
    .map((round, index) => ({ round, index }))
    .sort((a, b) => b.round.score - a.round.score);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const parts = [`Recommendation: ${recommendation}.`];
  if (best !== undefined)
    parts.push(`The strongest notes come from ${best.round.name} (${best.round.rating}).`);
  if (worst !== undefined && worst !== best) {
    const gap = missedByRound.get(worst.index)?.[0];
    parts.push(
      gap === undefined
        ? `The weakest round is ${worst.round.name} (${worst.round.rating}).`
        : `The weakest round is ${worst.round.name} (${worst.round.rating}): its notes show ${noEvidenceOf(gap)}.`,
    );
  }
  parts.push(
    rounds.some((round) => round.evidence.some((item) => item.selfCheck === true))
      ? 'Ticks you gave yourself are not evidence to a committee. Let Pip grade written answers, so each signal has a quote.'
      : 'Each line above is what a reader who never met you would see.',
  );
  return parts.join(' ');
}

/** The packet from the facts of the run alone. */
export function draftPacket(
  rounds: readonly PacketRoundInput[],
  recommendation: VerdictLabel,
  target: TargetLevel,
): Packet {
  const missedByRound = new Map<number, string[]>();
  const improve: PacketFix[] = [];
  const seenFixes = new Set<string>();
  const addFix = (fix: string) => {
    if (seenFixes.has(fix) || improve.length >= MAX_FIXES) return;
    seenFixes.add(fix);
    improve.push({ fix });
  };

  const packets = rounds.map((round, index): RoundPacket => {
    const rating = ratingFor(round.score);
    const evidence: PacketEvidence[] = [];
    const concerns: string[] = [];
    const missedHere: string[] = [];
    for (const question of round.questions) {
      const signals = signalNotes(question);
      const facts = factNotes(question, round.score);
      evidence.push(...signals.evidence, ...facts.evidence);
      concerns.push(...facts.concerns);
      for (const signal of signals.missed.slice(0, MAX_MISSED_PER_QUESTION)) {
        concerns.push(`${upperFirst(noEvidenceOf(signal))}.`);
        missedHere.push(signal);
      }
    }
    const clock = clockNotes(round);
    evidence.push(...clock.evidence);
    concerns.push(...clock.concerns);
    missedByRound.set(index, missedHere);
    return {
      name: round.name,
      questions: round.questions.map((question) => question.title),
      score: round.score,
      rating,
      level: levelFor(rating, target),
      headline: '',
      evidence,
      concerns,
    };
  });

  // The weakest rounds first: what to fix before the next loop.
  const weakest = rounds
    .map((round, index) => ({ round, index }))
    .filter(({ round }) => round.score < FIX_BELOW)
    .sort((a, b) => a.round.score - b.round.score);
  for (const { round, index } of weakest) {
    for (const signal of (missedByRound.get(index) ?? []).slice(0, 2)) {
      addFix(
        `${round.name}: make this part of what you say out loud: “${signal}”. If you do not say it, nobody writes it down.`,
      );
    }
  }
  const questions = rounds.flatMap((round) => round.questions);
  if (rounds.some((round) => round.timedOut))
    addFix(
      'Bank a working answer early, then improve it. A finished simple answer beats an unfinished clever one in the notes.',
    );
  if (questions.some((question) => question.hints > 0))
    addFix(
      'When you take a hint, repeat it back and build on it out loud. How you use a nudge is collaboration evidence.',
    );
  if (questions.some((question) => !question.runnable && question.written.trim() === ''))
    addFix(
      'Write down your reasoning as you go. An interviewer can only copy into the notes what you said or wrote.',
    );
  if (
    questions.some(
      (question) => question.pip === undefined && !question.runnable && question.covered.length > 0,
    )
  )
    addFix(
      'Let Pip grade your written answers in the review. A tick you give yourself is not evidence.',
    );

  return {
    source: 'draft',
    recommendation,
    committee: committeeDraft(recommendation, packets, missedByRound),
    rounds: packets,
    improve,
  };
}

/** What Pip writes, checked on the server: the notes only, never the ratings. */
export const pipPacketSchema = z.object({
  committee: z.string().max(1_200),
  rounds: z
    .array(
      z.object({
        headline: z.string().max(400),
        level: z.enum(LEVEL_SIGNALS),
        evidence: z
          .array(z.object({ note: z.string().max(400), quote: z.string().max(400) }))
          .max(8),
        concerns: z.array(z.string().max(400)).max(6),
      }),
    )
    .max(12),
  improve: z
    .array(z.object({ fix: z.string().max(400), say: z.string().max(500).optional() }))
    .max(MAX_FIXES),
});

export type PipPacket = z.infer<typeof pipPacketSchema>;

/** A Pip packet as this browser keeps it, under `<session key>:packet`. */
export const storedPacketSchema = z.object({
  model: z.string(),
  writtenAt: z.number(),
  pip: pipPacketSchema,
});

export type StoredPacket = z.infer<typeof storedPacketSchema>;

export const packetKeyFor = (storageKey: string): string => `${storageKey}:packet`;

export function parseStoredPacket(text: string | null): StoredPacket | null {
  if (text === null) return null;
  try {
    const parsed = storedPacketSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    // A damaged entry reads as none: the learner can ask Pip again.
    return null;
  }
}

/**
 * Pip's notes laid over the draft. The facts stay (tests, hints, the clock);
 * Pip's quoted evidence and its concerns replace the signal lines, which were
 * only ticks or a list of what is missing. Ratings never change.
 */
export function mergePipPacket(
  draft: Packet,
  rounds: readonly PacketRoundInput[],
  pip: PipPacket,
  target: TargetLevel,
): Packet {
  if (pip.rounds.length !== draft.rounds.length) return draft;
  return {
    source: 'pip',
    recommendation: draft.recommendation,
    committee: pip.committee.trim() === '' ? draft.committee : pip.committee.trim(),
    rounds: draft.rounds.map((round, index) => {
      const notes = pip.rounds[index];
      const input = rounds[index];
      if (notes === undefined || input === undefined) return round;
      const facts = input.questions.map((question) => factNotes(question, input.score));
      const clock = clockNotes(input);
      return {
        ...round,
        headline: notes.headline.trim(),
        level: clampLevel(notes.level, round.rating, target),
        evidence: [
          ...notes.evidence.map((item) => ({ note: item.note.trim(), quote: item.quote.trim() })),
          ...facts.flatMap((fact) => fact.evidence),
          ...clock.evidence,
        ],
        concerns: [
          ...notes.concerns.map((concern) => concern.trim()).filter((concern) => concern !== ''),
          ...facts.flatMap((fact) => fact.concerns),
          ...clock.concerns,
        ],
      };
    }),
    improve:
      pip.improve.length === 0
        ? draft.improve
        : pip.improve.map((item) => ({
            fix: item.fix.trim(),
            ...(item.say !== undefined && item.say.trim() !== '' ? { say: item.say.trim() } : {}),
          })),
  };
}

/** The bar a loop hires against. Only the staff loop hires at staff. */
export function targetFor(loop: string): TargetLevel {
  return loop === 'staff' ? 'staff' : 'senior';
}
