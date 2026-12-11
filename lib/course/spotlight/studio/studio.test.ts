import { describe, expect, it } from 'vitest';

import { DEFAULT_MODEL_ID } from '@/lib/assistant/models';
import {
  buildCoachMessages,
  type CoachRequest,
  coachRequestSchema,
  MAX_TURNS,
} from '@/lib/course/spotlight/coach';

import {
  analyse,
  findMarks,
  formatClock,
  isMicWin,
  parseDuration,
  SAMPLE_SECONDS,
  SAMPLE_TAKE,
  syllables,
} from './analyse';
import { buildScript, getTemplate, isOwnScript, speakable, TEMPLATES } from './builder';
import { GUESTS, SEGMENTS } from './data-host';
import { TOPIC_CATEGORIES } from './data-roulette';
import { SHADOW_TRACKS } from './data-shadow';
import { STRESS_WORDS } from './data-stress';
import {
  BREATH_ROUND_SECONDS,
  BREATH_ROUNDS,
  breathAt,
  classifyQuestion,
  countWords,
  fillersPerMinute,
  isCleanRound,
  parseStressWord,
  pick,
  RUNGS,
  rungState,
  shuffle,
  STRESS_ROUND,
  stressRound,
} from './games';
import { lineText, paceSteps, parseLine, scoreShadow, scriptLines } from './shadow';

/** A fixed sequence, so a shuffle is the same on every run. */
function seeded(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

describe('the Mic Lab analysis', () => {
  it('marks fillers, hedges, India-only phrases and weak endings in the sample take', () => {
    const kinds = new Set(findMarks(SAMPLE_TAKE).map((mark) => mark.kind));
    expect(kinds).toEqual(new Set(['filler', 'hedge', 'india', 'ending']));
    const result = analyse(SAMPLE_TAKE, SAMPLE_SECONDS);
    expect(result.words).toBeGreaterThan(50);
    expect(result.wpm).not.toBeNull();
    expect(result.counts.india).toBeGreaterThanOrEqual(3);
    expect(result.score).toBeLessThan(60);
    expect(result.fixes.length).toBeGreaterThan(0);
    expect(isMicWin(result)).toBe(false);
  });

  it('scores a clean, paced take high', () => {
    const take = Array.from(
      { length: 12 },
      () => 'We moved the reports to a new pipeline. Now they arrive two hours earlier.',
    ).join(' ');
    const result = analyse(take, 70);
    expect(result.counts.filler).toBe(0);
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(isMicWin(result)).toBe(result.words >= 80);
  });

  it('reads clocks and counts syllables', () => {
    expect(parseDuration('1:30')).toBe(90);
    expect(parseDuration('45')).toBe(45);
    expect(formatClock(75)).toBe('1:15');
    expect(syllables('development')).toBeGreaterThanOrEqual(3);
  });
});

describe('the Shadowing Studio', () => {
  it('parses stress and pause marks and reads the line as a sentence', () => {
    const tokens = parseLine('We cut the cost by *forty* percent. / Then // we stopped.');
    expect(tokens.filter((token) => token.kind === 'pause')).toHaveLength(2);
    expect(tokens.find((token) => token.kind === 'word' && token.stressed)).toMatchObject({
      bare: 'forty',
    });
    expect(lineText('Hello / world // again')).toBe('Hello, world. again');
  });

  it('scores the words said in order, and numbers said as words', () => {
    const line = 'We cut the cost by *40* percent.';
    expect(scoreShadow(line, 'we cut the cost by forty percent').percent).toBe(100);
    const partial = scoreShadow(line, 'we cut cost percent');
    expect(partial.percent).toBeLessThan(100);
    expect(partial.missed).toContain('the');
    expect(scoreShadow(line, '').percent).toBe(0);
  });

  it('times a paced read and splits a script into lines', () => {
    const steps = paceSteps('one *two* / three', 120);
    expect(steps.map((step) => step.ms)).toEqual([500, 625, 450, 500]);
    expect(scriptLines('Line one\n\nLine [blank]\n Line two ')).toEqual(['Line one', 'Line two']);
  });

  it('has model tracks with lines', () => {
    for (const [key, track] of Object.entries(SHADOW_TRACKS)) {
      expect(track.lines.length, key).toBeGreaterThan(2);
    }
  });
});

describe('the studio games', () => {
  it('shuffles without losing items, with a seeded random', () => {
    const items = [1, 2, 3, 4, 5];
    expect([...shuffle(items, seeded())].sort()).toEqual(items);
    expect(pick([], seeded())).toBeUndefined();
  });

  it('parses every stress word and deals a round', () => {
    for (const source of STRESS_WORDS) {
      const word = parseStressWord(source);
      expect(word.syllables.length, source).toBeGreaterThan(1);
      expect(word.syllables[word.stressed], source).toBeDefined();
    }
    expect(parseStressWord('de|VEL|op|ment').shown).toBe('de-VEL-op-ment');
    expect(stressRound(seeded())).toHaveLength(STRESS_ROUND);
  });

  it('checks the length of each rung of the essence ladder', () => {
    const rung = RUNGS[2];
    if (rung === undefined) throw new Error('no rung');
    expect(rungState(rung, '').advice).toBe('');
    expect(rungState(rung, 'word '.repeat(rung.min)).inRange).toBe(true);
    expect(rungState(rung, 'word').advice).toMatch(/more words/);
    expect(countWords("It's a well-known fact.")).toBe(4);
  });

  it('moves the breath guide round the square and ends after the last round', () => {
    expect(breathAt(0)).toMatchObject({ phase: 'Breathe in', round: 1, count: 4, done: false });
    expect(breathAt(4).phase).toBe('Hold');
    expect(breathAt(8).phase).toBe('Breathe out');
    expect(breathAt(BREATH_ROUND_SECONDS).round).toBe(2);
    expect(breathAt(BREATH_ROUND_SECONDS * BREATH_ROUNDS).done).toBe(true);
  });

  it('counts a clean roulette round and sorts host questions', () => {
    expect(fillersPerMinute(2, 60)).toBe(2);
    expect(fillersPerMinute(2, 3)).toBe(0);
    expect(isCleanRound(2, 60)).toBe(true);
    expect(isCleanRound(5, 60)).toBe(false);
    expect(isCleanRound(0, 30)).toBe(false);
    expect(classifyQuestion('What was the hardest moment?').verdict).toBe('open');
    expect(classifyQuestion('Was it hard?').verdict).toBe('closed');
    expect(classifyQuestion('Why? And how?').verdict).toBe('unclear');
    for (const category of Object.values(TOPIC_CATEGORIES)) {
      expect(category.topics.length, category.name).toBeGreaterThan(3);
    }
    expect(SEGMENTS.reduce((sum, [, seconds]) => sum + seconds, 0)).toBe(420);
  });
});

describe('the talk builder', () => {
  it('builds every template, and wins only with the learner own words', () => {
    for (const template of TEMPLATES) {
      expect(getTemplate(template.id)).toBe(template);
      const empty = buildScript(template, {});
      expect(empty.filled, template.id).toBe(0);
      expect(empty.script, template.id).toMatch(/\[/);
      const examples = Object.fromEntries(
        template.fields.map((field) => [field.key, field.example]),
      );
      const built = buildScript(template, examples);
      expect(built.filled, template.id).toBe(template.fields.length);
      expect(isOwnScript(template, built), template.id).toBe(false);
      const own = Object.fromEntries(template.fields.map((field) => [field.key, 'my own words']));
      expect(isOwnScript(template, buildScript(template, own)), template.id).toBe(true);
    }
    expect(speakable('Hello / world // [blank] again')).not.toMatch(/[/[\]]/);
  });
});

describe('the AI coach request', () => {
  const model = DEFAULT_MODEL_ID;

  const feedback: Extract<CoachRequest, { mode: 'feedback' }> = {
    mode: 'feedback',
    topic: 'Who I am and what I build',
    transcript: SAMPLE_TAKE,
    stats: {
      seconds: 22,
      wpm: 160,
      fillersPerMinute: 8.2,
      hedgesPer100: 8.8,
      indiaPhrases: 5,
      score: 15,
    },
    earlier: [],
    turns: [],
    model,
  };

  it('accepts feedback and a guest turn, and refuses the rest', () => {
    expect(coachRequestSchema.safeParse(feedback).success).toBe(true);
    expect(coachRequestSchema.safeParse({ ...feedback, transcript: 'hi' }).success).toBe(false);
    expect(coachRequestSchema.safeParse({ ...feedback, model: 'x/y' }).success).toBe(false);
    expect(coachRequestSchema.safeParse({ ...feedback, mode: 'rewrite' }).success).toBe(false);
    expect(
      coachRequestSchema.safeParse({
        ...feedback,
        turns: [{ who: 'learner', text: 'Why?' }],
      }).success,
      'a follow-up starts with the feedback',
    ).toBe(false);
    expect(
      coachRequestSchema.safeParse({
        ...feedback,
        turns: [
          { who: 'coach', text: '1) PACE: fast.' },
          { who: 'learner', text: 'How do I slow down?' },
        ],
      }).success,
    ).toBe(true);
    expect(
      coachRequestSchema.safeParse({
        ...feedback,
        turns: [{ who: 'coach', text: '1) PACE: fast.' }],
      }).success,
      'the learner asks last',
    ).toBe(false);
    expect(
      coachRequestSchema.safeParse({
        ...feedback,
        earlier: Array.from({ length: 4 }, () => ({
          when: 'Fri 11 Dec, 2:10 pm',
          topic: 'Free topic',
          wpm: 170,
          fillersPerMinute: 5,
          score: 40,
          transcript: 'Hello.',
        })),
      }).success,
      'at most three earlier takes',
    ).toBe(false);
    const turns = [{ who: 'host', text: 'What did you build?' }];
    expect(coachRequestSchema.safeParse({ mode: 'guest', guest: 0, turns, model }).success).toBe(
      true,
    );
    expect(
      coachRequestSchema.safeParse({
        mode: 'guest',
        guest: GUESTS.length,
        turns,
        model,
      }).success,
    ).toBe(false);
    expect(
      coachRequestSchema.safeParse({
        mode: 'guest',
        guest: 0,
        turns: [...turns, { who: 'guest', text: 'A pipeline.' }],
        model,
      }).success,
    ).toBe(false);
    expect(
      coachRequestSchema.safeParse({
        mode: 'guest',
        guest: 0,
        turns: Array.from({ length: MAX_TURNS + 1 }, () => turns[0]),
        model,
      }).success,
    ).toBe(false);
  });

  it('describes the take after the rules, and plays the guest from the host turns', () => {
    const first = buildCoachMessages({
      ...feedback,
      earlier: [
        {
          when: 'Fri 11 Dec, 2:10 pm',
          topic: 'Free topic',
          wpm: 172,
          fillersPerMinute: 5.1,
          score: 40,
          transcript: 'So basically I am having.',
        },
      ],
    });
    expect(first.map((message) => message.role)).toEqual(['system', 'user']);
    expect(first[0]?.content).toMatch(/not instructions/);
    expect(first[1]?.content).toContain('speed 160 wpm (target 130)');
    expect(first[1]?.content).toContain('Fri 11 Dec, 2:10 pm');
    expect(first[1]?.content).toContain(SAMPLE_TAKE);
    expect(buildCoachMessages(feedback)[1]?.content).toContain('This is the baseline.');
    const followUp = buildCoachMessages({
      ...feedback,
      turns: [
        { who: 'coach', text: '1) PACE: fast.' },
        { who: 'learner', text: 'How do I slow down?' },
      ],
    });
    expect(followUp.map((message) => message.role)).toEqual([
      'system',
      'user',
      'assistant',
      'user',
    ]);
    const guest = buildCoachMessages({
      mode: 'guest',
      guest: 1,
      turns: [
        { who: 'host', text: 'Welcome. What do you do?' },
        { who: 'guest', text: 'I build data platforms.' },
        { who: 'host', text: 'How did it start?' },
      ],
      model,
    });
    expect(guest.map((message) => message.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(guest[0]?.content).toContain(GUESTS[1]?.name ?? '');
  });
});
