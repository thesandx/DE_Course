/**
 * The course catalogue's shape. The content lives in `lib/course/`; pages,
 * components and the progress service all read these types.
 *
 * Prose fields hold the small Markdown dialect that `lib/course/markdown.ts`
 * parses. See `lib/course/README.md` for how to write it.
 */

/** A candy tone. Each track has one, so its cards and badges keep one identity. */
export type TrackTone = 'butter' | 'soda' | 'grape' | 'peach';

export type Difficulty = 'easy' | 'medium' | 'hard';

/** The companies with a loop guide. A problem names the ones that ask it. */
export type Company =
  | 'uber'
  | 'google'
  | 'amazon'
  | 'microsoft'
  | 'meta'
  | 'flipkart'
  | 'walmart'
  | 'phonepe'
  | 'swiggy';

/** What kind of answer a problem expects. It sets the label and the round it practises. */
export type ProblemKind = 'sql' | 'coding' | 'design' | 'modeling' | 'concept' | 'behavioral';

/** One multiple-choice question at the end of a lesson. */
export interface QuickCheck {
  question: string;
  options: readonly string[];
  /** Index into `options`. */
  answer: number;
  /** Why the answer is right. Shown after any attempt. */
  why: string;
}

export interface Lesson {
  slug: string;
  title: string;
  /** One sentence: what the learner can do after the lesson. */
  summary: string;
  minutes: number;
  /** The lesson body, in the course Markdown dialect. */
  body: string;
  checks: readonly QuickCheck[];
}

export interface Problem {
  slug: string;
  title: string;
  track: string;
  kind: ProblemKind;
  difficulty: Difficulty;
  companies: readonly Company[];
  /** The question as an interviewer asks it, in the course Markdown dialect. */
  prompt: string;
  /** Revealed one at a time, weakest first. */
  hints: readonly string[];
  /** A strong answer, in the course Markdown dialect. */
  answer: string;
  /** What separates a senior answer from a mid-level one. The learner ticks these off. */
  signals: readonly string[];
  followUps: readonly string[];
}

export interface Track {
  slug: string;
  title: string;
  /** One sentence for cards and metadata. */
  summary: string;
  tone: TrackTone;
  /** Why the track matters in a senior loop, in one or two sentences. */
  why: string;
  lessons: readonly Lesson[];
}

/**
 * One question of a timed mock round: a problem of one of `kinds`, drawn from
 * `tracks`. See `lib/course/mock.ts`.
 */
export interface MockSlot {
  /** What the slot asks, in a word or two: "SQL", "System design". */
  label: string;
  kinds: readonly ProblemKind[];
  /** The tracks to draw from. Default: the round's tracks. */
  tracks?: readonly string[];
  /** The difficulties to draw from. Default: all of them. A speed screen asks no hard problems. */
  difficulties?: readonly Difficulty[];
}

/** A round in a company's interview loop. */
export interface LoopRound {
  name: string;
  minutes: number;
  /** What the round tests, in the course Markdown dialect. */
  focus: string;
  /** Track slugs that prepare for the round. */
  tracks: readonly string[];
  /**
   * The questions a timed mock of the round asks, sharing its minutes. A round
   * without them, such as a recruiter screen, is left out of the mock loop.
   */
  mock?: readonly MockSlot[];
}

export interface CompanyGuide {
  slug: Company;
  name: string;
  summary: string;
  /** Two or three short topic tags the loop leans on, shown on readiness cards. */
  highlights: readonly string[];
  /** The guide body, in the course Markdown dialect. */
  overview: string;
  rounds: readonly LoopRound[];
  /** How much each track counts toward readiness for this loop. Weights need not sum to 1. */
  weights: Readonly<Record<string, number>>;
}

/**
 * A file that a Docker lab writes into the learner's lab folder: a Compose
 * file, a Dockerfile, SQL, Python or sample data. The page writes every file
 * with a quoted heredoc, so the learner needs no download.
 */
export interface DockerLabFile {
  /**
   * The path inside the lab folder, such as "compose.yaml" or "dags/rides.py".
   * Letters, digits, dots, dashes, underscores and "/" between folders.
   */
  name: string;
  /** One line on what the file holds. Inline markers only. */
  about: string;
  /** The file's text. It must not hold a line that is exactly "EOF". */
  content: string;
}

/** One step of a Docker lab: why, the commands, and the output to expect. */
export interface DockerLabStep {
  title: string;
  /**
   * `do` (the default) builds or measures something. `break` breaks it on
   * purpose, so the learner sees the failure that an interviewer asks about.
   */
  kind?: 'do' | 'break';
  /** Why the step matters and what to look for. Course Markdown dialect. */
  body: string;
  /** The slugs of the track's lessons that the step practises. */
  lessons: readonly string[];
  /** A question to answer before running the commands. Inline markers only. */
  predict?: string;
  /** Commands for the WSL terminal, run from the lab folder. Plain text. */
  shell?: string;
  /** The output to expect, and what it means. Course Markdown dialect. */
  check?: string;
  /** Where to see the result in a browser on localhost. Course Markdown dialect. */
  ui?: string;
}

/** A pinned container image that a lab pulls, and why the lab needs it. */
export interface DockerLabImage {
  /** The full reference with a fixed tag, such as "postgres:18.7". Never "latest". */
  ref: string;
  why: string;
}

/**
 * The hands-on lab of one DE track. The learner runs it in Docker on their
 * own machine (WSL on Windows, or Linux or macOS), in the folder
 * `~/de-labs/<track>`, as the Compose project `delab-<track>`. The lab counts
 * only once every cleanup step is ticked. The rules are in
 * `lib/course/README.md` > Docker labs.
 */
export interface DockerLab {
  /** The track slug. Each track has exactly one lab. */
  track: string;
  title: string;
  /** The situation the lab puts the learner in. */
  scenario: string;
  minutes: number;
  images: readonly DockerLabImage[];
  /** The memory Docker needs while the lab runs, in GB. */
  memoryGb: number;
  /** The browser pages the lab opens on localhost. */
  ports: readonly { port: number; what: string }[];
  /**
   * For a lab whose product cannot run on a laptop (Snowflake, a cloud, a
   * conversation): what stands in for it, and what the stand-in cannot show.
   * Course Markdown dialect.
   */
  standIn?: string;
  files: readonly DockerLabFile[];
  steps: readonly DockerLabStep[];
  /** The cleanup steps. Mandatory: the lab cannot be finished without them. */
  cleanup: readonly DockerLabStep[];
  /** Commands that prove nothing the lab made is left. */
  verify: string;
}
