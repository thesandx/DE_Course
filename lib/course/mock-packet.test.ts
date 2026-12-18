import { describe, expect, it } from 'vitest';

import {
  clampLevel,
  deciderFor,
  draftPacket,
  levelLabel,
  mergePipPacket,
  type PacketRoundInput,
  parseStoredPacket,
  targetFor,
} from '@/lib/course/mock-packet';

const DESIGN: PacketRoundInput = {
  name: 'System design',
  score: 0.25,
  timedOut: true,
  usedMs: 60 * 60_000,
  limitMs: 60 * 60_000,
  questions: [
    {
      title: 'Ride events pipeline',
      signals: ['Estimates the event rate', 'Dedupes on an event id', 'Plans for late data'],
      runnable: false,
      hints: 1,
      tests: null,
      covered: [1],
      pip: {
        covered: [{ signal: 1, evidence: 'dedupe on the client event id in the merge' }],
        followUp: 'What about late data?',
        summary: 'Good dedupe.',
        replied: false,
      },
      written: 'We dedupe on the client event id in the merge step.',
    },
  ],
};

const SQL: PacketRoundInput = {
  name: 'SQL',
  score: 0.9,
  timedOut: false,
  usedMs: 10 * 60_000,
  limitMs: 20 * 60_000,
  questions: [
    {
      title: 'Second purchase',
      signals: ['States the grain', 'Handles ties'],
      runnable: true,
      hints: 0,
      tests: { passed: 6, total: 6 },
      covered: [0],
      written: 'select 1',
    },
  ],
};

describe('draftPacket', () => {
  const packet = draftPacket([SQL, DESIGN], 'Lean no hire', 'senior');

  it('rates each round from its score and keeps the loop verdict', () => {
    expect(packet.source).toBe('draft');
    expect(packet.recommendation).toBe('Lean no hire');
    expect(packet.rounds.map((round) => round.rating)).toEqual(['Strong hire', 'No hire']);
    expect(packet.rounds.map((round) => round.level)).toEqual(['above', 'below']);
  });

  it('writes facts and quoted signals as evidence, and the gaps as concerns', () => {
    const [sql, design] = packet.rounds;
    expect(sql?.evidence.map((item) => item.note)).toEqual([
      'States the grain',
      'Second purchase: the solution passed all 6 tests.',
      'Second purchase: got there without a hint.',
      'Finished with 10 min to spare.',
    ]);
    expect(sql?.evidence[0]?.selfCheck).toBe(true);
    expect(design?.evidence).toEqual([
      { note: 'Dedupes on an event id', quote: 'dedupe on the client event id in the merge' },
    ]);
    expect(design?.concerns).toEqual([
      'Ride events pipeline: needed 1 hint to move forward.',
      'No evidence that the candidate estimates the event rate.',
      'No evidence that the candidate plans for late data.',
      'Ran out of time before finishing.',
    ]);
  });

  it('lists fixes for the weakest round first, then the habits', () => {
    expect(packet.improve.map((item) => item.fix)).toEqual([
      expect.stringContaining(
        'System design: make this part of what you say out loud: “Estimates the event rate”',
      ),
      expect.stringContaining(
        'System design: make this part of what you say out loud: “Plans for late data”',
      ),
      expect.stringContaining('Bank a working answer early'),
      expect.stringContaining('When you take a hint'),
    ]);
    expect(packet.committee).toContain('The strongest notes come from SQL (Strong hire).');
    expect(packet.committee).toContain('The weakest round is System design (No hire)');
    expect(packet.committee).toContain('Ticks you gave yourself are not evidence');
  });

  it('says when a written answer is empty', () => {
    const empty = draftPacket(
      [
        {
          ...DESIGN,
          questions: [{ ...DESIGN.questions[0]!, written: '', pip: undefined, covered: [] }],
        },
      ],
      'No hire',
      'senior',
    );
    expect(empty.rounds[0]?.concerns[0]).toContain('wrote nothing down');
    expect(empty.improve.map((item) => item.fix)).toContainEqual(
      expect.stringContaining('Write down your reasoning'),
    );
  });
});

describe('mergePipPacket', () => {
  const draft = draftPacket([SQL, DESIGN], 'Lean no hire', 'senior');

  it('lays Pip’s notes over the draft, keeps the facts and never changes a rating', () => {
    const merged = mergePipPacket(
      draft,
      [SQL, DESIGN],
      {
        committee: 'Strong SQL; the design round lacks scale numbers.',
        rounds: [
          { headline: 'Clean query.', level: 'above', evidence: [], concerns: [] },
          {
            headline: 'Dedupe right, no numbers.',
            level: 'above',
            evidence: [
              { note: 'Chose an idempotent merge.', quote: 'dedupe on the client event id' },
            ],
            concerns: ['No estimate of the event rate.'],
          },
        ],
        improve: [{ fix: 'Open with the numbers.', say: 'About 1B events a day, 12k a second.' }],
      },
      'senior',
    );
    expect(merged.source).toBe('pip');
    expect(merged.rounds.map((round) => round.rating)).toEqual(['Strong hire', 'No hire']);
    expect(merged.rounds[1]?.level).toBe('below');
    expect(merged.rounds[1]?.evidence[0]).toEqual({
      note: 'Chose an idempotent merge.',
      quote: 'dedupe on the client event id',
    });
    expect(merged.rounds[1]?.concerns).toEqual([
      'No estimate of the event rate.',
      'Ride events pipeline: needed 1 hint to move forward.',
      'Ran out of time before finishing.',
    ]);
    expect(merged.rounds[0]?.evidence.map((item) => item.note)).toContain(
      'Second purchase: the solution passed all 6 tests.',
    );
    expect(merged.improve).toEqual([
      { fix: 'Open with the numbers.', say: 'About 1B events a day, 12k a second.' },
    ]);
  });

  it('keeps the draft when the rounds do not line up', () => {
    expect(
      mergePipPacket(draft, [SQL, DESIGN], { committee: 'x', rounds: [], improve: [] }, 'senior'),
    ).toBe(draft);
  });
});

describe('levels and deciders', () => {
  it('names the level in the company’s own terms', () => {
    expect(levelLabel('at', 'senior', 'google')).toBe('At the senior bar (L5)');
    expect(levelLabel('above', 'senior', 'meta')).toBe('Above the senior bar: a staff signal (E6)');
    expect(levelLabel('below', 'senior', 'amazon')).toBe('Below the senior bar (L5)');
    expect(levelLabel('below', 'staff', undefined)).toBe('Below the staff bar: a senior signal');
    expect(levelLabel('borderline', 'senior', 'uber')).toBe('On the senior line');
  });

  it('holds a level to what the rating allows', () => {
    expect(clampLevel('above', 'Hire', 'senior')).toBe('at');
    expect(clampLevel('above', 'Strong hire', 'senior')).toBe('above');
    expect(clampLevel('above', 'Strong hire', 'staff')).toBe('at');
    expect(clampLevel('at', 'Lean no hire', 'senior')).toBe('borderline');
    expect(clampLevel('borderline', 'No hire', 'senior')).toBe('below');
  });

  it('names who decides for each loop', () => {
    expect(deciderFor('amazon').who).toContain('Bar Raiser');
    expect(deciderFor('google').who).toBe('A hiring committee');
    expect(deciderFor(undefined).who).toBe('A debrief of the panel');
    expect(targetFor('staff')).toBe('staff');
    expect(targetFor('google')).toBe('senior');
  });
});

describe('parseStoredPacket', () => {
  it('reads a stored packet and drops a damaged one', () => {
    const stored = {
      model: 'm',
      writtenAt: 1,
      pip: { committee: 'c', rounds: [], improve: [] },
    };
    expect(parseStoredPacket(JSON.stringify(stored))).toEqual(stored);
    expect(parseStoredPacket('{oops')).toBeNull();
    expect(parseStoredPacket(null)).toBeNull();
  });
});
