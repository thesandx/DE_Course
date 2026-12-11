/**
 * The smaller studio models: Stress Hunter, the Essence Ladder, the Breath
 * coach, Topic Roulette and the Host Desk's question check. Pure. A model
 * that draws at random takes a `random` function, so a test can pass a
 * fixed one.
 */

import { STRESS_WORDS } from '@/lib/course/spotlight/studio/data-stress';

export type Random = () => number;

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

export function pick<T>(items: readonly T[], random: Random): T | undefined {
  return items[Math.floor(random() * items.length)];
}

// ── Stress Hunter ───────────────────────────────────────────────────────────

export interface StressWord {
  syllables: string[];
  /** The index of the stressed syllable. */
  stressed: number;
  /** A hint for words whose stress moves, such as "verb: to record". */
  context: string;
  /** The word as one string, for the voice. */
  word: string;
  /** The word with the stressed syllable in capitals: "de-VEL-op-ment". */
  shown: string;
}

/** "de|VEL|op|ment" or "re|CORD#verb: to record" to a word. */
export function parseStressWord(source: string): StressWord {
  const [parts = '', context = ''] = source.split('#');
  const syllables = parts.split('|');
  let stressed = 0;
  syllables.forEach((syllable, index) => {
    if (syllable === syllable.toUpperCase()) stressed = index;
  });
  return {
    syllables: syllables.map((syllable) => syllable.toLowerCase()),
    stressed,
    context,
    word: syllables.join('').toLowerCase(),
    shown: syllables
      .map((syllable, index) =>
        index === stressed ? syllable.toUpperCase() : syllable.toLowerCase(),
      )
      .join('-'),
  };
}

export const STRESS_ROUND = 10;
export const STRESS_WIN = 8;

/** Ten words for one round. */
export function stressRound(random: Random): StressWord[] {
  return shuffle(STRESS_WORDS, random).slice(0, STRESS_ROUND).map(parseStressWord);
}

// ── Essence Ladder ──────────────────────────────────────────────────────────

export interface Rung {
  target: number;
  min: number;
  max: number;
  hint: string;
}

export const RUNGS: readonly Rung[] = [
  {
    target: 100,
    min: 85,
    max: 115,
    hint: 'Everything important: what it is, who uses it, the problem, the result, one number.',
  },
  {
    target: 50,
    min: 42,
    max: 58,
    hint: 'Cut the background. Keep the problem, the result and the number.',
  },
  { target: 25, min: 20, max: 30, hint: 'One or two sentences. This is your opening line.' },
];

export function countWords(text: string): number {
  return text.match(/[A-Za-z0-9'’-]+/g)?.length ?? 0;
}

export interface RungState {
  words: number;
  inRange: boolean;
  /** Advice on the length and the sentences, or "" for an empty rung. */
  advice: string;
}

export function rungState(rung: Rung, text: string): RungState {
  const words = countWords(text);
  const inRange = words >= rung.min && words <= rung.max;
  if (words === 0) return { words, inRange, advice: '' };
  const sentences = text.split(/[.!?]+/).filter((sentence) => /\w/.test(sentence)).length;
  const average = sentences > 0 ? words / sentences : 0;
  const length = inRange
    ? 'In range.'
    : words < rung.min
      ? `${rung.min - words} more words.`
      : `${words - rung.max} words too many.`;
  const long =
    average > 18
      ? ` Long sentences (about ${Math.round(average)} words each): one idea per sentence.`
      : '';
  return { words, inRange, advice: length + long };
}

// ── Breath coach ────────────────────────────────────────────────────────────

export const BREATH_PHASES = ['Breathe in', 'Hold', 'Breathe out', 'Hold'] as const;
/** Four phases of four seconds. */
export const BREATH_ROUND_SECONDS = 16;
export const BREATH_ROUNDS = 4;

export interface BreathMoment {
  done: boolean;
  /** 1 to 4. */
  round: number;
  phase: (typeof BREATH_PHASES)[number];
  /** The count shown: 4, 3, 2, 1. */
  count: number;
  /** The guide dot, on a square from (0, 0) to (1, 1); it starts at the bottom left. */
  x: number;
  y: number;
}

/** Where the breath guide is after `seconds`. Up the left side to breathe in, then clockwise. */
export function breathAt(seconds: number): BreathMoment {
  const total = BREATH_ROUND_SECONDS * BREATH_ROUNDS;
  if (seconds >= total) {
    return { done: true, round: BREATH_ROUNDS, phase: 'Hold', count: 0, x: 0, y: 1 };
  }
  const inRound = seconds % BREATH_ROUND_SECONDS;
  const side = Math.floor(inRound / 4);
  const along = (inRound % 4) / 4;
  const points: ReadonlyArray<readonly [number, number]> = [
    [0, 1 - along],
    [along, 0],
    [1, along],
    [1 - along, 1],
  ];
  const [x, y] = points[side] ?? [0, 1];
  return {
    done: false,
    round: Math.floor(seconds / BREATH_ROUND_SECONDS) + 1,
    phase: BREATH_PHASES[side] ?? 'Hold',
    count: 4 - Math.floor(inRound % 4),
    x,
    y,
  };
}

// ── Topic Roulette ──────────────────────────────────────────────────────────

export const THINK_SECONDS = 15;
export const SPEAK_LENGTHS = [60, 90, 120] as const;

/** Fillers a minute, or 0 for a take too short to count. */
export function fillersPerMinute(fillers: number, seconds: number): number {
  return seconds > 5 ? fillers / (seconds / 60) : 0;
}

/** The roulette's win: at least 55 seconds of speech with 2 fillers a minute or fewer. */
export function isCleanRound(fillers: number, seconds: number): boolean {
  return seconds >= 55 && fillersPerMinute(fillers, seconds) <= 2;
}

export interface RouletteRound {
  /** The day, as YYYY-MM-DD. */
  day: string;
  topic: string;
  seconds: number;
  fillersPerMinute: number;
}

// ── Host Desk ───────────────────────────────────────────────────────────────

export type QuestionVerdict = 'open' | 'closed' | 'unclear';

/** Is the host's question open (what, how, why), closed (yes or no), or two in one? */
export function classifyQuestion(question: string): { verdict: QuestionVerdict; tip: string } {
  const text = question.trim().toLowerCase();
  if ((text.match(/\?/g) ?? []).length > 1) {
    return { verdict: 'unclear', tip: 'Two questions in one. Ask one at a time.' };
  }
  if (/^(what|how|why|tell me|tell us|walk us|take us|describe|talk us|share)\b/.test(text)) {
    return { verdict: 'open', tip: 'Open question.' };
  }
  if (
    /^(is|are|do|does|did|was|were|can|could|will|would|have|has|had|should|isn['’]t|don['’]t|didn['’]t)\b/.test(
      text,
    )
  ) {
    return { verdict: 'closed', tip: 'Closed question: try what, how or why.' };
  }
  if (text.split(/\s+/).length <= 4 && text.endsWith('?')) {
    return { verdict: 'open', tip: 'Echo question.' };
  }
  return { verdict: 'unclear', tip: 'Make it a clear open question.' };
}

/** The first name of a guest, for the prompts. */
export function firstName(name: string): string {
  return name.split(' ')[0] ?? name;
}
