/**
 * Builds the search index of each course from its catalogue. Server side
 * only in practice: it imports every lesson, and the search page sends the
 * page the compact entries, not the lesson text.
 *
 * An entry carries the terms inside its item (headings, bold terms, code and
 * table headers), so a search for "QUALIFY" or "watermark" finds the lesson
 * that teaches it, and a `##` section of a lesson is an entry of its own that
 * opens the lesson at that section.
 *
 * To add a course: add a builder below and name it in `BUILDERS`.
 */

import {
  DOJO as AGENTS_DOJO,
  hasDrill as hasAgentsDrill,
  incidentsFor as agentsIncidentsFor,
  lessonHref as agentsLessonHref,
  stationCode,
  STATIONS,
} from '@/lib/course/agents/catalog';
import { COMPANIES, DIFFICULTY_LABELS, KIND_LABELS, PROBLEMS, TRACKS } from '@/lib/course/catalog';
import type { CourseSlug } from '@/lib/course/courses';
import { GCP } from '@/lib/course/gcp/catalog';
import { CASE_STUDIES, caseStudyHref, PCA } from '@/lib/course/gcp-architect/catalog';
import { hueStyle } from '@/lib/course/hue';
import {
  DOJO,
  hasDrill,
  incidentsFor,
  lessonHref,
  portCode,
  PORTS,
} from '@/lib/course/k8s/catalog';
import { DOCKER_LABS } from '@/lib/course/labs';
import { type Block, parseMarkdown, stripInline } from '@/lib/course/markdown';
import type { MetroCourse } from '@/lib/course/metro';
import { sectionAnchor } from '@/lib/course/search';
import {
  actCode,
  actHref,
  ACTS,
  DOJO as REWRITE_DOJO,
  hasDrill as hasStageDrill,
  incidentsFor as stageIncidentsFor,
  lessonHref as spotlightLessonHref,
  PHRASE_GROUPS,
  ROOMS,
} from '@/lib/course/spotlight/catalog';
import { roomHref } from '@/lib/course/spotlight/rooms';
import { trackStyle } from '@/lib/course/track-style';
import type { SearchEntry } from '@/types/search';

/** The marked terms of one line: «code» and **bold** runs. */
function markedTerms(text: string): string[] {
  const terms: string[] = [];
  for (const match of text.matchAll(/«([^»]+)»|\*\*([^*]+)\*\*/g)) {
    const term = match[1] ?? match[2];
    if (term !== undefined) terms.push(term);
  }
  return terms;
}

function blockTerms(block: Block): string[] {
  switch (block.kind) {
    case 'heading':
      return [stripInline(block.text)];
    case 'paragraph':
      return markedTerms(block.text);
    case 'list':
      return block.items.flatMap(markedTerms);
    case 'table':
      return [...block.head.map(stripInline), ...block.rows.flat().flatMap(markedTerms)];
    case 'callout':
      return [stripInline(block.title), ...block.body.flatMap(markedTerms)];
    case 'code':
      return [];
  }
}

/** The searchable terms of a text in the course dialect, without duplicates. */
export function termsOf(...sources: readonly string[]): string[] {
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const source of sources) {
    for (const term of parseMarkdown(source).flatMap(blockTerms)) {
      const clean = term.trim();
      const key = clean.toLowerCase();
      if (clean.length < 2 || clean.length > 80 || seen.has(key)) continue;
      seen.add(key);
      terms.push(clean);
    }
  }
  return terms;
}

/** The `##` sections of a body, with the terms inside each one. */
function sectionsOf(body: string): { title: string; terms: string[] }[] {
  const sections: { title: string; terms: string[] }[] = [];
  for (const block of parseMarkdown(body)) {
    if (block.kind === 'heading' && block.level === 2) {
      sections.push({ title: stripInline(block.text), terms: [] });
    } else {
      sections[sections.length - 1]?.terms.push(...blockTerms(block));
    }
  }
  return sections;
}

function deIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const track of TRACKS) {
    const dot = trackStyle(track.slug).fill;
    entries.push({
      id: `track:${track.slug}`,
      kind: 'track',
      title: track.title,
      context: 'Track',
      href: `/de/tracks/${track.slug}`,
      dot,
      detail: track.summary,
      keywords: [],
    });
    for (const lesson of track.lessons) {
      const href = `/de/tracks/${track.slug}/${lesson.slug}`;
      entries.push({
        id: `lesson:${track.slug}:${lesson.slug}`,
        kind: 'lesson',
        title: lesson.title,
        context: track.title,
        href,
        dot,
        detail: `${lesson.minutes} min · ${lesson.summary}`,
        keywords: termsOf(lesson.body),
      });
      sectionsOf(lesson.body).forEach((section, index) => {
        entries.push({
          id: `topic:${track.slug}:${lesson.slug}:${index + 1}`,
          kind: 'topic',
          title: section.title,
          context: lesson.title,
          href: `${href}#${sectionAnchor(index + 1)}`,
          dot,
          detail: `Section ${index + 1} of ${lesson.title}`,
          keywords: [...new Set(section.terms.map((term) => term.trim()))],
        });
      });
    }
  }
  for (const lab of DOCKER_LABS) {
    const track = TRACKS.find((item) => item.slug === lab.track);
    entries.push({
      id: `lab:${lab.track}`,
      kind: 'lab',
      title: `Docker lab: ${lab.title}`,
      context: track?.title ?? 'Docker labs',
      href: `/de/labs/${lab.track}`,
      dot: trackStyle(lab.track).fill,
      detail: `Hands-on lab in Docker · about ${lab.minutes} minutes`,
      keywords: [
        'lab',
        'hands-on',
        'docker',
        ...lab.images.map((image) => image.ref.split(':')[0] ?? image.ref),
        ...lab.steps.map((step) => step.title),
        ...termsOf(...lab.steps.map((step) => step.body)),
      ],
    });
  }
  for (const problem of PROBLEMS) {
    const trackTitle = TRACKS.find((track) => track.slug === problem.track)?.title ?? '';
    entries.push({
      id: `problem:${problem.slug}`,
      kind: 'problem',
      title: problem.title,
      context: trackTitle,
      href: `/de/problems/${problem.slug}`,
      dot: trackStyle(problem.track).fill,
      detail: `${DIFFICULTY_LABELS[problem.difficulty]} · ${KIND_LABELS[problem.kind]}`,
      keywords: [
        ...termsOf(problem.prompt, problem.answer),
        ...problem.companies,
        ...problem.signals,
      ],
    });
  }
  for (const company of COMPANIES) {
    entries.push({
      id: `guide:${company.slug}`,
      kind: 'guide',
      title: `${company.name} loop guide`,
      context: 'Loop guides',
      href: `/de/companies/${company.slug}`,
      dot: 'bg-brand',
      detail: company.summary,
      keywords: [
        ...company.highlights,
        ...company.rounds.map((round) => round.name),
        ...termsOf(company.overview),
      ],
    });
  }
  return entries;
}

function metroIndex(course: MetroCourse): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const line of course.lines) {
    const dot = hueStyle(line.hue).fill;
    const lineHref = course.lineHref(line.slug);
    entries.push({
      id: `line:${line.slug}`,
      kind: 'line',
      title: line.title,
      context: `Line ${line.number} · ${line.weight}% of the exam`,
      href: lineHref,
      dot,
      detail: line.intro,
      keywords: [line.short],
    });
    for (const station of line.stations) {
      const href = `${lineHref}/${station.slug}`;
      entries.push({
        id: `station:${station.slug}`,
        kind: 'station',
        title: `${station.code} ${station.title}`,
        context: line.title,
        href,
        dot,
        detail: `${station.concepts.length} concepts · ${station.keyPoints.length} key points`,
        keywords: [
          ...station.concepts.map((concept) => concept.title),
          ...station.keyPoints.map((keyPoint) => stripInline(keyPoint.point)),
        ],
      });
      station.concepts.forEach((concept, index) => {
        entries.push({
          id: `concept:${station.slug}:${index + 1}`,
          kind: 'concept',
          title: concept.title,
          context: `${station.code} ${station.title}`,
          href: `${href}#concept-${index + 1}`,
          dot,
          detail: `Concept ${index + 1} of station ${station.code}`,
          keywords: termsOf(concept.body),
        });
      });
    }
    for (const station of line.stations) {
      const lab = course.getLab(station.slug);
      if (lab === undefined) continue;
      entries.push({
        id: `lab:${station.slug}`,
        kind: 'lab',
        title: `Lab ${station.code}: ${lab.title}`,
        context: `${station.code} ${station.title}`,
        href: course.labHref(station.slug),
        dot,
        detail: `Hands-on lab · about ${lab.minutes} minutes`,
        keywords: [
          'lab',
          'hands-on',
          'console',
          ...lab.steps.map((step) => step.title),
          ...termsOf(...lab.steps.map((step) => step.body)),
        ],
      });
    }
    entries.push({
      id: `boss:${line.slug}`,
      kind: 'drill',
      title: `Boss round: ${line.boss.title}`,
      context: line.title,
      href: `${lineHref}/boss`,
      dot,
      detail: line.boss.story,
      keywords: ['boss', 'quiz', line.short],
    });
  }
  const drills: readonly { slug: string; title: string; href: string; detail: string }[] = [
    {
      slug: 'flashcards',
      title: 'Flashcards',
      href: `${course.base}/practice/flashcards`,
      detail: 'Flashcards for every exam domain.',
    },
    {
      slug: 'sprint',
      title: 'Service sprint',
      href: `${course.base}/practice/sprint`,
      detail: 'A 60-second drill: match each requirement to the service that fits.',
    },
    {
      slug: 'mock',
      title: 'Mock exam',
      href: `${course.base}/practice/mock`,
      detail: '50 questions, weighted by exam domain, with a review of every miss.',
    },
  ];
  for (const drill of drills) {
    entries.push({
      id: `drill:${drill.slug}`,
      kind: 'drill',
      title: drill.title,
      context: 'Drills',
      href: drill.href,
      dot: 'bg-brand',
      detail: drill.detail,
      keywords: ['practice', 'drill'],
    });
  }
  return entries;
}

function pcaIndex(): SearchEntry[] {
  const entries = metroIndex(PCA);
  for (const study of CASE_STUDIES) {
    entries.push({
      id: `case:${study.slug}`,
      kind: 'drill',
      title: `Case study: ${study.company}`,
      context: 'Case studies',
      href: caseStudyHref(study.slug),
      dot: hueStyle(study.hue).fill,
      detail: study.tagline,
      keywords: [
        'case study',
        study.company,
        ...study.solutions.map((solution) => stripInline(solution.answer)),
        ...termsOf(study.overview),
      ],
    });
  }
  return entries;
}

function k8sIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const port of PORTS) {
    const dot = hueStyle(port.hue).fill;
    const portHref = `/k8s/ports/${port.slug}`;
    const code = portCode(port);
    entries.push({
      id: `port:${port.slug}`,
      kind: 'port',
      title: port.title,
      context: `${code} · ${port.tag}`,
      href: portHref,
      dot,
      detail: port.story,
      keywords: port.lessons.map((lesson) => lesson.title),
    });
    for (const lesson of port.lessons) {
      entries.push({
        id: `lesson:${port.slug}:${lesson.slug}`,
        kind: 'lesson',
        title: lesson.title,
        context: `${code} · ${port.title}`,
        href: lessonHref(port.slug, lesson.slug),
        dot,
        detail: stripInline(lesson.pain),
        keywords: [
          ...termsOf(lesson.body, lesson.fix, lesson.note ?? ''),
          ...lesson.files.map((file) => file.name),
          // The object kinds a file declares, so "NetworkPolicy" finds its lesson.
          ...new Set(
            lesson.files.flatMap((file) =>
              [...file.code.matchAll(/^kind: (\w+)$/gm)].map((match) => match[1] ?? ''),
            ),
          ),
        ],
      });
      if (lesson.lab.length > 0) {
        entries.push({
          id: `lab:${port.slug}:${lesson.slug}`,
          kind: 'lab',
          title: `Lab: ${lesson.title}`,
          context: `${code} · ${port.title}`,
          href: `${lessonHref(port.slug, lesson.slug)}#lab`,
          dot,
          detail: `Hands-on lab · ${lesson.lab.length} steps on your kind cluster`,
          keywords: ['lab', 'hands-on', ...termsOf(...lesson.lab.map((step) => step.text))],
        });
      }
    }
    entries.push({
      id: `mission:${port.slug}`,
      kind: 'drill',
      title: `Mission: ${port.mission.title}`,
      context: `${code} · ${port.title}`,
      href: `${portHref}/mission`,
      dot,
      detail: port.mission.brief,
      keywords: ['mission', ...termsOf(...port.mission.tasks)],
    });
    if (hasDrill(port.slug)) {
      entries.push({
        id: `drill:${port.slug}`,
        kind: 'drill',
        title: `Incident drill: ${port.title}`,
        context: `${code} · ${port.title}`,
        href: `${portHref}/drill`,
        dot,
        detail: 'The pager goes off. Read the output and find the cause.',
        keywords: ['incident', 'pager', ...incidentsFor(port.slug).map((item) => item.title)],
      });
    }
  }
  const drills: readonly { slug: string; title: string; detail: string; keywords?: string[] }[] = [
    { slug: 'flashcards', title: 'Flashcards', detail: 'Flashcards for every port.' },
    {
      slug: 'sprint',
      title: 'Object sprint',
      detail: 'A 60-second drill: match each situation to the Kubernetes object that fits.',
    },
    {
      slug: 'dojo',
      title: 'kubectl dojo',
      detail: 'Type the real command for each task.',
      keywords: DOJO.map((task) => task.answer),
    },
    {
      slug: 'cheatsheet',
      title: 'Cheatsheet',
      detail:
        'Docker commands beside their Kubernetes match, and every kubectl command of the labs.',
      keywords: ['kubectl', 'docker', 'commands'],
    },
    {
      slug: 'exam',
      title: 'Final exam',
      detail: '25 questions from every port: lesson checks and incidents.',
    },
  ];
  for (const drill of drills) {
    entries.push({
      id: `practice:${drill.slug}`,
      kind: 'drill',
      title: drill.title,
      context: 'Drills',
      href: `/k8s/practice/${drill.slug}`,
      dot: 'bg-brand',
      detail: drill.detail,
      keywords: ['practice', 'drill', ...(drill.keywords ?? [])],
    });
  }
  return entries;
}

function spotlightIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const act of ACTS) {
    const dot = hueStyle(act.hue).fill;
    const href = actHref(act.slug);
    const code = actCode(act);
    entries.push({
      id: `act:${act.slug}`,
      kind: 'act',
      title: act.title,
      context: `${code} · ${act.tag}`,
      href,
      dot,
      detail: act.story,
      keywords: act.lessons.map((lesson) => lesson.title),
    });
    for (const lesson of act.lessons) {
      entries.push({
        id: `lesson:${act.slug}:${lesson.slug}`,
        kind: 'lesson',
        title: lesson.title,
        context: `${code} · ${act.title}`,
        href: spotlightLessonHref(act.slug, lesson.slug),
        dot,
        detail: stripInline(lesson.pain),
        keywords: [
          ...termsOf(lesson.body, lesson.fix, lesson.note ?? ''),
          ...lesson.files.map((file) => file.name),
        ],
      });
      if (lesson.lab.length > 0) {
        entries.push({
          id: `lab:${act.slug}:${lesson.slug}`,
          kind: 'lab',
          title: `Practice: ${lesson.title}`,
          context: `${code} · ${act.title}`,
          href: `${spotlightLessonHref(act.slug, lesson.slug)}#lab`,
          dot,
          detail: `Speaking practice · ${lesson.lab.length} steps out loud`,
          keywords: ['practice', 'speak', ...termsOf(...lesson.lab.map((step) => step.text))],
        });
      }
    }
    entries.push({
      id: `mission:${act.slug}`,
      kind: 'drill',
      title: `Mission: ${act.mission.title}`,
      context: `${code} · ${act.title}`,
      href: `${href}/mission`,
      dot,
      detail: act.mission.brief,
      keywords: ['mission', ...termsOf(...act.mission.tasks)],
    });
    if (hasStageDrill(act.slug)) {
      entries.push({
        id: `drill:${act.slug}`,
        kind: 'drill',
        title: `Stage drill: ${act.title}`,
        context: `${code} · ${act.title}`,
        href: `${href}/drill`,
        dot,
        detail: 'Read what a speaker said and find what went wrong.',
        keywords: ['incident', 'stage', ...stageIncidentsFor(act.slug).map((item) => item.title)],
      });
    }
  }
  for (const room of ROOMS) {
    entries.push({
      id: `room:${room.id}`,
      kind: 'drill',
      title: room.title,
      context: 'Studio',
      href: roomHref(room.id),
      dot: 'bg-brand',
      detail: room.blurb,
      keywords: ['studio', 'practice', room.id],
    });
  }
  const drills: readonly { slug: string; title: string; detail: string; keywords?: string[] }[] = [
    { slug: 'flashcards', title: 'Flashcards', detail: 'Flashcards for every act.' },
    {
      slug: 'sprint',
      title: 'Phrase sprint',
      detail: 'A 60-second drill: pick the phrase that fits each moment on stage.',
    },
    {
      slug: 'dojo',
      title: 'Rewrite dojo',
      detail: 'Rewrite each line in simple, strong English.',
      keywords: REWRITE_DOJO.map((task) => task.task),
    },
    {
      slug: 'phrases',
      title: 'Phrase bank',
      detail: 'Ready phrases for every moment, and the habits to swap out.',
      keywords: PHRASE_GROUPS.flatMap((group) => [
        group.group,
        ...group.items.map((item) => item.phrase),
      ]),
    },
    {
      slug: 'exam',
      title: 'Final show',
      detail: '20 questions from every act: lesson checks, predictions and stage incidents.',
    },
  ];
  for (const drill of drills) {
    entries.push({
      id: `practice:${drill.slug}`,
      kind: 'drill',
      title: drill.title,
      context: 'Studio',
      href: `/spotlight/studio/${drill.slug}`,
      dot: 'bg-brand',
      detail: drill.detail,
      keywords: ['practice', 'drill', ...(drill.keywords ?? [])],
    });
  }
  return entries;
}

function agentsIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const station of STATIONS) {
    const dot = hueStyle(station.hue).fill;
    const stationHref = `/agents/stations/${station.slug}`;
    const code = stationCode(station);
    entries.push({
      id: `station:${station.slug}`,
      kind: 'station',
      title: station.title,
      context: `${code} · ${station.tag}`,
      href: stationHref,
      dot,
      detail: station.story,
      keywords: station.lessons.map((lesson) => lesson.title),
    });
    for (const lesson of station.lessons) {
      entries.push({
        id: `lesson:${station.slug}:${lesson.slug}`,
        kind: 'lesson',
        title: lesson.title,
        context: `${code} · ${station.title}`,
        href: agentsLessonHref(station.slug, lesson.slug),
        dot,
        detail: stripInline(lesson.pain),
        keywords: [
          ...termsOf(lesson.body, lesson.fix, lesson.note ?? ''),
          ...lesson.files.map((file) => file.name),
        ],
      });
      if (lesson.lab.length > 0) {
        entries.push({
          id: `lab:${station.slug}:${lesson.slug}`,
          kind: 'lab',
          title: `Lab: ${lesson.title}`,
          context: `${code} · ${station.title}`,
          href: `${agentsLessonHref(station.slug, lesson.slug)}#lab`,
          dot,
          detail: `Hands-on lab · ${lesson.lab.length} steps in your terminal`,
          keywords: ['lab', 'hands-on', ...termsOf(...lesson.lab.map((step) => step.text))],
        });
      }
    }
    entries.push({
      id: `mission:${station.slug}`,
      kind: 'drill',
      title: `Mission: ${station.mission.title}`,
      context: `${code} · ${station.title}`,
      href: `${stationHref}/mission`,
      dot,
      detail: station.mission.brief,
      keywords: ['mission', ...termsOf(...station.mission.tasks)],
    });
    if (hasAgentsDrill(station.slug)) {
      entries.push({
        id: `drill:${station.slug}`,
        kind: 'drill',
        title: `Incident drill: ${station.title}`,
        context: `${code} · ${station.title}`,
        href: `${stationHref}/drill`,
        dot,
        detail: 'Something broke during service. Read the logs and find the cause.',
        keywords: [
          'incident',
          'pager',
          ...agentsIncidentsFor(station.slug).map((item) => item.title),
        ],
      });
    }
  }
  const drills: readonly { slug: string; title: string; detail: string; keywords?: string[] }[] = [
    { slug: 'flashcards', title: 'Flashcards', detail: 'Flashcards for every station.' },
    {
      slug: 'sprint',
      title: 'Pick the tool',
      detail: 'A 60-second drill: match each situation to the ADK part that fits.',
    },
    {
      slug: 'dojo',
      title: 'CLI dojo',
      detail: 'Type the real command for each task.',
      keywords: AGENTS_DOJO.map((task) => task.answer),
    },
    {
      slug: 'cheatsheet',
      title: 'Cheatsheet',
      detail: 'Web app ideas beside their ADK match, and every command of the labs.',
      keywords: ['adk', 'gcloud', 'commands'],
    },
    {
      slug: 'exam',
      title: 'Final exam',
      detail: '25 questions from every station: lesson checks and incidents.',
    },
  ];
  for (const drill of drills) {
    entries.push({
      id: `practice:${drill.slug}`,
      kind: 'drill',
      title: drill.title,
      context: 'Drills',
      href: `/agents/practice/${drill.slug}`,
      dot: 'bg-brand',
      detail: drill.detail,
      keywords: ['practice', 'drill', ...(drill.keywords ?? [])],
    });
  }
  return entries;
}

const BUILDERS: Readonly<Record<CourseSlug, () => SearchEntry[]>> = {
  de: deIndex,
  gcp: () => metroIndex(GCP),
  k8s: k8sIndex,
  spotlight: spotlightIndex,
  'gcp-architect': pcaIndex,
  agents: agentsIndex,
};

const cache = new Map<CourseSlug, readonly SearchEntry[]>();

/** Every searchable item of a course. Built once per server process. */
export function searchIndex(course: CourseSlug): readonly SearchEntry[] {
  const cached = cache.get(course);
  if (cached !== undefined) return cached;
  const built = BUILDERS[course]();
  cache.set(course, built);
  return built;
}

/** The top-level entries to browse before the learner types: tracks, lines, ports, acts or kitchen stations. */
export function browseEntries(course: CourseSlug): readonly SearchEntry[] {
  return searchIndex(course).filter(
    (entry) =>
      entry.kind === 'track' ||
      entry.kind === 'line' ||
      entry.kind === 'port' ||
      entry.kind === 'act' ||
      // A metro station sits under its line; a kitchen station is a top level.
      (course === 'agents' && entry.kind === 'station'),
  );
}

/** Example searches for each course. Each one must find something; a test checks it. */
export const SEARCH_EXAMPLES: Readonly<Record<CourseSlug, readonly string[]>> = {
  de: ['window functions', 'SCD type 2', 'dbt incremental', 'watermarks', 'RAG', 'Prefect'],
  gcp: [
    'Bigtable row key',
    'CMEK',
    'Pub/Sub',
    'Dataflow',
    'BigQuery slots',
    'VPC Service Controls',
  ],
  k8s: ['rolling update', 'NetworkPolicy', 'readiness probe', 'Helm', 'CrashLoopBackOff', 'Spark'],
  spotlight: ['fillers', 'needful', 'word stress', 'answer first', 'panel', 'keynote'],
  'gcp-architect': [
    'Shared VPC',
    'RTO',
    'Apigee',
    'Interconnect',
    'Cloud Deploy',
    'EHR Healthcare',
  ],
  agents: ['tool', 'session state', 'evalset', 'MCP', 'Model Armor', 'Cloud Run'],
};

/** What a course's search finds, for the heading and the placeholder. */
export const SEARCH_SCOPE: Readonly<Record<CourseSlug, string>> = {
  de: 'topic, lesson, problem or lab',
  gcp: 'service, station or concept',
  k8s: 'object, command or lesson',
  spotlight: 'skill, phrase or lesson',
  'gcp-architect': 'service, station or case study',
  agents: 'idea, command or lesson',
};
