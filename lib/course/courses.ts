/**
 * The course list: every course on the platform, open or opening later.
 *
 * This file is metadata only. It imports no catalogue, so the tab bar and
 * other client components can read it without shipping the lessons to the
 * browser. The per-course rules (which item ids exist, what each is worth)
 * live in `lib/course/rules.ts`.
 *
 * To add a course: add its slug to `COURSE_SLUGS`, add an entry to
 * `COURSES`, give it rules in `rules.ts` and pages under `app/<slug>/`.
 * A course with `status: 'soon'` shows on the hub but cannot be joined. It
 * needs only the entry here and a page at its `href` that renders
 * `CourseComingSoon`. Its slug stays out of `COURSE_SLUGS` until it opens.
 */

/** The courses a learner can enroll in. Each one keeps its own tracker. */
export const COURSE_SLUGS = ['de', 'gcp', 'k8s', 'spotlight', 'gcp-architect', 'agents'] as const;

export type CourseSlug = (typeof COURSE_SLUGS)[number];

export interface CourseSection {
  href: string;
  label: string;
}

export interface CourseInfo {
  slug: string;
  /** The full name, for headings. */
  title: string;
  /** Two to four characters, for badges and the tab bar. */
  short: string;
  /** One line under the title. */
  tagline: string;
  /** Two sentences for the course card. */
  summary: string;
  status: 'open' | 'soon';
  /**
   * For a course that is not open yet: what it will hold, one short line
   * per part, shown on its waiting page.
   */
  plan?: readonly string[];
  /** Which `--color-track-*` hue the course card uses. */
  hue: number;
  /** The course dashboard. */
  href: string;
  /** Where the learning content starts: tracks, or the line map. */
  learn: CourseSection;
  /** Where the practice lives: problems, or the drills. */
  practice: CourseSection;
  /** Short facts for the card, such as "51 lessons". */
  facts: readonly string[];
}

export const COURSES: readonly CourseInfo[] = [
  {
    slug: 'de',
    title: 'Senior Data Engineering',
    short: 'DE',
    tagline: 'Senior and staff DE interview loops',
    summary:
      'Databases, SQL, coding patterns, Spark, dbt, streaming, Snowflake, Databricks, cloud, governance, AI, modeling and system design, taught for the interview. 278 interview problems with runnable SQL, Python and PySpark editors, loop guides for nine companies, and timed mock loops.',
    status: 'open',
    hue: 2,
    href: '/de',
    learn: { href: '/de/tracks', label: 'Tracks' },
    practice: { href: '/de/problems', label: 'Problems' },
    facts: ['20 tracks', '165 lessons', '278 problems', '13 mock loops'],
  },
  {
    slug: 'gcp',
    title: 'GCP Professional Data Engineer',
    short: 'GCP',
    tagline: 'Exam prep as a metro map',
    summary:
      'Five exam domains as five metro lines. Ride each station, beat the boss round at the end of the line, then sit the mock exam.',
    status: 'open',
    hue: 5,
    href: '/gcp',
    learn: { href: '/gcp/lines', label: 'Lines' },
    practice: { href: '/gcp/practice', label: 'Drills' },
    facts: ['5 lines', '19 stations', '139 exam questions'],
  },
  {
    slug: 'k8s',
    title: 'Kubernetes for Data Engineers',
    short: 'K8s',
    tagline: 'From docker run to GKE, hands-on',
    summary:
      'Take one image through fourteen ports: pods, Deployments, networking, storage, scaling, security, GitOps, Helm, then Spark and Airflow on the cluster. Every lesson has a lab on a local kind cluster, and the last port is a real GKE cluster.',
    status: 'open',
    hue: 3,
    href: '/k8s',
    learn: { href: '/k8s/ports', label: 'Ports' },
    practice: { href: '/k8s/practice', label: 'Drills' },
    facts: ['14 ports', '45 lessons', '76 incidents'],
  },
  {
    slug: 'spotlight',
    title: 'Spotlight: speak on global tech stages',
    short: 'Talk',
    tagline: 'Simple English, world-class stage',
    summary:
      'Eight acts from your first recorded take to a keynote: plain global English, pace and word stress, answer-first structure, stories, boardroom answers and negotiation, networking and interviews, hosting and the main stage. A studio listens to you, counts your fillers, plays model lines to copy and lets you interview an AI guest.',
    status: 'open',
    hue: 10,
    href: '/spotlight',
    learn: { href: '/spotlight/acts', label: 'Acts' },
    practice: { href: '/spotlight/studio', label: 'Studio' },
    facts: ['8 acts', '35 lessons', '8 studio rooms'],
  },
  {
    slug: 'gcp-architect',
    title: 'GCP Professional Cloud Architect',
    short: 'PCA',
    tagline: 'Google Cloud Certified exam prep',
    summary:
      'Six exam sections as six metro lines: design, build, secure, improve, implement and run solutions on Google Cloud. Every station has diagrams, a video and a hands-on lab, and four case-study drills train you for the case questions.',
    status: 'open',
    hue: 4,
    href: '/gcp-architect',
    learn: { href: '/gcp-architect/lines', label: 'Lines' },
    practice: { href: '/gcp-architect/practice', label: 'Drills' },
    facts: ['6 lines', '22 stations', '4 case studies', '330 exam questions'],
  },
  {
    slug: 'agents',
    title: 'Build AI agents with Google ADK',
    short: 'ADK',
    tagline: 'From one prompt to a brigade in production',
    summary:
      'Run a restaurant kitchen of AI agents. Build one agent with the Agent Development Kit, then give it tools, documents, memory, human approval, teammates, guards, evals and a Cloud Run home. Every lesson has a lab in your own terminal, and the last station is a full service.',
    status: 'open',
    hue: 8,
    href: '/agents',
    learn: { href: '/agents/stations', label: 'Stations' },
    practice: { href: '/agents/practice', label: 'Drills' },
    facts: ['13 stations', '33 lessons', '65 incidents'],
  },
];

export function isCourseSlug(value: string): value is CourseSlug {
  return (COURSE_SLUGS as readonly string[]).includes(value);
}

export function getCourse(slug: CourseSlug): CourseInfo {
  const course = COURSES.find((item) => item.slug === slug);
  if (course === undefined) throw new Error(`Course ${slug} has no entry in COURSES`);
  return course;
}

/** A course that is not open yet, by its slug. It has no tracker. */
export function getSoonCourse(slug: string): CourseInfo {
  const course = COURSES.find((item) => item.slug === slug && item.status === 'soon');
  if (course === undefined) throw new Error(`Course ${slug} is not a course that opens later`);
  return course;
}

/** The open course a path sits in, such as `gcp` for `/gcp/lines/design`. */
export function courseFromPath(pathname: string): CourseSlug | undefined {
  const first = pathname.split('/')[1] ?? '';
  return isCourseSlug(first) ? first : undefined;
}
