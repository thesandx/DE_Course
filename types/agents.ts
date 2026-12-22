/**
 * The shape of the course on AI agents. The course is a restaurant kitchen:
 * the learner builds Basil, the host agent of Larder & Line, through a list
 * of stations. Each lesson at a station goes from a production problem to the
 * Agent Development Kit (ADK) idea that fixes it, then to a lab in WSL.
 *
 * The content lives in `lib/course/agents/`. Prose fields use the course
 * Markdown dialect (`lib/course/markdown.ts`); short fields such as a prompt
 * or an option use its inline markers only.
 */

import type { ChoiceQuestion, CourseDiagram, StationCheck } from '@/types/gcp';

export type { CheatGroup, DojoTask } from '@/types/k8s';

/** A file the learner writes in a lab, with notes on the lines that matter. */
export interface AgentFile {
  /** The path inside `~/brigade`, such as "basil/agent.py". */
  name: string;
  code: string;
  /** A fragment of a line, then what that line does. Inline markers only. */
  notes: ReadonlyArray<readonly [string, string]>;
  /** True for a long file that the page shows closed. */
  collapsed?: boolean;
  /**
   * True for a file that no step writes: a change to an existing file, or a
   * file the learner already has. Pasting it whole would lose their work.
   */
  reference?: boolean;
}

/** One step of a lesson's lab. */
export interface AgentLabStep {
  /** What to do and why. Inline markers only. */
  text: string;
  /** The name of a lesson file. The step writes that file with a heredoc. */
  file?: string;
  /** Commands to paste. Plain text. */
  code?: string;
  /** What the terminal prints when the step worked. Plain text. */
  output?: string;
  /** The learner predicts the result before they run the step. */
  predict?: ChoiceQuestion;
  /** The step runs in a second terminal, beside the first. */
  secondTerminal?: boolean;
  /** The step opens a page in the browser. */
  browser?: boolean;
  /** The step breaks something on purpose. */
  breakIt?: boolean;
  /** The step runs against Google Cloud and can cost money. */
  cloud?: boolean;
}

/** The interactive models a lesson can show. Each one is a component in `components/agents/sims/`. */
export type AgentSimId =
  'loop' | 'router' | 'scopes' | 'refund' | 'shield' | 'retry' | 'trajectory';

export interface AgentLesson {
  slug: string;
  title: string;
  /** The production problem that opens the lesson. Inline markers only. */
  pain: string;
  /** The ADK idea that fixes it. Inline markers only. */
  fix: string;
  /** The explanation. Course Markdown dialect. */
  body: string;
  /** A correction of a common wrong idea, or a warning. Inline markers only. */
  note?: string;
  /** What the learner knows from web apps, and its ADK match. */
  webApp?: ReadonlyArray<readonly [string, string]>;
  files: readonly AgentFile[];
  sim?: AgentSimId;
  lab: readonly AgentLabStep[];
  /** The lesson counts once every check is right. */
  checks: readonly StationCheck[];
}

/** The task at the end of a station: the learner combines the lessons with no steps given. */
export interface AgentMission {
  title: string;
  brief: string;
  /** Inline markers only. */
  tasks: readonly string[];
  hint?: string;
  /** One way to do it. Plain text for a terminal. */
  solution: string;
}

export interface AgentStation {
  slug: string;
  /** The position in the study order, from 0. */
  number: number;
  title: string;
  /** A short line under the title. */
  tag: string;
  /** Which `--color-track-*` hue the station uses. */
  hue: number;
  /** The day at work that frames the station. */
  story: string;
  lessons: readonly AgentLesson[];
  mission: AgentMission;
  /** Commands that stop what the station started. Plain text. */
  cleanup: string;
}

/** A failure as the logs show it. The learner reads the output and picks the answer. */
export interface AgentIncident extends ChoiceQuestion {
  /** The station slug. */
  station: string;
  title: string;
  /** The logs to read. Plain text. */
  code: string;
}

export interface AgentCard {
  /** The station slug. */
  station: string;
  front: string;
  back: string;
}

export interface WebAppRow {
  webApp: string;
  adk: string;
  note: string;
}

/** A picture that explains one lesson. The lesson page shows it above the text. */
export type AgentDiagram = CourseDiagram;
