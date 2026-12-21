import { describe, expect, it } from 'vitest';

import {
  COURSE_SLUGS,
  courseFromPath,
  COURSES,
  getCourse,
  getSoonCourse,
  isCourseSlug,
} from './courses';
import { hubStats } from './hub';
import { applyCourseCompletion, EMPTY_LEARNER } from './progress';

describe('the course list', () => {
  it('has an open entry for every course a learner can join', () => {
    for (const slug of COURSE_SLUGS) expect(getCourse(slug).status).toBe('open');
    expect(COURSES.map((course) => course.slug)).toEqual([
      'de',
      'gcp',
      'k8s',
      'spotlight',
      'gcp-architect',
      'agents',
    ]);
    expect(isCourseSlug('k8s')).toBe(true);
    expect(isCourseSlug('rust')).toBe(false);
    expect(isCourseSlug('gcp-architect')).toBe(true);
  });

  it('keeps a course that is not open yet out of the joinable slugs', () => {
    const soon = COURSES.filter((course) => course.status === 'soon');
    for (const course of soon) {
      expect(isCourseSlug(course.slug)).toBe(false);
      expect(course.plan?.length ?? 0).toBeGreaterThan(0);
      expect(getSoonCourse(course.slug).href).toBe(`/${course.slug}`);
    }
    expect(() => getSoonCourse('gcp')).toThrow();
    expect(() => getSoonCourse('gcp-architect')).toThrow();
  });

  it('finds the course a path sits in', () => {
    expect(courseFromPath('/gcp/lines/design')).toBe('gcp');
    expect(courseFromPath('/de')).toBe('de');
    expect(courseFromPath('/k8s/ports/setup')).toBe('k8s');
    expect(courseFromPath('/profile')).toBeUndefined();
    // The architect course is its own course, not a page of the gcp course.
    expect(courseFromPath('/gcp-architect/lines/design')).toBe('gcp-architect');
    expect(courseFromPath('/gcp-architecture')).toBeUndefined();
    expect(courseFromPath('/')).toBeUndefined();
  });
});

describe('hubStats', () => {
  it('starts each course at zero with the first step next', () => {
    const de = hubStats(EMPTY_LEARNER, 'de', '2026-11-01');
    expect(de).toMatchObject({ xp: 0, streak: 0, ratio: 0, nextXp: 40 });
    expect(de.nextHref).toMatch(/^\/de\/tracks\//);
    const gcp = hubStats(EMPTY_LEARNER, 'gcp', '2026-11-01');
    expect(gcp).toMatchObject({ xp: 0, ratio: 0 });
    expect(gcp.nextHref).toBe('/gcp/lines/design/security-compliance');
    const pca = hubStats(EMPTY_LEARNER, 'gcp-architect', '2026-11-01');
    expect(pca).toMatchObject({ xp: 0, ratio: 0 });
    expect(pca.nextHref).toBe('/gcp-architect/lines/design/business-requirements');
  });

  it('counts only the course it is asked about', () => {
    const record = applyCourseCompletion(
      EMPTY_LEARNER,
      'gcp',
      'station:security-compliance',
      true,
      '2026-11-01',
    );
    expect(hubStats(record, 'gcp', '2026-11-01').xp).toBeGreaterThan(0);
    expect(hubStats(record, 'gcp', '2026-11-01').streak).toBe(1);
    expect(hubStats(record, 'de', '2026-11-01').xp).toBe(0);
    expect(hubStats(record, 'gcp', '2026-11-01').nextHref).toBe(
      '/gcp/lines/design/reliability-fidelity',
    );
  });

  it('gives XP for a passed case-study drill in the architect course', () => {
    const record = applyCourseCompletion(
      EMPTY_LEARNER,
      'gcp-architect',
      'case:cymbal-retail',
      true,
      '2026-11-01',
    );
    expect(hubStats(record, 'gcp-architect', '2026-11-01').xp).toBe(75);
    expect(hubStats(record, 'gcp', '2026-11-01').xp).toBe(0);
  });
});
