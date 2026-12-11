import { describe, expect, it } from 'vitest';

import { analyse, SAMPLE_SECONDS, SAMPLE_TAKE } from './analyse';
import { newTakeSchema, takePatchSchema } from './take-schema';
import {
  averageWpm,
  cleanTranscript,
  earlierTakes,
  followUpTurns,
  formatTakeTime,
  joinHeard,
  liveWpm,
  looksLikeAudio,
  looksLikeVideo,
  MAX_CHAT_TURNS_SENT,
  MAX_EARLIER_TAKES,
  MAX_TAKE_CHARS,
  paceBand,
  pacePosition,
  parseSavedTake,
  phraseSamples,
  pickAudioType,
  pickVideoType,
  progressSummary,
  type SavedTake,
  storedAudioType,
  storedVideoType,
  TAKE_ID,
  takeFileName,
  takeNumbers,
} from './takes';

function take(overrides: Partial<SavedTake> = {}): SavedTake {
  return {
    id: 'AbCdEfGhIjKlMnOpQrSt',
    recordedAt: '2026-12-11T09:00:00.000Z',
    topic: 'Who I am and what I build',
    seconds: 120,
    transcript: 'I build data platforms for payments.',
    words: 260,
    wpm: 130,
    fillersPerMinute: 1.5,
    hedgesPer100: 2,
    indiaPhrases: 0,
    score: 82,
    transcriptSource: 'live',
    video: null,
    audio: null,
    feedback: null,
    chat: [],
    ...overrides,
  };
}

describe('the pace meter', () => {
  it('bands a speed against the 130 wpm target', () => {
    expect(paceBand(90)).toBe('slow');
    expect(paceBand(110)).toBe('bit-slow');
    expect(paceBand(130)).toBe('good');
    expect(paceBand(150)).toBe('bit-fast');
    expect(paceBand(190)).toBe('fast');
    expect(pacePosition(40)).toBe(0);
    expect(pacePosition(130)).toBe(50);
    expect(pacePosition(300)).toBe(100);
  });

  it('reads the last 20 seconds, and waits for a few seconds of speech', () => {
    const start = 1_000_000;
    const phrases = [
      { at: start + 10_000, text: 'one two three four five six seven eight nine ten' },
      { at: start + 25_000, text: 'a b c d e f g h i j k l m n o p q r s t' },
    ];
    const samples = phraseSamples(start, phrases);
    expect(samples.map((sample) => sample.words)).toEqual([0, 10, 30]);
    expect(liveWpm(samples, 3, start + 2_000)).toBeNull();
    // 30 words in the 30 seconds since the start: 60 wpm.
    expect(liveWpm(samples, 30, start + 30_000)).toBeCloseTo(60);
    // 40 seconds in, the window starts after the 10 s sample: 20 more words in 30 s.
    expect(liveWpm(samples, 30, start + 40_000)).toBeCloseTo(40);
    expect(averageWpm(30, 5)).toBeNull();
    expect(averageWpm(260, 120)).toBeCloseTo(130);
  });

  it('joins the finished phrases with the words still being heard', () => {
    expect(
      joinHeard(
        [
          { at: 1, text: ' hello ' },
          { at: 2, text: 'world?' },
          { at: 3, text: 'we ship daily' },
        ],
        ' and more ',
      ),
    ).toBe('Hello. World? We ship daily. and more');
    expect(joinHeard([], '')).toBe('');
  });
});

describe('a recorded take', () => {
  it('keeps the numbers of the analysis, and zero for a silent take', () => {
    const numbers = takeNumbers(analyse(SAMPLE_TAKE, SAMPLE_SECONDS));
    expect(numbers.words).toBeGreaterThan(40);
    expect(numbers.indiaPhrases).toBeGreaterThan(0);
    expect(takeNumbers(null)).toMatchObject({ words: 0, wpm: null, score: 0 });
  });

  it('picks a recording format, and keeps only WebM and MP4', () => {
    expect(pickVideoType((type) => type.startsWith('video/mp4'))).toBe(
      'video/mp4;codecs=avc1,mp4a.40.2',
    );
    expect(pickVideoType(() => false)).toBeNull();
    expect(storedVideoType('video/webm;codecs=vp9,opus')).toBe('video/webm');
    expect(storedVideoType('VIDEO/MP4')).toBe('video/mp4');
    expect(storedVideoType('video/x-matroska')).toBeNull();
  });

  it('checks the first bytes of a video', () => {
    expect(looksLikeVideo(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1]), 'video/webm')).toBe(true);
    expect(looksLikeVideo(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'video/webm')).toBe(false);
    const mp4 = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69]);
    expect(looksLikeVideo(mp4, 'video/mp4')).toBe(true);
    expect(looksLikeVideo(mp4, 'video/webm')).toBe(false);
  });

  it('keeps only the sound formats the server reads, and checks their first bytes', () => {
    expect(storedAudioType('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(storedAudioType('audio/mp4')).toBe('audio/mp4');
    expect(storedAudioType('audio/OGG; codecs=opus')).toBe('audio/ogg');
    expect(storedAudioType('audio/wav')).toBeNull();
    expect(storedAudioType('video/webm')).toBeNull();
    expect(looksLikeAudio(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]), 'audio/webm')).toBe(true);
    expect(looksLikeAudio(new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0]), 'audio/ogg')).toBe(true);
    expect(looksLikeAudio(new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0]), 'audio/webm')).toBe(false);
    const m4a = new Uint8Array([0, 0, 0, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x4d]);
    expect(looksLikeAudio(m4a, 'audio/mp4')).toBe(true);
    expect(looksLikeAudio(new Uint8Array([0x49, 0x44, 0x33, 4]), 'audio/mp4')).toBe(false);
  });

  it('picks the first sound format the browser can record, or none', () => {
    expect(pickAudioType((type) => type.startsWith('audio/webm'))).toBe('audio/webm;codecs=opus');
    expect(pickAudioType((type) => type === 'audio/mp4')).toBe('audio/mp4');
    expect(pickAudioType(() => false)).toBeNull();
  });

  it('cleans a model transcript: no sound tags, tidy spaces, a take long at most', () => {
    expect(cleanTranscript('  Um, so (laughs) I build [music] data  platforms .  ')).toBe(
      'Um, so I build data platforms.',
    );
    expect(cleanTranscript('Uh, hello there. (applause)')).toBe('Uh, hello there.');
    expect(cleanTranscript('word '.repeat(2_000)).length).toBeLessThanOrEqual(MAX_TAKE_CHARS);
  });

  it('names a download by its date and format', () => {
    const name = takeFileName('2026-12-11T09:02:00.000Z', 'video/webm;codecs=vp9');
    expect(name).toMatch(/^spotlight-take-2026-12-1\d-\d{4}\.webm$/);
    expect(takeFileName('2026-12-11T09:02:00.000Z', 'video/mp4')).toMatch(/\.mp4$/);
    expect(takeFileName('2026-12-11T09:02:00.000Z', 'audio/webm;codecs=opus')).toMatch(/\.webm$/);
    expect(takeFileName('2026-12-11T09:02:00.000Z', 'audio/mp4')).toMatch(/\.m4a$/);
    expect(takeFileName('2026-12-11T09:02:00.000Z', 'audio/ogg;codecs=opus')).toMatch(/\.ogg$/);
    expect(formatTakeTime('2026-12-11T09:02:00.000Z', 'Asia/Kolkata')).toBe('Fri 11 Dec, 2:32 pm');
  });

  it('reads a take from the server, and refuses a damaged one', () => {
    const value = {
      ...take(),
      transcriptSource: 'recording',
      video: { type: 'video/webm', bytes: 1200 },
      audio: { type: 'audio/webm', bytes: 300 },
      chat: [{ who: 'learner', text: 'Why?' }, { who: 'robot' }],
    };
    expect(parseSavedTake(value)).toMatchObject({
      transcriptSource: 'recording',
      video: { type: 'video/webm', bytes: 1200 },
      audio: { type: 'audio/webm', bytes: 300 },
      chat: [{ who: 'learner', text: 'Why?' }],
    });
    // A take saved before the sound was kept has neither field.
    const { transcriptSource: _source, audio: _audio, ...older } = value;
    expect(parseSavedTake(older)).toMatchObject({ transcriptSource: null, audio: null });
    expect(parseSavedTake({ ...value, transcriptSource: 'guessed' })?.transcriptSource).toBeNull();
    expect(parseSavedTake({ ...value, id: '' })).toBeNull();
    expect(parseSavedTake({ ...value, recordedAt: 'yesterday' })).toBeNull();
    expect(parseSavedTake({ ...value, video: { type: 'image/png', bytes: 1 } })?.video).toBeNull();
    expect(parseSavedTake('take')).toBeNull();
    expect(TAKE_ID.test('AbCdEfGhIjKlMnOpQrSt')).toBe(true);
    expect(TAKE_ID.test('../other-uid/takes/x')).toBe(false);
  });
});

describe('progress and the coach', () => {
  const first = take({
    id: 'A0000000000000000001',
    recordedAt: '2026-12-01T09:00:00.000Z',
    score: 40,
    wpm: 175,
  });
  const silent = take({
    id: 'A0000000000000000002',
    recordedAt: '2026-12-02T09:00:00.000Z',
    words: 0,
  });
  const second = take({
    id: 'A0000000000000000003',
    recordedAt: '2026-12-05T09:00:00.000Z',
    score: 60,
    wpm: 150,
  });
  const third = take({
    id: 'A0000000000000000004',
    recordedAt: '2026-12-08T09:00:00.000Z',
    score: 70,
  });
  const latest = take({
    id: 'A0000000000000000005',
    recordedAt: '2026-12-11T09:00:00.000Z',
    score: 82,
  });

  it('compares the latest take with the first one that had words', () => {
    const summary = progressSummary([latest, third, silent, second, first]);
    expect(summary?.first.id).toBe(first.id);
    expect(summary?.last.id).toBe(latest.id);
    expect(progressSummary([first])).toBeNull();
  });

  it('gives the coach the last three earlier takes with words, oldest first', () => {
    const earlier = earlierTakes([latest, third, silent, second, first], latest, 'Asia/Kolkata');
    expect(earlier).toHaveLength(MAX_EARLIER_TAKES);
    expect(earlier.map((item) => item.score)).toEqual([40, 60, 70]);
    expect(earlier[0]).toMatchObject({ wpm: 175, when: 'Tue 1 Dec, 2:30 pm' });
    expect(earlierTakes([first], first)).toEqual([]);
  });

  it('sends the feedback, the latest follow-ups and the question, in pairs', () => {
    const chat = Array.from({ length: 13 }, (_, index) => ({
      who: index % 2 === 0 ? ('learner' as const) : ('coach' as const),
      text: `turn ${index}`,
    }));
    const turns = followUpTurns('1) PACE: fast.', chat, 'And now?');
    expect(turns[0]).toEqual({ who: 'coach', text: '1) PACE: fast.' });
    expect(turns[1]?.who).toBe('learner');
    expect(turns.at(-1)).toEqual({ who: 'learner', text: 'And now?' });
    expect(turns.length).toBeLessThanOrEqual(MAX_CHAT_TURNS_SENT + 2);
  });
});

describe('the server checks', () => {
  const input = {
    recordedAt: '2026-12-11T09:00:00.000Z',
    topic: 'Free topic',
    seconds: 95.4,
    transcript: '',
    ...takeNumbers(null),
  };

  it('accepts a silent take, and refuses a bad one', () => {
    expect(newTakeSchema.safeParse(input).success).toBe(true);
    expect(newTakeSchema.safeParse({ ...input, topic: '' }).success).toBe(false);
    expect(newTakeSchema.safeParse({ ...input, seconds: 3_600 }).success).toBe(false);
    expect(newTakeSchema.safeParse({ ...input, ownerId: 'someone' }).success).toBe(false);
    expect(newTakeSchema.safeParse({ ...input, recordedAt: 'today' }).success).toBe(false);
  });

  it('lets a browser name a live or typed transcript, never one made from the recording', () => {
    expect(newTakeSchema.safeParse({ ...input, transcriptSource: 'live' }).success).toBe(true);
    expect(newTakeSchema.safeParse({ ...input, transcriptSource: 'typed' }).success).toBe(true);
    expect(newTakeSchema.safeParse({ ...input, transcriptSource: 'recording' }).success).toBe(
      false,
    );
    const typed = { ...takeNumbers(null), transcript: 'Hello.', transcriptSource: 'typed' };
    expect(takePatchSchema.safeParse({ analysis: typed }).success).toBe(true);
    expect(
      takePatchSchema.safeParse({ analysis: { ...typed, transcriptSource: 'recording' } }).success,
    ).toBe(false);
    expect(takePatchSchema.safeParse({ audio: { path: 'x' } }).success).toBe(false);
  });

  it('takes one change or more, and nothing else', () => {
    expect(takePatchSchema.safeParse({ feedback: '1) PACE: good.' }).success).toBe(true);
    expect(takePatchSchema.safeParse({ chat: [{ who: 'learner', text: 'Why?' }] }).success).toBe(
      true,
    );
    expect(takePatchSchema.safeParse({}).success).toBe(false);
    expect(takePatchSchema.safeParse({ video: { path: 'x' } }).success).toBe(false);
    expect(
      takePatchSchema.safeParse({ analysis: { ...takeNumbers(null), transcript: '' } }).success,
    ).toBe(false);
  });
});
