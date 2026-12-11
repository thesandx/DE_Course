/**
 * The Mic Lab's speech analysis. It reads a transcript (from the browser's
 * speech-to-text, or pasted from a phone) and the length of the take, and
 * measures what a global audience notices: speed, fillers, hedges,
 * India-only phrases, weak endings and long sentences. Pure.
 *
 * The numbers are heuristics for comparing a learner with themselves, week
 * after week. Speech-to-text often drops "um" and guesses the punctuation,
 * so the counts are a floor, not an exact score.
 */

/** The kinds of marks in a transcript: filler, weak ending, India-only phrase, hedge. */
export type MarkKind = 'filler' | 'ending' | 'india' | 'hedge';

interface Pattern {
  kind: MarkKind;
  re: RegExp;
}

const PATTERNS: readonly Pattern[] = [
  {
    kind: 'filler',
    re: /\b(?:u+m+|u+h+|uhm|erm|hmm+|basically|actually|literally|you know|i mean|what happens is|okay so)\b/gi,
  },
  {
    kind: 'ending',
    re: /\b(?:so yeah|that['’]s it|that['’]s all|that['’]s my opinion|that['’]s what i think|that['’]s what i got|and all that|and stuff|or something|or whatever)\b/gi,
  },
  {
    kind: 'india',
    re: /(?:\b(?:do the needful|revert(?:ed|ing)? back|revert(?= (?:to|on|by|with)\b)|prepone[ds]?|kindly|discuss(?:ed|ing)? about|out of station|cousin (?:brother|sister)|years back|since (?:\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:years?|months?|weeks?|days?)|updation|lakhs?|crores?|(?:today|now|tomorrow|here) itself|same to same|good name|i am having (?:a |an |one |some |many |(?:\d+|two|three|four|five|six|seven|eight|nine|ten) )?(?:doubts?|query|queries|experience|years?)|(?:check|share|send|confirm|attach) the same|i have (?:a |one |small )?doubt|(?:he|she) told that|i was telling that|do one thing|pass(?:ed)? out (?:of|from))\b|(?<=^|[.!?]\s{1,3})myself\b)/gi,
  },
  {
    kind: 'hedge',
    re: /\b(?:very|really|totally|super|kind of|sort of|pretty much|maybe|just)\b/gi,
  },
];

const STOP_WORDS = new Set(
  (
    'the a an and or but of to in on at for with by from is are was were be been being it its ' +
    'this that these those i we you he she they my our your his her their me us them as so if ' +
    'then than there here not no do does did have has had will would can could should may might ' +
    'just also about into over under up down out very really what which who when where why how ' +
    'all any some more most other such only own same too s t now one get got go going like'
  ).split(' '),
);

/** A take full of common slips, invented for practice. */
export const SAMPLE_TAKE =
  "Myself Arjun, basically I am having six years experience in data engineering. So what happens is, we are processing around 5 crore events daily, very very big data. Actually the pipeline was failing very frequently since 2 years and we discussed about it many times. Now it is very fast and very good. So yeah, that's it.";

/** The length of the sample take, in seconds. */
export const SAMPLE_SECONDS = 22;

export const MIC_TOPICS: readonly string[] = [
  'Who I am and what I build',
  'My project in two minutes',
  'A time something broke',
  'Why my team matters',
  'Free topic',
];

export interface Mark {
  start: number;
  end: number;
  kind: MarkKind;
}

/** Every marked phrase in the text, in order, without overlaps. */
export function findMarks(text: string): Mark[] {
  const hits: Mark[] = [];
  for (const { kind, re } of PATTERNS) {
    for (const match of text.matchAll(new RegExp(re.source, re.flags))) {
      if (match[0].length === 0) continue;
      hits.push({ start: match.index, end: match.index + match[0].length, kind });
    }
  }
  hits.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const out: Mark[] = [];
  let last = -1;
  for (const hit of hits) {
    if (hit.start >= last) {
      out.push(hit);
      last = hit.end;
    }
  }
  return out;
}

/** A rough count of the syllables in a word, for the reading grade. */
export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w === '') return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  return w.match(/[aeiouy]{1,2}/g)?.length ?? 1;
}

/** "2:00" or "90" to seconds. Anything else is 0. */
export function parseDuration(value: string): number {
  const text = value.trim();
  if (text === '') return 0;
  const clock = /^(\d+):(\d{1,2})$/.exec(text);
  if (clock?.[1] !== undefined && clock[2] !== undefined) {
    return Number(clock[1]) * 60 + Number(clock[2]);
  }
  const seconds = Number.parseFloat(text);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
}

/** Seconds as "m:ss". */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export interface Analysis {
  words: number;
  /** Null when the length of the take is unknown. */
  wpm: number | null;
  counts: Record<MarkKind, number>;
  /** Null when the length of the take is unknown. */
  fillersPerMinute: number | null;
  fillersPer100: number;
  hedgesPer100: number;
  /** Null when the transcript has no sentence punctuation. */
  wordsPerSentence: number | null;
  /** Flesch-Kincaid grade, or null with no punctuation. Lower is clearer. */
  grade: number | null;
  /** Words used three times or more, such as "data ×4". */
  repeated: string[];
  /** 0 to 100. */
  score: number;
  /** The next things to fix, most important first. */
  fixes: string[];
  marks: Mark[];
}

export function analyse(text: string, seconds: number): Analysis {
  const tokens = text.match(/[A-Za-z0-9'’-]+/g) ?? [];
  const words = tokens.length;
  const marks = findMarks(text);
  const counts: Record<MarkKind, number> = { filler: 0, ending: 0, india: 0, hedge: 0 };
  for (const mark of marks) counts[mark.kind] += 1;

  const punctuated = /[.!?]/.test(text);
  const sentences = punctuated
    ? text.split(/[.!?]+/).filter((sentence) => /[a-z0-9]/i.test(sentence)).length
    : 0;
  const wordsPerSentence = punctuated && sentences > 0 ? words / sentences : null;
  let syllableCount = 0;
  let longWords = 0;
  for (const token of tokens) {
    const count = syllables(token);
    syllableCount += count;
    if (count >= 4) longWords += 1;
  }
  const grade =
    wordsPerSentence !== null && words > 0
      ? 0.39 * wordsPerSentence + 11.8 * (syllableCount / words) - 15.59
      : null;
  const minutes = seconds > 0 ? seconds / 60 : 0;
  const wpm = minutes > 0 && words > 0 ? words / minutes : null;
  const fillersPerMinute = minutes > 0 ? counts.filler / minutes : null;
  const fillersPer100 = words > 0 ? (100 * counts.filler) / words : 0;
  const hedgesPer100 = words > 0 ? (100 * counts.hedge) / words : 0;
  const longShare = words > 0 ? (100 * longWords) / words : 0;

  const frequency = new Map<string, number>();
  for (const token of tokens) {
    const word = token.toLowerCase().replace(/['’].*$/, '');
    if (word.length > 2 && !STOP_WORDS.has(word) && !/^\d+$/.test(word)) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }
  const repeated = [...frequency.entries()]
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([word, count]) => `${word} ×${count}`);

  let score = 100;
  if (wpm !== null) {
    if (wpm > 170) score -= 20;
    else if (wpm > 150) score -= 10;
    else if (wpm < 100) score -= 8;
  }
  score -= Math.min(30, fillersPerMinute !== null ? fillersPerMinute * 4 : fillersPer100 * 3);
  score -= Math.min(15, hedgesPer100 * 2);
  score -= Math.min(20, counts.india * 5);
  score -= Math.min(10, counts.ending * 5);
  if (wordsPerSentence !== null && wordsPerSentence > 22) score -= 10;
  else if (wordsPerSentence !== null && wordsPerSentence > 17) score -= 5;
  if (longShare > 12) score -= 5;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const fixes: string[] = [];
  if (wpm !== null && wpm > 150) fixes.push('Slow down: add a // pause after each key point.');
  if (fillersPerMinute !== null ? fillersPerMinute > 2 : fillersPer100 > 3) {
    fixes.push('Fillers: keep your mouth closed until you know your first words.');
  }
  if (counts.india > 0) {
    fixes.push('Swap the India-only phrases for global ones (see the phrase bank).');
  }
  if (hedgesPer100 > 3) fixes.push("Replace 'very' and 'really' with one strong word.");
  if (wordsPerSentence !== null && wordsPerSentence > 17) {
    fixes.push('Shorter sentences: one idea per sentence.');
  }
  if (counts.ending > 0) fixes.push("End on your point, not on 'so yeah' or 'that's it'.");
  if (wpm !== null && wpm < 100) {
    fixes.push('A little faster: pauses are good, but keep the thought groups moving.');
  }

  return {
    words,
    wpm,
    counts,
    fillersPerMinute,
    fillersPer100,
    hedgesPer100,
    wordsPerSentence,
    grade,
    repeated,
    score,
    fixes,
    marks,
  };
}

/** The Mic Lab's win: a score of 80 or more on a take of at least 80 words. */
export function isMicWin(analysis: Analysis): boolean {
  return analysis.score >= 80 && analysis.words >= 80;
}

/** One saved take, for the history table. */
export interface TakeRecord {
  /** The day, as YYYY-MM-DD. */
  day: string;
  words: number;
  wpm: number | null;
  fillersPerMinute: number | null;
  score: number;
}

/** The most takes the history keeps. The first take, the baseline, always stays. */
export const MAX_TAKES = 60;

/**
 * Adds a take to the history. A take under 30 words is not saved, and the
 * same take twice in a row is saved once.
 */
export function addTake(history: readonly TakeRecord[], take: TakeRecord): TakeRecord[] {
  if (take.words < 30) return [...history];
  const last = history.at(-1);
  if (last !== undefined && last.words === take.words && last.score === take.score) {
    return [...history];
  }
  const next = [...history, take];
  if (next.length <= MAX_TAKES) return next;
  const first = next[0];
  return first === undefined ? next : [first, ...next.slice(-(MAX_TAKES - 1))];
}
