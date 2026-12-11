import { describe, expect, it } from 'vitest';

import { parseInline, parseMarkdown } from '@/lib/course/markdown';
import { EMPTY_PROGRESS, type ProgressRecord } from '@/lib/course/progress';
import { ROOM_IDS } from '@/types/spotlight';

import {
  actCode,
  actProgress,
  ACTS,
  allLessons,
  cardId,
  CARDS,
  cardsFor,
  DOJO,
  dojoId,
  drillId,
  EXAM_PASS_ID,
  EXAM_QUESTIONS,
  examQuestionsFor,
  getAct,
  getLesson,
  hasDrill,
  incidentQuestion,
  INCIDENTS,
  incidentsFor,
  isKnownSpotlightItem,
  lessonId,
  lessonXp,
  missionId,
  nextLesson,
  PHRASE_GROUPS,
  PHRASE_SWAPS,
  rankFor,
  ROOMS,
  seasonProgress,
  spotlightTotalXp,
  spotlightXpForItem,
  SPRINT,
  sprintId,
} from './catalog';
import { isRewriteRight, normalizeRewrite, rewriteHint, rewriteScore } from './rewrite-check';
import { getRoom, roomHref, studioWinId } from './rooms';
import { summarizeSpotlight } from './summary';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TODAY = '2026-12-11';

/** True when the text has no HTML tag or entity left over from the source page. */
function clean(text: string): boolean {
  return (
    !/<\/?(p|b|i|em|strong|code|ul|ol|li|h4|table|tr|td|th|div|span|br)[\s>/]/.test(text) &&
    !/&(amp|lt|gt|nbsp|quot|#\d+);/.test(text)
  );
}

function allDone(): ProgressRecord {
  const ids = [
    ...allLessons().map((ref) => lessonId(ref.act.slug, ref.lesson.slug)),
    ...ACTS.map((act) => missionId(act.slug)),
    ...ACTS.filter((act) => hasDrill(act.slug)).map((act) => drillId(act.slug)),
    ...cardsFor().map((card) => card.id),
    ...DOJO.map((_, index) => dojoId(index)),
    ...ROOMS.map((room) => studioWinId(room.win.id)),
    sprintId(10),
    sprintId(20),
    EXAM_PASS_ID,
  ];
  return { done: Object.fromEntries(ids.map((id) => [id, TODAY])), days: { [TODAY]: ids.length } };
}

describe('Spotlight catalogue integrity', () => {
  it('has 8 acts in season order with unique, URL-safe slugs', () => {
    expect(ACTS.map((act) => act.slug)).toEqual([
      'greenroom',
      'plain',
      'voice',
      'structure',
      'story',
      'boardroom',
      'host',
      'keynote',
    ]);
    expect(ACTS.map((act) => act.number)).toEqual(ACTS.map((_, index) => index));
    for (const act of ACTS) {
      expect(act.slug).toMatch(SLUG);
      expect(act.story.length, act.slug).toBeGreaterThan(40);
      expect(act.cooldown.trim(), act.slug).not.toBe('');
      expect(act.mission.tasks.length, act.slug).toBeGreaterThan(0);
      expect(act.mission.solution.trim(), act.slug).not.toBe('');
    }
    expect(actCode(ACTS[2] ?? ACTS[0]!)).toBe('Act 2');
  });

  it('has 25 lessons with slugs that do not clash with the mission and drill routes', () => {
    expect(allLessons()).toHaveLength(25);
    for (const act of ACTS) {
      const slugs = act.lessons.map((lesson) => lesson.slug);
      expect(new Set(slugs).size, act.slug).toBe(slugs.length);
      for (const slug of slugs) {
        expect(slug).toMatch(SLUG);
        expect(['mission', 'drill']).not.toContain(slug);
      }
    }
  });

  it('gives every lesson a story, a body, practice and at least one check with real answers', () => {
    for (const { lesson } of allLessons()) {
      expect(lesson.pain.length, lesson.slug).toBeGreaterThan(20);
      expect(lesson.fix.length, lesson.slug).toBeGreaterThan(20);
      expect(parseMarkdown(lesson.body).length, lesson.slug).toBeGreaterThan(0);
      expect(lesson.lab.length, lesson.slug).toBeGreaterThan(0);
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
      for (const [today, stage] of lesson.bridge) {
        expect(today.trim(), lesson.slug).not.toBe('');
        expect(stage.trim(), lesson.slug).not.toBe('');
      }
    }
  });

  it('has practice steps with text, and predictions with real answers', () => {
    for (const { lesson } of allLessons()) {
      for (const step of lesson.lab) {
        expect(step.text.trim(), lesson.slug).not.toBe('');
        if (step.predict !== undefined) {
          expect(step.predict.answers.length, step.predict.prompt).toBeGreaterThan(0);
          for (const answer of step.predict.answers) {
            expect(step.predict.options[answer], step.predict.prompt).toBeDefined();
          }
        }
      }
    }
  });

  it('opens each studio room from exactly one lesson of its own act', () => {
    expect(ROOMS.map((room) => room.id).sort()).toEqual([...ROOM_IDS].sort());
    const winIds = ROOMS.map((room) => room.win.id);
    expect(new Set(winIds).size).toBe(winIds.length);
    for (const room of ROOMS) {
      const lessons = allLessons().filter((ref) => ref.lesson.room === room.id);
      expect(lessons, room.id).toHaveLength(1);
      expect(lessons[0]?.act.slug, room.id).toBe(room.act);
      expect(room.win.target.trim(), room.id).not.toBe('');
      expect(getRoom(room.id)).toBe(room);
      expect(roomHref(room.id)).toBe(`/spotlight/studio/${room.id}`);
    }
    expect(getRoom('sprint')).toBeUndefined();
  });

  it('has 36 stage incidents on real acts, each with a real answer and a transcript', () => {
    expect(INCIDENTS).toHaveLength(36);
    for (const incident of INCIDENTS) {
      expect(getAct(incident.act), incident.title).toBeDefined();
      expect(incident.transcript.trim(), incident.title).not.toBe('');
      expect(incident.answers.length, incident.title).toBeGreaterThan(0);
      for (const answer of incident.answers) expect(incident.options[answer]).toBeDefined();
      expect(new Set(incident.options).size, incident.title).toBe(incident.options.length);
    }
    for (const act of ACTS) {
      expect(incidentsFor(act.slug).length, act.slug).toBeGreaterThanOrEqual(3);
    }
    const first = INCIDENTS[0];
    if (first !== undefined) {
      expect(incidentQuestion(first)).toMatchObject({
        station: first.act,
        code: first.transcript,
      });
    }
  });

  it('has enough exam questions for a full exam', () => {
    const total = ACTS.reduce((sum, act) => sum + examQuestionsFor(act.slug).length, 0);
    expect(total).toBeGreaterThanOrEqual(EXAM_QUESTIONS * 3);
    expect(examQuestionsFor('nowhere')).toEqual([]);
  });

  it('has cards, sprint rounds and phrases that are complete', () => {
    expect(CARDS).toHaveLength(46);
    for (const card of CARDS) expect(getAct(card.act), card.front).toBeDefined();
    expect(cardsFor('voice').map((card) => card.id)[0]).toBe(cardId('voice', 0));
    expect(SPRINT).toHaveLength(46);
    for (const round of SPRINT) {
      const options = [round.answer, ...round.distractors];
      expect(new Set(options).size, round.scenario).toBe(options.length);
      expect(options.length, round.scenario).toBeGreaterThanOrEqual(3);
    }
    expect(PHRASE_GROUPS).toHaveLength(10);
    expect(PHRASE_SWAPS).toHaveLength(32);
    for (const group of PHRASE_GROUPS) expect(group.items.length, group.group).toBeGreaterThan(2);
    for (const swap of PHRASE_SWAPS) expect(swap.prefer.trim(), swap.avoid).not.toBe('');
  });

  it('carries no HTML over from the source page', () => {
    const texts: string[] = [];
    for (const act of ACTS) {
      texts.push(act.title, act.tag, act.story, act.mission.brief, ...act.mission.tasks);
      for (const lesson of act.lessons) {
        texts.push(lesson.title, lesson.pain, lesson.fix, lesson.body, lesson.note ?? '');
        for (const step of lesson.lab) {
          texts.push(step.text, step.script ?? '', step.result ?? '', step.predict?.prompt ?? '');
        }
        for (const check of lesson.checks) texts.push(check.prompt, check.why);
        for (const file of lesson.files) texts.push(file.text);
        texts.push(...lesson.bridge.flat());
      }
    }
    for (const incident of INCIDENTS) {
      texts.push(incident.prompt, incident.why, incident.transcript, ...incident.options);
    }
    for (const card of CARDS) texts.push(card.front, card.back);
    for (const task of DOJO) texts.push(task.task, task.answer, task.output);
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

  it('links only to pages of the course', () => {
    const links = allLessons().flatMap(({ lesson }) =>
      [...lesson.body.matchAll(/\]\((\/[^)]*)\)/g)].map((match) => match[1] ?? ''),
    );
    for (const link of links) {
      expect(link, link).toMatch(/^\/spotlight\/(studio\/[a-z]+|acts\/[a-z-]+(\/[a-z0-9-]+)?)$/);
    }
  });
});

describe('the rewrite dojo', () => {
  it('accepts its own answer for every task, in any case', () => {
    expect(DOJO).toHaveLength(28);
    for (const task of DOJO) {
      for (const pattern of task.need) expect(() => new RegExp(pattern, 'i')).not.toThrow();
      expect(isRewriteRight(task, task.answer), task.task).toBe(true);
      expect(isRewriteRight(task, `  ${task.answer.toUpperCase()}  `), task.task).toBe(true);
    }
  });

  it('rejects an empty rewrite and the original habit', () => {
    const task = DOJO[0];
    if (task === undefined) throw new Error('no dojo task');
    expect(isRewriteRight(task, '   ')).toBe(false);
    expect(isRewriteRight(task, 'Please do the needful.')).toBe(false);
    expect(isRewriteRight(task, 'Could you take care of this, please?')).toBe(true);
    expect(rewriteScore(task, 'Please do the needful.').passed).toBeLessThan(task.need.length);
    expect(normalizeRewrite('  a \n  b ')).toBe('a b');
    expect(rewriteHint(task, 2)).toMatch(/…$/);
  });
});

describe('Spotlight game rules', () => {
  it('prices every kind of item and nothing else', () => {
    const ref = getLesson('voice', 'pace-and-pause');
    if (ref === undefined) throw new Error('no lesson');
    expect(spotlightXpForItem('lesson:voice:pace-and-pause')).toBe(lessonXp(ref.lesson));
    expect(spotlightXpForItem('mission:voice')).toBe(60);
    expect(spotlightXpForItem('drill:voice')).toBe(100);
    expect(spotlightXpForItem('card:voice:0')).toBe(2);
    expect(spotlightXpForItem('card:voice:999')).toBe(0);
    expect(spotlightXpForItem('card:voice:01')).toBe(0);
    expect(spotlightXpForItem('dojo:0')).toBe(5);
    expect(spotlightXpForItem(`dojo:${DOJO.length}`)).toBe(0);
    expect(spotlightXpForItem('sprint:10')).toBe(25);
    expect(spotlightXpForItem('sprint:15')).toBe(0);
    expect(spotlightXpForItem('studio:mic-80')).toBe(25);
    expect(spotlightXpForItem('studio:mic')).toBe(0);
    expect(spotlightXpForItem(EXAM_PASS_ID)).toBe(250);
    for (const id of ['lesson:voice:nope', 'mission:nope', 'port:x', 'exam', 'a:b:c:d']) {
      expect(isKnownSpotlightItem(id), id).toBe(false);
    }
    expect(getLesson('nope', 'x')).toBeUndefined();
  });

  it('needs nearly all the XP for the top rank', () => {
    const total = spotlightTotalXp(allDone().done);
    expect(rankFor(0)).toMatchObject({ number: 1, title: 'Babbler', to: 100 });
    expect(rankFor(total)).toMatchObject({ title: 'Global Stage Legend', to: null });
    expect(rankFor(Math.round(total * 0.9)).title).not.toBe('Global Stage Legend');
  });

  it('opens the drill after the lessons and clears an act after all three parts', () => {
    const act = getAct('boardroom');
    if (act === undefined) throw new Error('no act');
    expect(actProgress(act, {})).toMatchObject({ drillOpen: false, cleared: false, ratio: 0 });
    const lessons = Object.fromEntries(
      act.lessons.map((lesson) => [lessonId(act.slug, lesson.slug), TODAY]),
    );
    expect(actProgress(act, lessons)).toMatchObject({ drillOpen: true, cleared: false });
    const all = { ...lessons, [missionId(act.slug)]: TODAY, [drillId(act.slug)]: TODAY };
    expect(actProgress(act, all)).toMatchObject({ cleared: true, ratio: 1 });
    expect(seasonProgress({})).toBe(0);
    expect(seasonProgress(allDone().done)).toBe(1);
    expect(nextLesson({})?.lesson.slug).toBe('baseline-take');
    expect(nextLesson(allDone().done)).toBeUndefined();
  });
});

describe('summarizeSpotlight', () => {
  it('starts a new learner at zero', () => {
    const summary = summarizeSpotlight(EMPTY_PROGRESS, TODAY);
    expect(summary).toMatchObject({
      xp: 0,
      streak: 0,
      lessonsDone: 0,
      lessonsTotal: 25,
      actsCleared: 0,
      actsTotal: 8,
      studioWins: 0,
      studioTotal: 8,
      examPassed: false,
      season: 0,
      recent: [],
    });
  });

  it('counts a finished season and names recent items', () => {
    const summary = summarizeSpotlight(allDone(), TODAY);
    expect(summary).toMatchObject({
      lessonsDone: 25,
      actsCleared: 8,
      studioWins: 8,
      examPassed: true,
      season: 1,
      streak: 1,
    });
    expect(summary.xp).toBe(spotlightTotalXp(allDone().done));
    expect(summary.recent.length).toBeGreaterThan(0);
    for (const item of summary.recent) expect(item.href).toMatch(/^\/spotlight\//);
  });
});
