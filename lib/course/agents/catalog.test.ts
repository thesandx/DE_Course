import { describe, expect, it } from 'vitest';

import { isCommandRight, normalizeCommand } from '@/lib/course/k8s/dojo-check';
import { parseInline, parseMarkdown } from '@/lib/course/markdown';
import { EMPTY_PROGRESS, type ProgressRecord } from '@/lib/course/progress';

import {
  agentsTotalXp,
  agentsXpForItem,
  allLessons,
  cardId,
  CARDS,
  cardsFor,
  courseProgress,
  DOJO,
  DOJO_ALIASES,
  dojoId,
  drillId,
  EXAM_PASS_ID,
  EXAM_QUESTIONS,
  examQuestionsFor,
  getLesson,
  getStation,
  hasDrill,
  incidentQuestion,
  INCIDENTS,
  incidentsFor,
  isKnownAgentsItem,
  lessonId,
  lessonXp,
  missionId,
  nextLesson,
  rankFor,
  SPRINT,
  sprintId,
  stationCode,
  stationProgress,
  STATIONS,
} from './catalog';
import { COMMANDS, ROSETTA } from './cheatsheet';
import { fileCommand, missionTicks, stepFile, stepPlace, stepTick } from './lab';
import { summarizeAgents } from './summary';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TODAY = '2026-11-01';

/** True when the text has no HTML tag or entity left over from the source page. */
function clean(text: string): boolean {
  return (
    !/<\/?(p|b|i|em|strong|code|ul|ol|li|h4|table|tr|td|th|div|span|br)[\s>/]/.test(text) &&
    !/&(amp|lt|gt|nbsp|quot|#\d+);/.test(text)
  );
}

function allDone(): ProgressRecord {
  const ids = [
    ...allLessons().map((ref) => lessonId(ref.station.slug, ref.lesson.slug)),
    ...STATIONS.map((station) => missionId(station.slug)),
    ...STATIONS.filter((station) => hasDrill(station.slug)).map((station) => drillId(station.slug)),
    ...cardsFor().map((card) => card.id),
    ...DOJO.map((_, index) => dojoId(index)),
    sprintId(10),
    sprintId(20),
    EXAM_PASS_ID,
  ];
  return { done: Object.fromEntries(ids.map((id) => [id, TODAY])), days: { [TODAY]: ids.length } };
}

describe('agents catalogue integrity', () => {
  it('has 13 stations in study order with unique, URL-safe slugs', () => {
    expect(STATIONS).toHaveLength(13);
    expect(STATIONS.map((station) => station.number)).toEqual(STATIONS.map((_, index) => index));
    expect(new Set(STATIONS.map((station) => station.slug)).size).toBe(13);
    for (const station of STATIONS) {
      expect(station.slug).toMatch(SLUG);
      expect(station.cleanup.trim(), station.slug).not.toBe('');
      expect(station.mission.tasks.length, station.slug).toBeGreaterThan(0);
      expect(station.mission.solution.trim(), station.slug).not.toBe('');
    }
    expect(stationCode(STATIONS[3] ?? STATIONS[0]!)).toBe('Station 3');
  });

  it('has 33 lessons with slugs that do not clash with the mission and drill routes', () => {
    const lessons = allLessons();
    expect(lessons).toHaveLength(33);
    for (const station of STATIONS) {
      const slugs = station.lessons.map((lesson) => lesson.slug);
      expect(new Set(slugs).size, station.slug).toBe(slugs.length);
      for (const slug of slugs) {
        expect(slug).toMatch(SLUG);
        expect(['mission', 'drill']).not.toContain(slug);
      }
    }
  });

  it('gives every lesson a story, a body and at least one check with real answers', () => {
    for (const { lesson } of allLessons()) {
      expect(lesson.pain.length, lesson.slug).toBeGreaterThan(20);
      expect(lesson.fix.length, lesson.slug).toBeGreaterThan(20);
      expect(parseMarkdown(lesson.body).length, lesson.slug).toBeGreaterThan(0);
      expect(lesson.checks.length, lesson.slug).toBeGreaterThan(0);
      for (const check of lesson.checks) {
        if (check.type === 'choice') {
          expect(check.answers.length, check.prompt).toBeGreaterThan(0);
          for (const answer of check.answers) expect(check.options[answer]).toBeDefined();
          expect(new Set(check.options).size, check.prompt).toBe(check.options.length);
        } else if (check.type === 'match') {
          expect(check.pairs.length, check.prompt).toBeGreaterThan(1);
          const rights = check.pairs.map(([, right]) => right);
          expect(new Set(rights).size, check.prompt).toBe(rights.length);
        } else {
          expect(check.steps.length, check.prompt).toBeGreaterThan(1);
        }
      }
    }
  });

  it('has lab steps that name real files and predictions with real answers', () => {
    for (const { lesson } of allLessons()) {
      const names = lesson.files.map((file) => file.name);
      expect(new Set(names).size, lesson.slug).toBe(names.length);
      for (const step of lesson.lab) {
        expect(step.text.trim(), lesson.slug).not.toBe('');
        if (step.file !== undefined)
          expect(names, `${lesson.slug}: ${step.file}`).toContain(step.file);
        // A bash step would paste a whole file over the learner's own work.
        expect(stepFile(lesson, step)?.reference ?? false, `${lesson.slug}: ${step.file}`).toBe(
          false,
        );
        if (step.predict !== undefined) {
          for (const answer of step.predict.answers) {
            expect(step.predict.options[answer], step.predict.prompt).toBeDefined();
          }
        }
      }
    }
  });

  it('notes only lines that are in the file', () => {
    for (const { lesson } of allLessons()) {
      for (const file of lesson.files) {
        for (const [line] of file.notes) {
          expect(file.code.includes(line), `${lesson.slug} ${file.name}: ${line}`).toBe(true);
        }
      }
    }
  });

  it('has 65 incidents on real stations, each with a real answer and output to read', () => {
    expect(INCIDENTS).toHaveLength(65);
    for (const incident of INCIDENTS) {
      expect(getStation(incident.station), incident.title).toBeDefined();
      expect(incident.code.trim(), incident.title).not.toBe('');
      expect(incident.answers.length, incident.title).toBeGreaterThan(0);
      for (const answer of incident.answers) expect(incident.options[answer]).toBeDefined();
      expect(new Set(incident.options).size, incident.title).toBe(incident.options.length);
    }
    expect(hasDrill('nowhere')).toBe(false);
    for (const station of STATIONS) {
      expect(incidentsFor(station.slug).length, station.slug).toBe(5);
    }
    const first = INCIDENTS[0];
    if (first !== undefined) {
      expect(incidentQuestion(first)).toMatchObject({ station: first.station, code: first.code });
    }
  });

  it('has enough exam questions for a full exam', () => {
    const total = STATIONS.reduce((sum, station) => sum + examQuestionsFor(station.slug).length, 0);
    expect(total).toBeGreaterThanOrEqual(EXAM_QUESTIONS * 3);
    expect(examQuestionsFor('nowhere')).toEqual([]);
  });

  it('has cards, sprint rounds and cheatsheet rows that are complete', () => {
    expect(CARDS).toHaveLength(65);
    for (const card of CARDS) expect(getStation(card.station), card.front).toBeDefined();
    expect(cardsFor('tools').map((card) => card.id)[0]).toBe(cardId('tools', 0));
    expect(SPRINT).toHaveLength(45);
    for (const round of SPRINT) {
      const options = [round.answer, ...round.distractors];
      expect(new Set(options).size, round.scenario).toBe(options.length);
      expect(options.length, round.scenario).toBeGreaterThanOrEqual(3);
    }
    expect(ROSETTA.length).toBeGreaterThan(10);
    expect(COMMANDS.flatMap((group) => group.items).length).toBeGreaterThan(20);
  });

  it('carries no HTML over from the source page', () => {
    const texts: string[] = [];
    for (const station of STATIONS) {
      texts.push(
        station.title,
        station.tag,
        station.story,
        station.mission.brief,
        ...station.mission.tasks,
      );
      for (const lesson of station.lessons) {
        texts.push(lesson.title, lesson.pain, lesson.fix, lesson.body, lesson.note ?? '');
        for (const step of lesson.lab) texts.push(step.text, step.predict?.prompt ?? '');
        for (const check of lesson.checks) texts.push(check.prompt, check.why);
        for (const file of lesson.files) texts.push(...file.notes.map(([, note]) => note));
      }
    }
    for (const incident of INCIDENTS)
      texts.push(incident.prompt, incident.why, ...incident.options);
    for (const card of CARDS) texts.push(card.front, card.back);
    for (const text of texts) expect(clean(text), text.slice(0, 80)).toBe(true);
  });

  it('parses every lesson body with closed inline markers', () => {
    for (const { lesson } of allLessons()) {
      for (const block of parseMarkdown(lesson.body)) {
        if (block.kind !== 'paragraph') continue;
        const plain = parseInline(block.text)
          .filter((run) => run.kind === 'text')
          .map((run) => run.text)
          .join('');
        expect(plain.includes('**'), `${lesson.slug}: ${block.text.slice(0, 60)}`).toBe(false);
        expect(/[«»]/.test(plain), `${lesson.slug}: ${block.text.slice(0, 60)}`).toBe(false);
      }
    }
  });
});

describe('the command dojo', () => {
  it('accepts its own answer for every task, and the g alias', () => {
    expect(DOJO).toHaveLength(34);
    for (const task of DOJO) {
      expect(isCommandRight(task, task.answer, DOJO_ALIASES), task.task).toBe(true);
      const short = `$  ${task.answer.replace(/^gcloud /, 'g ')}`;
      expect(isCommandRight(task, short, DOJO_ALIASES), task.task).toBe(true);
      expect(isCommandRight(task, 'ls', DOJO_ALIASES), task.task).toBe(false);
    }
  });

  it('does not lend the kubectl alias to this course', () => {
    expect(normalizeCommand('g config list', DOJO_ALIASES)).toBe('gcloud config list');
    expect(normalizeCommand('k get pods', DOJO_ALIASES)).toBe('k get pods');
    expect(normalizeCommand('constructor x', DOJO_ALIASES)).toBe('constructor x');
  });
});

describe('lab helpers', () => {
  it('writes a file with a quoted heredoc in the project folder', () => {
    const command = fileCommand({ name: 'basil/agent.py', code: 'x = "$HOME"', notes: [] });
    expect(command).toContain('mkdir -p ~/brigade/basil && cd ~/brigade');
    expect(command).toContain("cat <<'EOF' > basil/agent.py");
    expect(command.endsWith('\nEOF')).toBe(true);
    expect(fileCommand({ name: 'main.py', code: 'a', notes: [] })).toContain(
      'mkdir -p ~/brigade && cd ~/brigade',
    );
  });

  it('never writes a file whose own text would close the heredoc', () => {
    for (const { lesson } of allLessons()) {
      for (const file of lesson.files) {
        expect(file.code.split('\n'), `${lesson.slug} ${file.name}`).not.toContain('EOF');
      }
    }
  });

  it('marks every file that no step writes as a reference', () => {
    for (const { lesson } of allLessons()) {
      const written = new Set(lesson.lab.map((step) => step.file));
      for (const file of lesson.files) {
        expect(file.reference ?? false, `${lesson.slug} ${file.name}`).toBe(
          !written.has(file.name),
        );
      }
    }
  });

  it('names where a step runs, and gives each step a tick', () => {
    expect(stepFile(allLessons()[0]!.lesson, { text: 'x' })).toBeUndefined();
    expect(stepPlace({ text: 'x' })).toBe('WSL · bash');
    expect(stepPlace({ text: 'x', secondTerminal: true })).toBe('WSL · terminal 2');
    expect(stepPlace({ text: 'x', cloud: true })).toMatch(/gcloud/);
    expect(stepTick(0)).toBe('step-1');
    const station = STATIONS[0]!;
    expect(missionTicks(station).tasks).toHaveLength(station.mission.tasks.length);
    expect(missionTicks(station).cleanup).toBe('cleanup');
  });
});

describe('agents game rules', () => {
  it('prices every kind of item and nothing else', () => {
    const ref = getLesson('tools', 'function-tools');
    if (ref === undefined) throw new Error('no lesson');
    expect(agentsXpForItem('lesson:tools:function-tools')).toBe(lessonXp(ref.lesson));
    expect(agentsXpForItem('mission:tools')).toBe(60);
    expect(agentsXpForItem('drill:tools')).toBe(100);
    expect(agentsXpForItem('drill:capstone')).toBe(100);
    expect(agentsXpForItem('card:tools:0')).toBe(2);
    expect(agentsXpForItem('card:tools:999')).toBe(0);
    expect(agentsXpForItem('card:tools:01')).toBe(0);
    expect(agentsXpForItem('dojo:0')).toBe(5);
    expect(agentsXpForItem(`dojo:${DOJO.length}`)).toBe(0);
    expect(agentsXpForItem('sprint:10')).toBe(25);
    expect(agentsXpForItem('sprint:15')).toBe(0);
    expect(agentsXpForItem(EXAM_PASS_ID)).toBe(250);
    for (const id of ['lesson:tools:nope', 'mission:nope', 'station:x', 'exam', 'a:b:c:d']) {
      expect(isKnownAgentsItem(id), id).toBe(false);
    }
    expect(getLesson('nope', 'x')).toBeUndefined();
  });

  it('needs nearly all the XP for the top rank', () => {
    const total = agentsTotalXp(allDone().done);
    expect(rankFor(0)).toMatchObject({ number: 1, title: 'Plongeur', to: 150 });
    expect(rankFor(total)).toMatchObject({ title: 'Chef-patron', to: null });
    expect(rankFor(Math.round(total * 0.85)).title).not.toBe('Chef-patron');
  });

  it('opens the drill after the lessons and clears a station after all three parts', () => {
    const station = getStation('safety');
    if (station === undefined) throw new Error('no station');
    expect(stationProgress(station, {})).toMatchObject({
      drillOpen: false,
      cleared: false,
      ratio: 0,
    });
    const lessons = Object.fromEntries(
      station.lessons.map((lesson) => [lessonId(station.slug, lesson.slug), TODAY]),
    );
    expect(stationProgress(station, lessons)).toMatchObject({ drillOpen: true, cleared: false });
    const all = { ...lessons, [missionId(station.slug)]: TODAY, [drillId(station.slug)]: TODAY };
    expect(stationProgress(station, all)).toMatchObject({ cleared: true, ratio: 1 });
    expect(courseProgress({})).toBe(0);
    expect(courseProgress(allDone().done)).toBe(1);
    expect(nextLesson({})?.lesson.slug).toBe(STATIONS[0]?.lessons[0]?.slug);
    expect(nextLesson(allDone().done)).toBeUndefined();
  });
});

describe('summarizeAgents', () => {
  it('starts a new learner at zero', () => {
    const summary = summarizeAgents(EMPTY_PROGRESS, TODAY);
    expect(summary).toMatchObject({
      xp: 0,
      streak: 0,
      lessonsDone: 0,
      lessonsTotal: 33,
      stationsCleared: 0,
      stationsTotal: 13,
      examPassed: false,
      course: 0,
    });
    expect(summary.rank.title).toBe('Plongeur');
    expect(summary.recent).toEqual([]);
  });

  it('counts everything for a learner who finished the course', () => {
    const summary = summarizeAgents(allDone(), TODAY);
    expect(summary).toMatchObject({
      lessonsDone: 33,
      missionsDone: 13,
      drillsPassed: 13,
      drillsTotal: 13,
      stationsCleared: 13,
      cardsKnown: 65,
      dojoSolved: 34,
      examPassed: true,
      course: 1,
      streak: 1,
    });
    expect(summary.rank.title).toBe('Chef-patron');
    expect(summary.recent.length).toBeGreaterThan(0);
  });
});
