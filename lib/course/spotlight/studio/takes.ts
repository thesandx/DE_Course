/**
 * The Mic Lab's recorded takes: the saved record, the live pace meter, and
 * the material the AI coach reads. Pure, and free of zod, so the Mic Lab can
 * import it. The server's schemas are in `take-schema.ts`, the camera is in
 * `hooks/useTakeRecorder.ts` and the calls to the server are in
 * `hooks/useTakeLibrary.ts`. See ADR-0022.
 */

import type { Analysis } from '@/lib/course/spotlight/studio/analyse';
import { countWords } from '@/lib/course/spotlight/studio/games';

/** The speed the course aims for, in words per minute. */
export const PACE_TARGET = 130;

/**
 * A take stops by itself after five minutes. The rooms practise two-minute
 * talks, and five minutes of video stays under the upload limit.
 */
export const MAX_TAKE_SECONDS = 5 * 60;

/** About 650 words a minute of text at most: a five-minute take fits. */
export const MAX_TAKE_CHARS = 6_000;

/**
 * The largest video the server takes. Cloud Run refuses a request over
 * 32 MiB, and the recorder's bit rates make five minutes about 23 MB.
 */
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

/** The recorder's bit rates: clear enough to see posture and hands, small enough to upload. */
export const VIDEO_BITS_PER_SECOND = 550_000;
export const AUDIO_BITS_PER_SECOND = 64_000;

/** The video formats the server stores. */
export const STORED_VIDEO_TYPES = ['video/webm', 'video/mp4'] as const;
export type StoredVideoType = (typeof STORED_VIDEO_TYPES)[number];

/** The stored type for a recorder's MIME type, such as `video/webm;codecs=vp9,opus`. */
export function storedVideoType(mimeType: string): StoredVideoType | null {
  const base = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  return STORED_VIDEO_TYPES.find((type) => type === base) ?? null;
}

/**
 * True when the bytes start like a file of the type: WebM opens with the EBML
 * magic number, and MP4 has an `ftyp` box first.
 */
export function looksLikeVideo(bytes: Uint8Array, type: StoredVideoType): boolean {
  if (type === 'video/webm') {
    return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  }
  return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

/**
 * The sound of every take, recorded beside the video (or alone when the
 * camera is off). It is saved with the take, so the learner can listen back,
 * and the server's speech-to-text model makes the take's transcript from it.
 * See ADR-0023.
 */
export const SPEECH_BITS_PER_SECOND = 48_000;

/**
 * The largest recording of sound the server keeps. Five minutes at 48 kbit/s
 * is under 2 MB; Safari's AAC can run larger, so the limit leaves room.
 */
export const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

/** The sound formats the server keeps. */
export const STORED_AUDIO_TYPES = ['audio/webm', 'audio/mp4', 'audio/ogg'] as const;
export type StoredAudioType = (typeof STORED_AUDIO_TYPES)[number];

/** The stored type for a recorder's MIME type, such as `audio/webm;codecs=opus`. */
export function storedAudioType(mimeType: string): StoredAudioType | null {
  const base = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  return STORED_AUDIO_TYPES.find((type) => type === base) ?? null;
}

/**
 * True when the bytes start like a file of the type: WebM opens with the EBML
 * magic number, MP4 has an `ftyp` box first, and Ogg opens with `OggS`.
 */
export function looksLikeAudio(bytes: Uint8Array, type: StoredAudioType): boolean {
  if (type === 'audio/webm') {
    return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  }
  if (type === 'audio/ogg') {
    return bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53;
  }
  return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

/** The sound-only formats to try, best first. Chrome takes WebM, Safari MP4, Firefox Ogg. */
export const AUDIO_TYPES: readonly string[] = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

/** The first sound-only format the browser supports, or null when it has none of them. */
export function pickAudioType(isSupported: (type: string) => boolean): string | null {
  return AUDIO_TYPES.find((type) => isSupported(type)) ?? null;
}

/**
 * A speech-to-text model's transcript, ready to score: sound tags such as
 * "(laughs)" or "[music]" go, the spaces close up, and it fits a take.
 */
export function cleanTranscript(text: string): string {
  return text
    .replace(/\([^()]{1,40}\)|\[[^[\]]{1,40}\]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim()
    .slice(0, MAX_TAKE_CHARS);
}

/**
 * Where a take's transcript came from: the speech-to-text model reading the
 * recording, the browser's live speech-to-text, or the learner's own typing.
 */
export const TRANSCRIPT_SOURCES = ['recording', 'live', 'typed'] as const;
export type TranscriptSource = (typeof TRANSCRIPT_SOURCES)[number];

/** The live pace reads the last 20 seconds, so it reacts while the learner speaks. */
export const PACE_WINDOW_MS = 20_000;

/** The pace shows only after this much speech, so the first words do not swing it. */
export const PACE_WARM_UP_MS = 5_000;

export type PaceBand = 'slow' | 'bit-slow' | 'good' | 'bit-fast' | 'fast';

/** Where a speed sits against the 130 wpm target. */
export function paceBand(wpm: number): PaceBand {
  if (wpm < 100) return 'slow';
  if (wpm < 120) return 'bit-slow';
  if (wpm <= 145) return 'good';
  if (wpm <= 165) return 'bit-fast';
  return 'fast';
}

export const PACE_TEXT: Readonly<
  Record<PaceBand, { label: string; hint: string; tone: 'ok' | 'meh' | 'no' }>
> = {
  slow: {
    label: 'Too slow',
    hint: 'Pick up the pace. Pause only at the end of an idea.',
    tone: 'no',
  },
  'bit-slow': { label: 'A bit slow', hint: 'Slightly faster. Keep the pauses short.', tone: 'meh' },
  good: { label: 'Good pace', hint: 'Hold this speed.', tone: 'ok' },
  'bit-fast': { label: 'A bit fast', hint: 'Slow down. Pause after each idea.', tone: 'meh' },
  fast: { label: 'Too fast', hint: 'Slow down. Breathe, and finish each sentence.', tone: 'no' },
};

/** The words heard so far at a moment of the take. */
export interface WordSample {
  /** Milliseconds since the epoch. */
  at: number;
  /** Words heard from the start of the take until then. */
  words: number;
}

/** A finished phrase of speech-to-text, and when it was heard. */
export interface HeardPhrase {
  at: number;
  text: string;
}

/** The running word count after each phrase, from a first sample of 0 at the start. */
export function phraseSamples(startedAt: number, phrases: readonly HeardPhrase[]): WordSample[] {
  const samples: WordSample[] = [{ at: startedAt, words: 0 }];
  let words = 0;
  for (const phrase of phrases) {
    words += countWords(phrase.text);
    samples.push({ at: phrase.at, words });
  }
  return samples;
}

/**
 * The phrases and the unfinished words, as one text. Speech-to-text ends a
 * phrase at a pause and adds no full stop, so each finished phrase becomes a
 * sentence: a capital first and a full stop last. The sentence numbers of the
 * analysis need them.
 */
export function joinHeard(phrases: readonly HeardPhrase[], partial: string): string {
  const sentences = phrases
    .map((phrase) => phrase.text.trim())
    .filter((text) => text !== '')
    .map((text) => {
      const capital = text.charAt(0).toUpperCase() + text.slice(1);
      return /[.!?,;:]$/.test(capital) ? capital : `${capital}.`;
    });
  return [...sentences, partial.trim()].filter((part) => part !== '').join(' ');
}

/**
 * The speed of the last `windowMs`, in words per minute: the words heard since
 * the newest sample at or before the window's start. Null in the first
 * seconds of a take, when a few words would swing it.
 */
export function liveWpm(
  samples: readonly WordSample[],
  words: number,
  now: number,
  windowMs = PACE_WINDOW_MS,
): number | null {
  const first = samples[0];
  if (first === undefined || now - first.at < PACE_WARM_UP_MS) return null;
  const windowStart = now - windowMs;
  let base = first;
  for (const sample of samples) {
    if (sample.at <= windowStart) base = sample;
    else break;
  }
  const minutes = (now - base.at) / 60_000;
  return minutes <= 0 ? null : Math.max(0, words - base.words) / minutes;
}

/** The speed of the whole take, in words per minute. Null under ten seconds. */
export function averageWpm(words: number, seconds: number): number | null {
  return seconds < 10 ? null : (words / seconds) * 60;
}

/** Where a speed sits on the meter, from 0 to 100. The scale runs 60 to 200 wpm. */
export function pacePosition(wpm: number): number {
  return Math.min(100, Math.max(0, ((wpm - 60) / 140) * 100));
}

/** One line of the conversation with the coach about a take. */
export interface ChatTurn {
  who: 'learner' | 'coach';
  text: string;
}

/** A take's id: a Firestore auto-generated id. A route checks it before any read. */
export const TAKE_ID = /^[A-Za-z0-9]{20}$/;

/** The numbers the analysis gives a take. */
export interface TakeNumbers {
  words: number;
  wpm: number | null;
  fillersPerMinute: number | null;
  hedgesPer100: number;
  indiaPhrases: number;
  score: number;
}

/** What the browser sends to save a new take. */
export interface NewTake extends TakeNumbers {
  /** When the take was recorded, as an ISO date and time. */
  recordedAt: string;
  topic: string;
  /** The length of the take. */
  seconds: number;
  /** What speech-to-text heard, or what the learner pasted. Empty when nothing was heard. */
  transcript: string;
  /** Where the transcript came from. Only the server writes `recording`. */
  transcriptSource: Exclude<TranscriptSource, 'recording'>;
}

/** One take, as the server returns it. */
export interface SavedTake extends Omit<NewTake, 'transcriptSource'> {
  id: string;
  /** Where the transcript came from. Null for a take saved before the site recorded it. */
  transcriptSource: TranscriptSource | null;
  /** The recording, when it was uploaded. */
  video: { type: StoredVideoType; bytes: number } | null;
  /** The sound alone, when it was uploaded. Older takes have none. */
  audio: { type: StoredAudioType; bytes: number } | null;
  /** The coach's first reply about the take. */
  feedback: string | null;
  /** The follow-up questions and the coach's answers, oldest first. */
  chat: ChatTurn[];
}

/** The longest follow-up conversation a take keeps. */
export const MAX_STORED_CHAT = 40;
/** The coach's feedback on a take: six short parts. */
export const MAX_FEEDBACK_CHARS = 6_000;
/** A follow-up question about a take. */
export const MAX_QUESTION_CHARS = 1_000;

/** The numbers of a take, from its analysis. A take with no words scores 0. */
export function takeNumbers(analysis: Analysis | null): TakeNumbers {
  if (analysis === null) {
    return {
      words: 0,
      wpm: null,
      fillersPerMinute: null,
      hedgesPer100: 0,
      indiaPhrases: 0,
      score: 0,
    };
  }
  return {
    words: analysis.words,
    wpm: analysis.wpm,
    fillersPerMinute: analysis.fillersPerMinute,
    hedgesPer100: analysis.hedgesPer100,
    indiaPhrases: analysis.counts.india,
    score: analysis.score,
  };
}

function isNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

function isChatTurn(value: unknown): value is ChatTurn {
  return (
    typeof value === 'object' &&
    value !== null &&
    'who' in value &&
    (value.who === 'learner' || value.who === 'coach') &&
    'text' in value &&
    typeof value.text === 'string'
  );
}

function parseSource(value: unknown): TranscriptSource | null {
  return TRANSCRIPT_SOURCES.find((source) => source === value) ?? null;
}

function parseAudio(value: unknown): SavedTake['audio'] {
  if (typeof value !== 'object' || value === null) return null;
  const { type, bytes } = value as Record<string, unknown>;
  const stored = typeof type === 'string' ? storedAudioType(type) : null;
  return stored !== null && typeof bytes === 'number' ? { type: stored, bytes } : null;
}

function parseVideo(value: unknown): SavedTake['video'] {
  if (typeof value !== 'object' || value === null) return null;
  const { type, bytes } = value as Record<string, unknown>;
  const stored = typeof type === 'string' ? storedVideoType(type) : null;
  return stored !== null && typeof bytes === 'number' ? { type: stored, bytes } : null;
}

/** A take from the server's answer, or null when the value is not one. */
export function parseSavedTake(value: unknown): SavedTake | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const { id, recordedAt, topic, seconds, transcript, words, wpm, fillersPerMinute } = record;
  const { hedgesPer100, indiaPhrases, score, video, audio, feedback, chat } = record;
  if (typeof id !== 'string' || id === '') return null;
  if (typeof recordedAt !== 'string' || Number.isNaN(Date.parse(recordedAt))) return null;
  if (typeof topic !== 'string' || typeof transcript !== 'string') return null;
  if (typeof seconds !== 'number' || typeof words !== 'number' || typeof score !== 'number') {
    return null;
  }
  if (!isNumberOrNull(wpm) || !isNumberOrNull(fillersPerMinute)) return null;
  return {
    id,
    recordedAt,
    topic,
    seconds,
    transcript,
    transcriptSource: parseSource(record.transcriptSource),
    words,
    wpm,
    fillersPerMinute,
    hedgesPer100: typeof hedgesPer100 === 'number' ? hedgesPer100 : 0,
    indiaPhrases: typeof indiaPhrases === 'number' ? indiaPhrases : 0,
    score,
    video: parseVideo(video),
    audio: parseAudio(audio),
    feedback: typeof feedback === 'string' ? feedback : null,
    chat: Array.isArray(chat) ? chat.filter(isChatTurn) : [],
  };
}

/** Takes oldest first. */
export function sortTakes(takes: readonly SavedTake[]): SavedTake[] {
  return [...takes].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
}

/** "Fri 11 Dec, 2:32 pm", in the device's time zone unless one is given. */
export function formatTakeTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    ...(timeZone !== undefined && { timeZone }),
  }).format(new Date(iso));
}

/** The file extension of a recording's MIME type: sound-only MP4 is `.m4a`. */
export function recordingExtension(type: string): 'webm' | 'mp4' | 'm4a' | 'ogg' {
  const base = type.split(';')[0]?.trim().toLowerCase() ?? '';
  if (base === 'audio/mp4') return 'm4a';
  if (base === 'audio/ogg') return 'ogg';
  return base.endsWith('/mp4') ? 'mp4' : 'webm';
}

/** The file name of a downloaded take: `spotlight-take-2026-12-11-1432.webm`. */
export function takeFileName(recordedAt: string, type: string): string {
  const date = new Date(recordedAt);
  const pad = (value: number) => String(value).padStart(2, '0');
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `spotlight-take-${stamp}.${recordingExtension(type)}`;
}

/** The recording formats to try, best first. Chrome and Firefox take WebM; Safari takes MP4. */
export const VIDEO_TYPES: readonly string[] = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4',
];

/** The first recording format the browser supports, or null to let it choose. */
export function pickVideoType(isSupported: (type: string) => boolean): string | null {
  return VIDEO_TYPES.find((type) => isSupported(type)) ?? null;
}

/** The first and the latest takes with words, for the "since your first take" line. */
export function progressSummary(takes: readonly SavedTake[]): {
  first: SavedTake;
  last: SavedTake;
  count: number;
} | null {
  const spoken = sortTakes(takes).filter((take) => take.words > 0);
  const first = spoken[0];
  const last = spoken.at(-1);
  if (first === undefined || last === undefined || spoken.length < 2) return null;
  return { first, last, count: spoken.length };
}

/** The most earlier takes the coach compares a take with. */
export const MAX_EARLIER_TAKES = 3;
/** The coach reads the start of an earlier take only. */
export const EARLIER_EXCERPT_CHARS = 600;

/** An earlier take, as the coach reads it. */
export interface EarlierTake {
  when: string;
  topic: string;
  wpm: number | null;
  fillersPerMinute: number | null;
  score: number;
  transcript: string;
}

/**
 * The takes recorded before `take` that had words, newest three, oldest first,
 * as the coach reads them to judge the learner's progress.
 */
export function earlierTakes(
  takes: readonly SavedTake[],
  take: Pick<SavedTake, 'id' | 'recordedAt'>,
  timeZone?: string,
): EarlierTake[] {
  return sortTakes(takes)
    .filter((other) => other.id !== take.id && other.recordedAt < take.recordedAt)
    .filter((other) => other.words > 0)
    .slice(-MAX_EARLIER_TAKES)
    .map((other) => ({
      when: formatTakeTime(other.recordedAt, timeZone),
      topic: other.topic.slice(0, 120),
      wpm: other.wpm === null ? null : Math.round(other.wpm),
      fillersPerMinute:
        other.fillersPerMinute === null ? null : Math.round(other.fillersPerMinute * 10) / 10,
      score: other.score,
      transcript: other.transcript.slice(0, EARLIER_EXCERPT_CHARS),
    }));
}

/** The coach sees the feedback and the last ten follow-up turns. */
export const MAX_CHAT_TURNS_SENT = 10;

/** The turns of a follow-up question: the feedback, the latest chat and the question. */
export function followUpTurns(
  feedback: string,
  chat: readonly ChatTurn[],
  question: string,
): ChatTurn[] {
  let recent = chat.slice(-MAX_CHAT_TURNS_SENT);
  // The model reads the turns in pairs: drop a coach answer left without its question.
  if (recent[0]?.who === 'coach') recent = recent.slice(1);
  return [{ who: 'coach', text: feedback }, ...recent, { who: 'learner', text: question }];
}
