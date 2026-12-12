import { describe, expect, it } from 'vitest';

import { GCP } from '@/lib/course/gcp/catalog';
import { parseInline, parseMarkdown } from '@/lib/course/markdown';
import {
  BOSS_XP,
  bossId,
  CARD_XP,
  MOCK_PASS_ID,
  MOCK_XP,
  stationId,
  stationXp,
} from '@/lib/course/metro';

import {
  CASE_QUESTIONS,
  CASE_SHARE,
  CASE_STUDIES,
  CASE_XP,
  caseId,
  caseProgress,
  caseStudyHref,
  getCaseStudy,
  MOCK_CASE_STUDIES,
  mockCaseGroups,
  PCA,
} from './catalog';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** True when the text has no HTML tag, backtick or template marker. */
function clean(text: string): boolean {
  return (
    !/<\/?(p|b|i|code|ul|ol|li|h4|table|tr|td|th|div|span)[\s>]/.test(text) &&
    !text.includes('`') &&
    !text.includes('${')
  );
}

describe('PCA catalogue integrity', () => {
  it('has six lines in exam order whose weights add up to 100', () => {
    expect(PCA.lines.map((line) => line.slug)).toEqual([
      'design',
      'provision',
      'security',
      'processes',
      'implementation',
      'operations',
    ]);
    expect(PCA.lines.reduce((sum, line) => sum + line.weight, 0)).toBe(100);
    expect(PCA.lines.map((line) => line.number)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('has 22 stations with unique, URL-safe slugs that no GCP station uses', () => {
    const slugs = PCA.allStations().map((ref) => ref.station.slug);
    expect(slugs).toHaveLength(22);
    expect(new Set(slugs).size).toBe(slugs.length);
    const gcp = new Set(GCP.allStations().map((ref) => ref.station.slug));
    for (const slug of slugs) {
      expect(slug).toMatch(SLUG);
      expect(slug).not.toBe('boss');
      // Lab files are looked up by station slug across both courses.
      expect(gcp.has(slug), slug).toBe(false);
    }
  });

  it('numbers every station after its line', () => {
    for (const line of PCA.lines) {
      line.stations.forEach((station, index) => {
        expect(station.code).toBe(`${line.number}.${index + 1}`);
      });
    }
  });

  it('gives every station a mission, concepts and checkpoints that point at real options', () => {
    for (const { station } of PCA.allStations()) {
      expect(station.mission.length, station.slug).toBeGreaterThan(20);
      expect(station.concepts.length, station.slug).toBeGreaterThan(1);
      expect(station.keyPoints.length, station.slug).toBeGreaterThan(1);
      for (const { check } of station.keyPoints) {
        if (check.type === 'choice') {
          expect(check.answers.length, check.prompt).toBeGreaterThan(0);
          for (const answer of check.answers) expect(check.options[answer]).toBeDefined();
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

  it('has 270 bank questions that name a real station and a real answer', () => {
    expect(PCA.questions).toHaveLength(270);
    for (const question of PCA.questions) {
      expect(PCA.lineOfStation(question.station), question.prompt).toBeDefined();
      expect(question.answers.length).toBeGreaterThan(0);
      for (const answer of question.answers) expect(question.options[answer]).toBeDefined();
      expect(new Set(question.options).size, question.prompt).toBe(question.options.length);
    }
  });

  it('has no repeated question', () => {
    const prompts = PCA.questions.map((question) => question.prompt);
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it('has enough bank questions on every line for a ten-question boss round', () => {
    for (const line of PCA.lines) {
      expect(PCA.questionsForLine(line.slug).length, line.slug).toBeGreaterThanOrEqual(10);
    }
  });

  it('has flashcards and sprint rounds for real lines with distinct options', () => {
    expect(PCA.cards).toHaveLength(142);
    for (const card of PCA.cards) expect(PCA.getLine(card.line), card.front).toBeDefined();
    expect(PCA.sprint).toHaveLength(80);
    for (const round of PCA.sprint) {
      const options = [round.answer, ...round.distractors];
      expect(new Set(options).size, round.scenario).toBe(4);
    }
  });

  it('carries no HTML, backtick or template marker', () => {
    const texts: string[] = [];
    for (const line of PCA.lines) {
      texts.push(line.intro, line.boss.story);
      for (const station of line.stations) {
        texts.push(station.mission, station.title);
        for (const concept of station.concepts) texts.push(concept.title, concept.body);
        for (const point of station.keyPoints) {
          texts.push(point.point, point.more ?? '', point.check.prompt, point.check.why);
        }
      }
    }
    for (const question of PCA.questions)
      texts.push(question.prompt, question.why, ...question.options);
    for (const card of PCA.cards) texts.push(card.front, card.back);
    for (const round of PCA.sprint) texts.push(round.scenario, round.answer, ...round.distractors);
    for (const text of texts) expect(clean(text), text.slice(0, 80)).toBe(true);
  });

  it('parses every concept body into blocks with closed inline markers', () => {
    for (const { station } of PCA.allStations()) {
      for (const concept of station.concepts) {
        const blocks = parseMarkdown(concept.body);
        expect(blocks.length, concept.title).toBeGreaterThan(0);
        for (const block of blocks) {
          if (block.kind !== 'paragraph') continue;
          const plain = parseInline(block.text)
            .filter((run) => run.kind === 'text')
            .map((run) => run.text)
            .join('');
          expect(plain.includes('**'), `${concept.title}: ${block.text.slice(0, 60)}`).toBe(false);
        }
      }
    }
  });
});

describe('PCA item ids and XP', () => {
  const station = PCA.allStations()[0]?.station;
  if (station === undefined) throw new Error('no station');

  it('prices each kind of item from the catalogue', () => {
    expect(PCA.xpForItem(stationId(station.slug))).toBe(stationXp(station));
    expect(PCA.xpForItem(bossId('design'))).toBe(BOSS_XP);
    expect(PCA.xpForItem('card:design:0')).toBe(CARD_XP);
    expect(PCA.xpForItem(MOCK_PASS_ID)).toBe(MOCK_XP);
    expect(PCA.xpForItem(caseId('ehr-healthcare'))).toBe(CASE_XP);
  });

  it('knows nothing the catalogue does not have', () => {
    for (const id of [
      'station:nope',
      'station:business-requirements:extra',
      'boss:nope',
      'card:design:999',
      'case:nope',
      'case:ehr-healthcare:extra',
      'station:security-compliance',
      '',
    ]) {
      expect(PCA.isKnownItem(id), id).toBe(false);
    }
  });

  it('adds XP only for known items', () => {
    const done = { [stationId(station.slug)]: '2026-12-01', 'station:gone': '2026-12-01' };
    expect(PCA.totalXp(done)).toBe(stationXp(station));
  });

  it('puts the top rank within reach of the whole course', () => {
    const everything = Object.fromEntries(
      [
        ...PCA.allStations().map((ref) => stationId(ref.station.slug)),
        ...PCA.lines.map((line) => bossId(line.slug)),
        ...CASE_STUDIES.map((study) => caseId(study.slug)),
        MOCK_PASS_ID,
      ].map((id) => [id, '2026-12-01']),
    );
    expect(PCA.rankFor(PCA.totalXp(everything)).title).toBe('Exam-ready');
  });

  it('weights readiness by exam share and reaches 1 when all is done', () => {
    expect(PCA.examReadiness({})).toBe(0);
    const all = Object.fromEntries(
      [
        ...PCA.allStations().map((ref) => stationId(ref.station.slug)),
        ...PCA.lines.map((line) => bossId(line.slug)),
      ].map((id) => [id, '2026-12-01']),
    );
    expect(PCA.examReadiness(all)).toBeCloseTo(1);
  });
});

describe('PCA case studies', () => {
  it('has the four official case studies, each with a pool of 15 drill questions', () => {
    expect(CASE_STUDIES.map((study) => study.slug)).toEqual([
      'altostrat-media',
      'cymbal-retail',
      'ehr-healthcare',
      'knightmotives-automotive',
    ]);
    for (const study of CASE_STUDIES) {
      expect(study.slug).toMatch(SLUG);
      // A drill draws CASE_QUESTIONS of them at random.
      expect(study.questions, study.slug).toHaveLength(15);
      expect(study.questions.length).toBeGreaterThan(CASE_QUESTIONS);
      expect(study.source, study.slug).toMatch(/^https:\/\/services\.google\.com\/fh\/files\//);
      expect(study.business.length, study.slug).toBeGreaterThan(3);
      expect(study.technical.length, study.slug).toBeGreaterThan(3);
      expect(study.solutions.length, study.slug).toBeGreaterThan(5);
      expect(study.traps.length, study.slug).toBeGreaterThan(2);
    }
  });

  it('asks questions about real stations with real answers', () => {
    for (const study of CASE_STUDIES) {
      for (const question of study.questions) {
        expect(PCA.lineOfStation(question.station), question.prompt).toBeDefined();
        for (const answer of question.answers) expect(question.options[answer]).toBeDefined();
        expect(new Set(question.options).size, question.prompt).toBe(question.options.length);
      }
    }
  });

  it('writes clean text that parses', () => {
    for (const study of CASE_STUDIES) {
      const texts = [
        study.overview,
        study.tagline,
        ...study.business,
        ...study.technical,
        ...study.traps,
        ...study.solutions.flatMap((solution) => [solution.need, solution.answer, solution.why]),
        ...study.questions.flatMap((question) => [
          question.prompt,
          question.why,
          ...question.options,
        ]),
      ];
      for (const text of texts) expect(clean(text), text.slice(0, 80)).toBe(true);
      expect(parseMarkdown(study.overview).length).toBeGreaterThan(0);
      expect(study.diagram.scenario?.length ?? 0).toBeGreaterThan(60);
      expect(study.diagram.walk?.length ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('finds a case study by slug and links to its page', () => {
    expect(getCaseStudy('cymbal-retail')?.company).toBe('Cymbal Retail');
    expect(getCaseStudy('nope')).toBeUndefined();
    expect(caseStudyHref('ehr-healthcare')).toBe('/gcp-architect/case-studies/ehr-healthcare');
  });

  it('counts the drills passed', () => {
    expect(caseProgress({ [caseId('ehr-healthcare')]: '2026-12-01' })).toEqual({
      done: 1,
      total: CASE_STUDIES.length,
    });
  });

  it('draws two different case studies for a mock, sharing a quarter of the exam', () => {
    let seed = 0;
    const random = (): number => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    for (let run = 0; run < 20; run += 1) {
      const groups = mockCaseGroups(random);
      expect(groups).toHaveLength(MOCK_CASE_STUDIES);
      expect(new Set(groups.map((group) => group.line.slug)).size).toBe(MOCK_CASE_STUDIES);
      const weight = groups.reduce((sum, group) => sum + group.line.weight, 0);
      expect(weight).toBeCloseTo(CASE_SHARE * 100);
    }
  });
});
