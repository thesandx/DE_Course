import { describe, expect, it } from 'vitest';

import { mergeLearnerRecords } from '@/lib/course/merge-learner';
import { EMPTY_LEARNER, type LearnerRecord, MAX_DAYS_KEPT } from '@/lib/course/progress';

describe('mergeLearnerRecords', () => {
  const google: LearnerRecord = {
    enrolled: { de: '2026-11-01' },
    courses: { de: { done: { 'lesson:sql/joins': '2026-11-02' }, days: { '2026-11-02': 1 } } },
    studyTime: { '2026-11-02': 600 },
  };
  const phone: LearnerRecord = {
    enrolled: { de: '2026-10-20', gcp: '2026-12-01' },
    courses: {
      de: {
        done: { 'lesson:sql/joins': '2026-10-21', 'lesson:sql/windows': '2026-11-02' },
        days: { '2026-10-21': 1, '2026-11-02': 1 },
      },
      gcp: { done: { 'station:1.1': '2026-12-01' }, days: { '2026-12-01': 1 } },
    },
    studyTime: { '2026-11-02': 86_000 },
  };

  it('keeps everything from both, on the earlier day', () => {
    const merged = mergeLearnerRecords(google, phone);
    expect(merged.enrolled).toEqual({ de: '2026-10-20', gcp: '2026-12-01' });
    expect(merged.courses.de?.done).toEqual({
      'lesson:sql/joins': '2026-10-21',
      'lesson:sql/windows': '2026-11-02',
    });
    expect(merged.courses.de?.days).toEqual({ '2026-10-21': 1, '2026-11-02': 2 });
    expect(merged.courses.gcp).toEqual(phone.courses.gcp);
  });

  it('adds study time and stops at 24 hours a day', () => {
    expect(mergeLearnerRecords(google, phone).studyTime).toEqual({ '2026-11-02': 86_400 });
  });

  it('changes nothing when the other account is empty', () => {
    expect(mergeLearnerRecords(google, EMPTY_LEARNER)).toEqual(google);
    expect(mergeLearnerRecords(EMPTY_LEARNER, phone).courses).toEqual(phone.courses);
  });

  it('joins a course that has progress but no enrollment', () => {
    const orphan: LearnerRecord = {
      enrolled: {},
      courses: { k8s: { done: { 'port:1': '2026-12-03' }, days: { '2026-12-03': 1 } } },
    };
    expect(mergeLearnerRecords(EMPTY_LEARNER, orphan).enrolled).toEqual({ k8s: '2026-12-03' });
  });

  it('keeps only the newest days', () => {
    const many = (start: number): Record<string, number> =>
      Object.fromEntries(
        Array.from({ length: MAX_DAYS_KEPT }, (_, i) => [
          new Date(Date.UTC(2024, 0, start + i)).toISOString().slice(0, 10),
          1,
        ]),
      );
    const a: LearnerRecord = { enrolled: {}, courses: { de: { done: {}, days: many(1) } } };
    const b: LearnerRecord = { enrolled: {}, courses: { de: { done: {}, days: many(50) } } };
    expect(Object.keys(mergeLearnerRecords(a, b).courses.de?.days ?? {})).toHaveLength(
      MAX_DAYS_KEPT,
    );
  });

  it("keeps the caller's Pip models, and takes the other account's only when the caller has none", () => {
    const sonnet = { id: 'anthropic/claude-sonnet-5.5', label: 'Sonnet', note: '', images: true };
    const luna = { id: 'openai/gpt-6-luna', label: 'Luna', note: '', images: true };
    const mine: LearnerRecord = { ...EMPTY_LEARNER, pipModels: [sonnet] };
    const theirs: LearnerRecord = { ...EMPTY_LEARNER, pipModels: [luna] };
    expect(mergeLearnerRecords(mine, theirs).pipModels).toEqual([sonnet]);
    expect(mergeLearnerRecords(EMPTY_LEARNER, theirs).pipModels).toEqual([luna]);
    expect(mergeLearnerRecords(EMPTY_LEARNER, EMPTY_LEARNER).pipModels).toBeUndefined();
  });
});
