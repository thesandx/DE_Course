import 'server-only';

import { z } from 'zod';

import { analyse } from '@/lib/course/spotlight/studio/analyse';
import {
  chatTurnSchema,
  type NewTakeInput,
  newTakeSchema,
  type TakePatch,
} from '@/lib/course/spotlight/studio/take-schema';
import {
  cleanTranscript,
  looksLikeAudio,
  looksLikeVideo,
  MAX_AUDIO_BYTES,
  MAX_STORED_CHAT,
  MAX_VIDEO_BYTES,
  recordingExtension,
  type SavedTake,
  STORED_AUDIO_TYPES,
  STORED_VIDEO_TYPES,
  type StoredAudioType,
  type StoredVideoType,
  takeNumbers,
  TRANSCRIPT_SOURCES,
} from '@/lib/course/spotlight/studio/takes';
import { logger } from '@/lib/logger';
import { buildObjectPath, UploadRejectedError } from '@/lib/storage-paths';
import { NOTEBOOK_COLLECTION } from '@/services/notes.service';
import { type SpeechFormat, transcribeSpeech } from '@/services/openrouter.service';
import { createRepository, type Repository, type StoredDocument } from '@/services/repository';
import { createSignedReadUrl, readObject, saveObject } from '@/services/storage.service';

/**
 * The Mic Lab's recorded takes, in the learner's account. See ADR-0022.
 *
 * A take is a document at `notebooks/{uid}/takes/{id}`: its transcript, its
 * numbers, the coach's feedback and the follow-up conversation. Takes grow
 * without a limit, so they are a subcollection, with an auto-generated id.
 * The video is an object at `take-videos/{uid}/{id}.webm` (or `.mp4`) in the
 * app bucket, and the sound alone is at `take-audio/{uid}/{id}.webm` (or
 * `.m4a`, `.ogg`). The server's speech-to-text model reads the sound to write
 * the transcript (ADR-0023). The uid always comes from the session.
 *
 * A removed take is soft-deleted, and its video and sound stay in the bucket, so a
 * mistaken remove can be undone (docs/data-recovery.md).
 */

export const TAKES_SUBCOLLECTION = 'takes';
const VIDEO_FOLDER = 'take-videos';
const AUDIO_FOLDER = 'take-audio';

/** One page of the learner's takes, newest first. */
export const TAKES_PAGE_SIZE = 30;

/** Long enough to watch a take and scrub back; the video route signs a fresh one on every load. */
export const TAKE_VIDEO_URL_TTL_MS = 2 * 60 * 60 * 1000;

/** The `format` OpenRouter wants for each stored sound type. */
const SPEECH_FORMATS: Readonly<Record<StoredAudioType, SpeechFormat>> = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
};

export const takeDocumentSchema = newTakeSchema.extend({
  // The server writes `recording` when its speech-to-text model made the text.
  transcriptSource: z.enum(TRANSCRIPT_SOURCES).optional(),
  video: z
    .object({
      path: z.string().min(1).max(512),
      type: z.enum(STORED_VIDEO_TYPES),
      bytes: z.number().int().min(1).max(MAX_VIDEO_BYTES),
    })
    .nullable(),
  // Optional: takes saved before ADR-0023 have no sound of their own.
  audio: z
    .object({
      path: z.string().min(1).max(512),
      type: z.enum(STORED_AUDIO_TYPES),
      bytes: z.number().int().min(1).max(MAX_AUDIO_BYTES),
    })
    .nullable()
    .optional(),
  feedback: z.string().nullable(),
  chat: z.array(chatTurnSchema).max(MAX_STORED_CHAT),
});

export type TakeDocument = z.infer<typeof takeDocumentSchema>;

/** Thrown when a request names a take the learner does not have. */
export class TakeNotFoundError extends Error {
  constructor() {
    super('That take is not in your account.');
    this.name = 'TakeNotFoundError';
  }
}

/** Thrown when a take has no stored sound to transcribe. */
export class TakeHasNoAudioError extends Error {
  constructor() {
    super('This take has no recording of its sound in your account.');
    this.name = 'TakeHasNoAudioError';
  }
}

const repositories = new Map<string, Repository<TakeDocument>>();

function takesOf(uid: string): Repository<TakeDocument> {
  let repository = repositories.get(uid);
  if (repository === undefined) {
    repository = createRepository({
      collection: `${NOTEBOOK_COLLECTION}/${uid}/${TAKES_SUBCOLLECTION}`,
      schema: takeDocumentSchema,
    });
    if (repositories.size > 1000) repositories.clear();
    repositories.set(uid, repository);
  }
  return repository;
}

/** The take as the browser sees it: no object path. */
function toSavedTake(document: StoredDocument<TakeDocument>): SavedTake {
  return {
    id: document.id,
    recordedAt: document.recordedAt,
    topic: document.topic,
    seconds: document.seconds,
    transcript: document.transcript,
    transcriptSource: document.transcriptSource ?? null,
    words: document.words,
    wpm: document.wpm,
    fillersPerMinute: document.fillersPerMinute,
    hedgesPer100: document.hedgesPer100,
    indiaPhrases: document.indiaPhrases,
    score: document.score,
    video:
      document.video === null ? null : { type: document.video.type, bytes: document.video.bytes },
    audio:
      document.audio === undefined || document.audio === null
        ? null
        : { type: document.audio.type, bytes: document.audio.bytes },
    feedback: document.feedback,
    chat: document.chat,
  };
}

async function getTake(uid: string, id: string): Promise<StoredDocument<TakeDocument>> {
  const take = await takesOf(uid).get(id);
  if (take === null) throw new TakeNotFoundError();
  return take;
}

/** The learner's takes, newest first, one page at a time. */
export async function listTakes(
  uid: string,
  cursor?: string,
): Promise<{ takes: SavedTake[]; nextCursor: string | null }> {
  const page = await takesOf(uid).list({
    limit: TAKES_PAGE_SIZE,
    orderBy: [{ field: 'recordedAt', direction: 'desc' }],
    ...(cursor !== undefined && cursor !== '' && { cursor }),
  });
  return { takes: page.items.map(toSavedTake), nextCursor: page.nextCursor };
}

/** Saves a new take without its video. The video follows in its own request. */
export async function createTake(uid: string, input: NewTakeInput): Promise<SavedTake> {
  const document: TakeDocument = { ...input, video: null, audio: null, feedback: null, chat: [] };
  const id = await takesOf(uid).create(document);
  logger.info('Take saved', { uid, id, words: input.words, seconds: Math.round(input.seconds) });
  return toSavedTake(await getTake(uid, id));
}

/** Saves the coach's feedback, the follow-up conversation, or a new transcript and its numbers. */
export async function updateTake(uid: string, id: string, patch: TakePatch): Promise<SavedTake> {
  await getTake(uid, id);
  const change: Partial<TakeDocument> = {};
  if (patch.feedback !== undefined) change.feedback = patch.feedback;
  if (patch.chat !== undefined) change.chat = patch.chat;
  if (patch.analysis !== undefined) Object.assign(change, patch.analysis);
  await takesOf(uid).update(id, change);
  return toSavedTake(await getTake(uid, id));
}

/** Hides a take from the list. The document, its video and its sound stay, so it can be restored. */
export async function removeTake(uid: string, id: string): Promise<void> {
  await getTake(uid, id);
  await takesOf(uid).softDelete(id);
  logger.info('Take removed', { uid, id });
}

function videoPath(uid: string, id: string, type: StoredVideoType): string {
  const extension = recordingExtension(type);
  return buildObjectPath({ collection: VIDEO_FOLDER, docId: uid, filename: `${id}.${extension}` });
}

function audioPath(uid: string, id: string, type: StoredAudioType): string {
  const extension = recordingExtension(type);
  return buildObjectPath({ collection: AUDIO_FOLDER, docId: uid, filename: `${id}.${extension}` });
}

/**
 * Stores the video of a take. The server checks the size and the first bytes
 * before it writes, so nothing unchecked lands and no `tmp/` quarantine is
 * needed (the same rule as note images, ADR-0015).
 */
export async function saveTakeVideo(
  uid: string,
  id: string,
  bytes: Uint8Array,
  type: StoredVideoType,
): Promise<SavedTake> {
  if (bytes.byteLength === 0) throw new UploadRejectedError('The video is empty.');
  if (bytes.byteLength > MAX_VIDEO_BYTES) {
    throw new UploadRejectedError('That video is too large. Keep a take under five minutes.');
  }
  if (!looksLikeVideo(bytes, type)) {
    throw new UploadRejectedError('That is not a WebM or MP4 video.');
  }
  await getTake(uid, id);
  const path = videoPath(uid, id, type);
  await saveObject(path, bytes, type);
  await takesOf(uid).update(id, { video: { path, type, bytes: bytes.byteLength } });
  return toSavedTake(await getTake(uid, id));
}

/** A short-lived URL for the video of one of the learner's takes, or null when it has none. */
export async function takeVideoUrl(uid: string, id: string): Promise<string | null> {
  const take = await getTake(uid, id);
  if (take.video === null) return null;
  return createSignedReadUrl(take.video.path, TAKE_VIDEO_URL_TTL_MS);
}

/**
 * Stores the sound of a take, with the same checks as a video: the size and
 * the first bytes, before anything is written.
 */
export async function saveTakeAudio(
  uid: string,
  id: string,
  bytes: Uint8Array,
  type: StoredAudioType,
): Promise<SavedTake> {
  if (bytes.byteLength === 0) throw new UploadRejectedError('The recording is empty.');
  if (bytes.byteLength > MAX_AUDIO_BYTES) {
    throw new UploadRejectedError('That recording is too large. Keep a take under five minutes.');
  }
  if (!looksLikeAudio(bytes, type)) {
    throw new UploadRejectedError('That is not a WebM, MP4 or Ogg recording.');
  }
  await getTake(uid, id);
  const path = audioPath(uid, id, type);
  await saveObject(path, bytes, type);
  await takesOf(uid).update(id, { audio: { path, type, bytes: bytes.byteLength } });
  return toSavedTake(await getTake(uid, id));
}

/** A short-lived URL for the sound of one of the learner's takes, or null when it has none. */
export async function takeAudioUrl(uid: string, id: string): Promise<string | null> {
  const take = await getTake(uid, id);
  if (take.audio === undefined || take.audio === null) return null;
  return createSignedReadUrl(take.audio.path, TAKE_VIDEO_URL_TTL_MS);
}

/**
 * Makes the transcript of a take from its stored sound with the speech-to-text
 * model, scores it with the same analysis the browser runs, and saves both.
 * The take keeps its old transcript when the model hears no words.
 */
export async function transcribeTake(
  uid: string,
  id: string,
  signal: AbortSignal,
): Promise<{ take: SavedTake; heard: boolean }> {
  const take = await getTake(uid, id);
  if (take.audio === undefined || take.audio === null) throw new TakeHasNoAudioError();
  const bytes = await readObject(take.audio.path, MAX_AUDIO_BYTES);
  if (bytes === null) throw new TakeHasNoAudioError();
  const result = await transcribeSpeech(bytes, SPEECH_FORMATS[take.audio.type], signal);
  const transcript = cleanTranscript(result.text);
  logger.info('Take transcribed', {
    uid,
    id,
    model: result.model,
    characters: transcript.length,
  });
  if (transcript === '') return { take: toSavedTake(take), heard: false };
  await takesOf(uid).update(id, {
    ...takeNumbers(analyse(transcript, take.seconds)),
    transcript,
    transcriptSource: 'recording',
  });
  return { take: toSavedTake(await getTake(uid, id)), heard: true };
}
