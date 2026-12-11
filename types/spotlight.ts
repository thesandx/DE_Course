/**
 * The Spotlight course's shape. The course is a theatre season: the learner
 * goes from the green room to the main stage in eight acts. Each lesson goes
 * from a moment that goes wrong on stage to the one tool that fixes it, then
 * to a speaking lab: say it out loud, record it, and break it on purpose.
 *
 * The content lives in `lib/course/spotlight/`. Prose fields use the course
 * Markdown dialect (`lib/course/markdown.ts`); short fields such as a prompt
 * or an option use its inline markers only.
 */

import type { ChoiceQuestion, StationCheck } from '@/types/gcp';

/**
 * The practice rooms of the studio. Each one is a component in
 * `components/spotlight/studio/`, with a pure model in
 * `lib/course/spotlight/studio/`.
 */
export const ROOM_IDS = [
  'mic',
  'roulette',
  'shadow',
  'stress',
  'ladder',
  'build',
  'host',
  'breath',
] as const;

export type RoomId = (typeof ROOM_IDS)[number];

/** A text the learner keeps in their own notes, such as a chunk bank or a story script. */
export interface SpotlightFile {
  /** A file name, such as "chunk_bank.txt". */
  name: string;
  /** Plain text. */
  text: string;
}

/** One step of a speaking lab. */
export interface SpotlightLabStep {
  /** What to do and why. Inline markers only. */
  text: string;
  /**
   * The lines to say out loud, or a template to fill in. Plain text.
   * "/" marks a short pause and "//" a long pause.
   */
  script?: string;
  /** What the learner should hear or notice when the step worked. Plain text. */
  result?: string;
  /** The learner predicts the result before they try the step. */
  predict?: ChoiceQuestion;
  /** The learner records the step on their phone and listens back. */
  record?: boolean;
  /** The step needs a partner: a friend, a colleague or the AI guest. */
  partner?: boolean;
  /** The step goes wrong on purpose, so the learner hears the difference. */
  breakIt?: boolean;
  /** The step happens at work: in a real meeting, call or standup. */
  realWorld?: boolean;
}

export interface SpotlightLesson {
  slug: string;
  title: string;
  /** The moment on stage that goes wrong. Inline markers only. */
  pain: string;
  /** The tool that fixes it. Inline markers only. */
  fix: string;
  /** The explanation. Course Markdown dialect. */
  body: string;
  /** A correction or an honest limit. Inline markers only. */
  note?: string;
  /** The learner's habit today, and what a global speaker does instead. Inline markers only. */
  bridge: ReadonlyArray<readonly [string, string]>;
  /** The studio room the lesson opens on its page. */
  room?: RoomId;
  /** Texts to keep, shown before the lab. */
  files: readonly SpotlightFile[];
  lab: readonly SpotlightLabStep[];
  /** The lesson counts once every check is right. */
  checks: readonly StationCheck[];
}

/** The task at the end of an act: the learner combines the lessons with no steps given. */
export interface SpotlightMission {
  title: string;
  brief: string;
  /** Inline markers only. */
  tasks: readonly string[];
  hint?: string;
  /** One sample answer. Plain text. */
  solution: string;
}

export interface SpotlightAct {
  slug: string;
  /** The position in the season, from 0. */
  number: number;
  title: string;
  /** A short line under the title. */
  tag: string;
  /** Which `--color-track-*` hue the act uses. */
  hue: number;
  /** The scene that frames the act. Inline markers only. */
  story: string;
  lessons: readonly SpotlightLesson[];
  mission: SpotlightMission;
  /** The cool-down journal: a template the learner copies into their notes. Plain text. */
  cooldown: string;
}

/** A speaking accident. The learner reads the transcript and names the mistake. */
export interface StageIncident extends ChoiceQuestion {
  /** The act slug. */
  act: string;
  title: string;
  /** What was said, or what happened. Plain text. */
  transcript: string;
}

export interface SpotlightCard {
  /** The act slug. */
  act: string;
  front: string;
  back: string;
}

/** A sentence to rewrite in clear global English. */
export interface RewriteTask {
  task: string;
  /** One good rewrite. */
  answer: string;
  /**
   * Regular expressions, matched without regard to case. A rewrite is right
   * when it matches every one.
   */
  need: readonly string[];
  /** Why the rewrite works. */
  output: string;
}

/** An Indian-English habit, the global-English phrase to use instead, and why. */
export interface PhraseSwap {
  avoid: string;
  prefer: string;
  why: string;
}

export interface PhraseGroup {
  group: string;
  items: ReadonlyArray<{ phrase: string; use: string }>;
}
