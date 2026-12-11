/**
 * The Shadowing Studio's model: a line with stress and pause marks, the
 * timing of a paced read, and the match between the line and what the
 * learner said. Pure.
 */

/** The Talk Builder writes the learner's script here; the studio offers it as a track. */
export const MY_SCRIPT_KEY = 'spotlight.script';

/** A word of a model line, or a pause. */
export type LineToken =
  | { kind: 'word'; text: string; bare: string; stressed: boolean }
  | { kind: 'pause'; long: boolean };

/** Splits a model line: "*word*" is stressed, "/" a short pause and "//" a long one. */
export function parseLine(line: string): LineToken[] {
  return line
    .split(/\s+/)
    .filter((token) => token !== '')
    .map((token): LineToken => {
      if (token === '/') return { kind: 'pause', long: false };
      if (token === '//') return { kind: 'pause', long: true };
      const stressed = /^\*(.+?)\*([.,!?:;]*)$/.exec(token);
      if (stressed?.[1] !== undefined) {
        return {
          kind: 'word',
          text: stressed[1] + (stressed[2] ?? ''),
          bare: stressed[1],
          stressed: true,
        };
      }
      return { kind: 'word', text: token, bare: token, stressed: false };
    });
}

/** The line as a sentence a voice can read: short pauses become commas, long ones full stops. */
export function lineText(line: string): string {
  return parseLine(line)
    .map((token) => (token.kind === 'pause' ? (token.long ? '.' : ',') : token.text))
    .join(' ')
    .replace(/\s+([,.])/g, '$1')
    .replace(/([,.])[,.]+/g, '$1');
}

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  );
const TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');

/** A whole number in words, so "34" and "thirty-four" match. */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n] ?? String(n);
  if (n < 100) {
    const tens = TENS[Math.floor(n / 10)] ?? '';
    return n % 10 === 0 ? tens : `${tens} ${ONES[n % 10] ?? ''}`;
  }
  if (n < 1000) {
    const rest = n % 100;
    return `${ONES[Math.floor(n / 100)] ?? ''} hundred${rest === 0 ? '' : ` ${numberWords(rest)}`}`;
  }
  if (n < 1_000_000) {
    const rest = n % 1000;
    return `${numberWords(Math.floor(n / 1000))} thousand${rest === 0 ? '' : ` ${numberWords(rest)}`}`;
  }
  return String(n);
}

/** Lower-case words, with digits spelled out and punctuation dropped. */
export function normalWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\d+/g, (digits) => ` ${numberWords(Number(digits))} `)
    .replace(/[’']/g, "'")
    .replace(/[^a-z' ]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word !== '');
}

/** The words of a model line, normalised, each with the index of its token's word. */
function targetWords(line: string): Array<{ word: string; tokenWord: number }> {
  const out: Array<{ word: string; tokenWord: number }> = [];
  let index = 0;
  for (const token of parseLine(line)) {
    if (token.kind !== 'word') continue;
    for (const word of normalWords(token.bare)) out.push({ word, tokenWord: index });
    index += 1;
  }
  return out;
}

export interface ShadowScore {
  /** 0 to 100: the share of the line's words the learner said, in order. */
  percent: number;
  /** The line's words the learner missed. */
  missed: string[];
  /** Indexes of the line's words (pauses not counted) that were missed. */
  missedWords: number[];
}

/** Matches what the learner said against the line, as a longest common subsequence. */
export function scoreShadow(line: string, heard: string): ShadowScore {
  const target = targetWords(line);
  const spoken = normalWords(heard);
  const n = target.length;
  const m = spoken.length;
  const table: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const cell = (i: number, j: number): number => table[i]?.[j] ?? 0;
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      const row = table[i];
      if (row === undefined) continue;
      row[j] =
        target[i - 1]?.word === spoken[j - 1]
          ? cell(i - 1, j - 1) + 1
          : Math.max(cell(i - 1, j), cell(i, j - 1));
    }
  }
  const hit = new Set<number>();
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (target[i - 1]?.word === spoken[j - 1]) {
      hit.add(i - 1);
      i -= 1;
      j -= 1;
    } else if (cell(i - 1, j) >= cell(i, j - 1)) {
      i -= 1;
    } else {
      j -= 1;
    }
  }
  const missedIndexes = target.map((_, index) => index).filter((index) => !hit.has(index));
  return {
    percent: n === 0 ? 0 : Math.round((100 * cell(n, m)) / n),
    missed: missedIndexes.map((index) => target[index]?.word ?? ''),
    missedWords: [...new Set(missedIndexes.map((index) => target[index]?.tokenWord ?? 0))],
  };
}

/** One step of a paced read: which token lights up, and for how long in milliseconds. */
export interface PaceStep {
  /** The index into `parseLine(line)`. */
  token: number;
  ms: number;
}

/**
 * The timing of a paced read at `wpm` words a minute. A stressed word takes a
 * quarter longer; a short pause takes 450 ms and a long one 900 ms.
 */
export function paceSteps(line: string, wpm: number): PaceStep[] {
  const perWord = 60_000 / wpm;
  return parseLine(line).map((token, index) => ({
    token: index,
    ms:
      token.kind === 'pause'
        ? token.long
          ? 900
          : 450
        : Math.round(perWord * (token.stressed ? 1.25 : 1)),
  }));
}

/**
 * Turns a script with pause marks into lines for the studio: one line per
 * line of the script, blank lines and lines with a "[blank]" left out.
 */
export function scriptLines(script: string): string[] {
  return script
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.includes('['));
}
