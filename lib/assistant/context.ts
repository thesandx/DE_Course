/**
 * Works out what the learner is looking at, from the page's path, so the AI
 * doubt assistant can answer about THIS lesson, problem or lab.
 *
 * The browser sends only the path. The text comes from the catalogue here, on
 * the server, so a caller cannot stuff a long prompt into the context and the
 * request stays small. An unknown path still gets the course-level context.
 *
 * Pure: no I/O. It imports the whole catalogue, so only the route handler uses it.
 */

import { getLesson as getAgentsLesson, getStation, stationCode } from '@/lib/course/agents/catalog';
import {
  getCompany,
  getLesson,
  getProblem,
  getTrack,
  problemsForTrack,
} from '@/lib/course/catalog';
import { getCaseStudy } from '@/lib/course/gcp-architect/catalog';
import { getLesson as getK8sLesson, getPort, portCode } from '@/lib/course/k8s/catalog';
import type { MetroCourse } from '@/lib/course/metro';
import { metroCourse } from '@/lib/course/metro-courses';
import { actCode, getAct, getLesson as getSpotlightLesson } from '@/lib/course/spotlight/catalog';
import { getRoom } from '@/lib/course/spotlight/rooms';

export interface PageContext {
  /** A few words for the panel's "Asking about" line, such as "Lesson: Window functions". */
  label: string;
  /** The page's text for the model, capped at `MAX_CONTEXT_CHARS`. */
  text: string;
}

/** About 3,000 tokens: enough for a full lesson, small enough to keep a question cheap. */
export const MAX_CONTEXT_CHARS = 12_000;

function cap(text: string): string {
  return text.length <= MAX_CONTEXT_CHARS
    ? text
    : `${text.slice(0, MAX_CONTEXT_CHARS)}\n\n[The page continues; the rest is cut to keep the question small.]`;
}

function bullets(items: readonly string[]): string {
  return items.map((item) => `- ${item}`).join('\n');
}

const DE_COURSE = 'the Data Engineering interview course (senior and staff loops)';

function deContext(segments: readonly string[]): PageContext {
  const [section, first, second] = segments;

  if (section === 'tracks' && first !== undefined && second !== undefined) {
    const found = getLesson(first, second);
    if (found !== undefined) {
      const { track, lesson } = found;
      const checks = lesson.checks.map(
        (check) => `Q: ${check.question}\nA: ${check.options[check.answer] ?? ''} (${check.why})`,
      );
      return {
        label: `Lesson: ${lesson.title}`,
        text: cap(
          `The learner is reading a lesson in ${DE_COURSE}.\n` +
            `Track: ${track.title}. Lesson: ${lesson.title}.\nGoal: ${lesson.summary}\n\n` +
            `LESSON TEXT (inline code is written «like this», code blocks are fenced with ~~~):\n${lesson.body}\n\n` +
            `QUICK CHECKS AT THE END OF THE LESSON:\n${checks.join('\n\n')}`,
        ),
      };
    }
  }

  if (section === 'tracks' && first !== undefined) {
    const track = getTrack(first);
    if (track !== undefined) {
      const problems = problemsForTrack(track.slug).map((problem) => problem.title);
      return {
        label: `Track: ${track.title}`,
        text: cap(
          `The learner is on a track page in ${DE_COURSE}.\nTrack: ${track.title}. ${track.summary}\n` +
            `Why it matters: ${track.why}\n\nLessons:\n${bullets(
              track.lessons.map((lesson) => `${lesson.title}: ${lesson.summary}`),
            )}\n\nPractice problems:\n${bullets(problems)}`,
        ),
      };
    }
  }

  if (section === 'problems' && first !== undefined) {
    const problem = getProblem(first);
    if (problem !== undefined) {
      return {
        label: `Problem: ${problem.title}`,
        text: cap(
          `The learner is working on an interview problem in ${DE_COURSE}.\n` +
            `Problem: ${problem.title} (${problem.kind}, ${problem.difficulty}).\n\n` +
            `QUESTION:\n${problem.prompt}\n\nHINTS (weakest first):\n${bullets(problem.hints)}\n\n` +
            `MODEL ANSWER (hidden until the learner reveals it; do not paste it unless they ask for the answer):\n${problem.answer}\n\n` +
            `SENIOR SIGNALS:\n${bullets(problem.signals)}\n\nFOLLOW-UPS:\n${bullets(problem.followUps)}`,
        ),
      };
    }
  }

  if (section === 'companies' && first !== undefined) {
    const company = getCompany(first);
    if (company !== undefined) {
      const rounds = company.rounds.map(
        (round) => `${round.name} (${round.minutes} min): ${round.focus}`,
      );
      return {
        label: `Loop guide: ${company.name}`,
        text: cap(
          `The learner is reading the ${company.name} interview loop guide in ${DE_COURSE}.\n` +
            `${company.summary}\n\n${company.overview}\n\nROUNDS:\n${bullets(rounds)}`,
        ),
      };
    }
  }

  return {
    label: 'DE course',
    text: `The learner is in ${DE_COURSE}, on a list or dashboard page. It covers SQL, data modeling, Spark, streaming, orchestration, system design, cloud and behavioral rounds.`,
  };
}

/** What each metro course covers, for the course-level context. */
const METRO_SCOPE: Readonly<Record<string, string>> = {
  gcp: 'It covers designing, ingesting, storing, analysing and operating data on Google Cloud.',
  'gcp-architect':
    'It covers designing, provisioning, securing, improving, implementing and operating solutions on Google Cloud, and the four exam case studies.',
};

function metroContext(course: MetroCourse, segments: readonly string[]): PageContext {
  const [section, first, second] = segments;
  const name = `the GCP ${course.words.exam} exam course`;

  if (section === 'labs' && first !== undefined) {
    const lab = course.getLab(first);
    if (lab !== undefined) {
      const steps = [...lab.steps, ...lab.cleanup].map((step, index) =>
        [
          `Step ${index + 1}: ${step.title}`,
          step.body,
          step.console === undefined ? '' : `Console: ${step.console}`,
          step.sql === undefined ? '' : `SQL:\n${step.sql}`,
          step.shell === undefined ? '' : `Cloud Shell:\n${step.shell}`,
          step.check === undefined ? '' : `Check: ${step.check}`,
        ]
          .filter((part) => part !== '')
          .join('\n'),
      );
      return {
        label: `Lab: ${lab.title}`,
        text: cap(
          `The learner is doing a hands-on lab in their own Google Cloud project, in ${name}.\n` +
            `Lab: ${lab.title}. Scenario: ${lab.scenario}\nCreates: ${lab.creates.join(', ')}\n\n${steps.join('\n\n')}`,
        ),
      };
    }
  }

  if (section === 'case-studies' && first !== undefined && course.slug === 'gcp-architect') {
    const study = getCaseStudy(first);
    if (study !== undefined) {
      const solutions = study.solutions.map(
        (solution) => `${solution.need}: ${solution.answer} (${solution.why})`,
      );
      return {
        label: `Case study: ${study.company}`,
        text: cap(
          `The learner is studying an exam case study in ${name}: ${study.company}, ${study.tagline}.\n` +
            `${study.overview}\n\nBUSINESS NEEDS:\n${bullets(study.business)}\n\n` +
            `TECHNICAL NEEDS:\n${bullets(study.technical)}\n\nNEEDS AND ANSWERS:\n${bullets(solutions)}\n\n` +
            `TRAPS:\n${bullets(study.traps)}`,
        ),
      };
    }
  }

  if (section === 'lines' && first !== undefined && second !== undefined && second !== 'boss') {
    const found = course.getStation(first, second);
    if (found !== undefined) {
      const { line, station } = found;
      const concepts = station.concepts.map((concept) => `### ${concept.title}\n${concept.body}`);
      const points = station.keyPoints.map(
        (point) => `${point.point}${point.more === undefined ? '' : ` ${point.more}`}`,
      );
      return {
        label: `Station ${station.code}: ${station.title}`,
        text: cap(
          `The learner is studying a station in ${name}.\nDomain: ${line.title}. ` +
            `Station ${station.code}: ${station.title}.\nMission: ${station.mission}\n\n` +
            `CONCEPTS:\n${concepts.join('\n\n')}\n\nKEY POINTS:\n${bullets(points)}`,
        ),
      };
    }
  }

  if (section === 'lines' && first !== undefined) {
    const line = course.getLine(first);
    if (line !== undefined) {
      return {
        label: `Domain: ${line.title}`,
        text: cap(
          `The learner is on exam domain ${line.number} (${line.weight}% of the exam) in ${name}: ${line.title}.\n` +
            `${line.intro}\n\nStations:\n${bullets(
              line.stations.map(
                (station) => `${station.code} ${station.title}: ${station.mission}`,
              ),
            )}`,
        ),
      };
    }
  }

  return {
    label: course.words.label,
    text: `The learner is in ${name}, on a list, practice or dashboard page. ${METRO_SCOPE[course.slug] ?? ''}`,
  };
}

const K8S_COURSE =
  'the Kubernetes course, a hands-on voyage that takes one image (tugboat) from a local kind cluster to GKE';

function k8sContext(segments: readonly string[]): PageContext {
  const [section, first, second] = segments;
  const port = section === 'ports' && first !== undefined ? getPort(first) : undefined;

  if (port !== undefined && second === 'mission') {
    return {
      label: `Mission: ${port.mission.title}`,
      text: cap(
        `The learner is doing the mission at the end of ${portCode(port)} (${port.title}) in ${K8S_COURSE}. ` +
          `They must do it without step-by-step help, so give hints before answers.\n` +
          `${port.mission.brief}\n\nTASKS:\n${bullets(port.mission.tasks)}`,
      ),
    };
  }

  if (port !== undefined && second !== undefined && second !== 'drill') {
    const found = getK8sLesson(port.slug, second);
    if (found !== undefined) {
      const { lesson } = found;
      const files = lesson.files.map((file) => `FILE ${file.name}:\n${file.code}`);
      const steps = lesson.lab.map((step, index) =>
        [
          `Step ${index + 1}: ${step.text}`,
          step.code === undefined ? '' : step.code,
          step.output === undefined ? '' : `Expected output:\n${step.output}`,
        ]
          .filter((part) => part !== '')
          .join('\n'),
      );
      return {
        label: `Lesson: ${lesson.title}`,
        text: cap(
          `The learner is studying a lesson in ${K8S_COURSE}. The labs run on a three-node kind cluster named kq.\n` +
            `${portCode(port)}: ${port.title}. Lesson: ${lesson.title}.\n` +
            `Problem: ${lesson.pain}\nFix: ${lesson.fix}\n\n${lesson.body}\n\n` +
            `${files.join('\n\n')}\n\nLAB:\n${steps.join('\n\n')}`,
        ),
      };
    }
  }

  if (port !== undefined) {
    return {
      label: `${portCode(port)}: ${port.title}`,
      text: cap(
        `The learner is at ${portCode(port)} (${port.title}: ${port.tag}) in ${K8S_COURSE}.\n${port.story}\n\nLessons:\n${bullets(
          port.lessons.map((lesson) => `${lesson.title}: ${lesson.pain}`),
        )}`,
      ),
    };
  }

  return {
    label: 'K8s course',
    text: `The learner is in ${K8S_COURSE}, on a list, practice or dashboard page. It covers pods, workloads, networking, config, storage, scaling, security, GitOps, Helm, and Spark and Airflow on Kubernetes.`,
  };
}

const SPOTLIGHT_COURSE =
  'Spotlight, a speaking course that helps a non-native tech professional speak simple, clear English on global stages (meetings, panels, podcasts, keynotes)';

function spotlightContext(segments: readonly string[]): PageContext {
  const [section, first, second] = segments;
  const act = section === 'acts' && first !== undefined ? getAct(first) : undefined;

  if (act !== undefined && second === 'mission') {
    return {
      label: `Mission: ${act.mission.title}`,
      text: cap(
        `The learner is doing the mission at the end of ${actCode(act)} (${act.title}) in ${SPOTLIGHT_COURSE}. ` +
          `They must do it on their own, so give hints before answers.\n` +
          `${act.mission.brief}\n\nTASKS:\n${bullets(act.mission.tasks)}`,
      ),
    };
  }

  if (act !== undefined && second !== undefined && second !== 'drill') {
    const found = getSpotlightLesson(act.slug, second);
    if (found !== undefined) {
      const { lesson } = found;
      const files = lesson.files.map((file) => `FILE ${file.name}:\n${file.text}`);
      const steps = lesson.lab.map((step, index) =>
        [
          `Step ${index + 1}: ${step.text}`,
          step.script === undefined ? '' : `Script:\n${step.script}`,
          step.result === undefined ? '' : `What they should hear:\n${step.result}`,
        ]
          .filter((part) => part !== '')
          .join('\n'),
      );
      return {
        label: `Lesson: ${lesson.title}`,
        text: cap(
          `The learner is studying a lesson in ${SPOTLIGHT_COURSE}. In scripts, "/" is a short pause and "//" a long pause.\n` +
            `${actCode(act)}: ${act.title}. Lesson: ${lesson.title}.\n` +
            `Problem: ${lesson.pain}\nFix: ${lesson.fix}\n\n${lesson.body}\n\n` +
            `${files.join('\n\n')}\n\nPRACTICE:\n${steps.join('\n\n')}`,
        ),
      };
    }
  }

  if (act !== undefined) {
    return {
      label: `${actCode(act)}: ${act.title}`,
      text: cap(
        `The learner is at ${actCode(act)} (${act.title}: ${act.tag}) in ${SPOTLIGHT_COURSE}.\n${act.story}\n\nLessons:\n${bullets(
          act.lessons.map((lesson) => `${lesson.title}: ${lesson.pain}`),
        )}`,
      ),
    };
  }

  const room = section === 'studio' && first !== undefined ? getRoom(first) : undefined;
  if (room !== undefined) {
    return {
      label: `Studio: ${room.title}`,
      text: `The learner is in the ${room.title} practice room of ${SPOTLIGHT_COURSE}. ${room.blurb}`,
    };
  }

  return {
    label: 'Spotlight course',
    text: `The learner is in ${SPOTLIGHT_COURSE}, on a list, practice or dashboard page. It covers plain words, voice and pace, answer-first structure, stories, boardroom updates, hosting a show and keynotes.`,
  };
}

const AGENTS_COURSE =
  'the course on building AI agents with the Google Agent Development Kit (ADK) in Python, where the learner builds Basil, the host agent of a restaurant called Larder & Line';

function agentsContext(segments: readonly string[]): PageContext {
  const [section, first, second] = segments;
  const station = section === 'stations' && first !== undefined ? getStation(first) : undefined;

  if (station !== undefined && second === 'mission') {
    return {
      label: `Mission: ${station.mission.title}`,
      text: cap(
        `The learner is doing the mission at the end of ${stationCode(station)} (${station.title}) in ${AGENTS_COURSE}. ` +
          `They must do it without step-by-step help, so give hints before answers.\n` +
          `${station.mission.brief}\n\nTASKS:\n${bullets(station.mission.tasks)}`,
      ),
    };
  }

  if (station !== undefined && second !== undefined && second !== 'drill') {
    const found = getAgentsLesson(station.slug, second);
    if (found !== undefined) {
      const { lesson } = found;
      const files = lesson.files.map((file) => `FILE ${file.name}:\n${file.code}`);
      const steps = lesson.lab.map((step, index) =>
        [
          `Step ${index + 1}: ${step.text}`,
          step.code === undefined ? '' : step.code,
          step.output === undefined ? '' : `Expected output:\n${step.output}`,
        ]
          .filter((part) => part !== '')
          .join('\n'),
      );
      return {
        label: `Lesson: ${lesson.title}`,
        text: cap(
          `The learner is studying a lesson in ${AGENTS_COURSE}. The labs run in the WSL terminal, in the folder ~/brigade.\n` +
            `${stationCode(station)}: ${station.title}. Lesson: ${lesson.title}.\n` +
            `Problem: ${lesson.pain}\nFix: ${lesson.fix}\n\n${lesson.body}\n\n` +
            `${files.join('\n\n')}\n\nLAB:\n${steps.join('\n\n')}`,
        ),
      };
    }
  }

  if (station !== undefined) {
    return {
      label: `${stationCode(station)}: ${station.title}`,
      text: cap(
        `The learner is at ${stationCode(station)} (${station.title}: ${station.tag}) in ${AGENTS_COURSE}.\n${station.story}\n\nLessons:\n${bullets(
          station.lessons.map((lesson) => `${lesson.title}: ${lesson.pain}`),
        )}`,
      ),
    };
  }

  return {
    label: 'ADK course',
    text: `The learner is in ${AGENTS_COURSE}, on a list, practice or dashboard page. It covers prompts and models, tools, grounding, sessions and memory, human approval, multi-agent teams, safety guards, evaluation, deployment on Cloud Run, MCP and A2A, and operations.`,
  };
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    // A malformed escape such as "%E0" names no page; keep it as typed.
    return segment;
  }
}

/** The context for a page path such as `/de/tracks/sql/window-functions`. */
export function contextForPath(path: string): PageContext {
  const segments = (path.split(/[?#]/)[0] ?? '')
    .split('/')
    .filter((segment) => segment !== '')
    .map((segment) => decode(segment).slice(0, 120));
  const [course, ...rest] = segments;
  if (course === 'de') return deContext(rest);
  const metro = metroCourse(course);
  if (metro !== undefined) return metroContext(metro, rest);
  if (course === 'k8s') return k8sContext(rest);
  if (course === 'spotlight') return spotlightContext(rest);
  if (course === 'agents') return agentsContext(rest);
  return {
    label: 'Loop Ready',
    text: 'The learner is on the course hub or their profile. The courses are data engineering interview prep, the GCP Professional Data Engineer exam, the GCP Professional Cloud Architect exam, Kubernetes for data engineers, building AI agents with Google ADK, and Spotlight, a course on speaking simple English on global tech stages.',
  };
}
