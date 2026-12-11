import 'server-only';

import { z } from 'zod';

import {
  chatTurnSchema,
  type NewTakeInput,
  newTakeSchema,
  type TakePatch,
} from '@/lib/course/spotlight/studio/take-schema';
import {
  looksLikeVideo,
  MAX_STORED_CHAT,
  MAX_VIDEO_BYTES,
  type SavedTake,
  STORED_VIDEO_TYPES,
  type StoredVideoType,
} from '@/lib/course/spotlight/studio/takes';
import { logger } from '@/lib/logger';
import { buildObjectPath, UploadRejectedError } from '@/lib/storage-paths';
import { NOTEBOOK_COLLECTION } from '@/services/notes.service';
import { createRepository, type Repository, type StoredDocument } from '@/services/repository';
import { createSignedReadUrl, saveObject } from '@/services/storage.service';

/**
 * The Mic Lab's recorded takes, in the learner's account. See ADR-0022.
 *
 * A take is a document at `notebooks/{uid}/takes/{id}`: its transcript, its
 * numbers, the coach's feedback and the follow-up conversation. Takes grow
 * without a limit, so they are a subcollection, with an auto-generated id.
 * The video is an object at `take-videos/{uid}/{id}.webm` (or `.mp4`) in the
 * app bucket. The uid always comes from the session.
 *
 * A removed take is soft-deleted, and its video stays in the bucket, so a
 * mistaken remove can be undone (docs/data-recovery.md).
 */

export const TAKES_SUBCOLLECTION = 'takes';
const VIDEO_FOLDER = 'take-videos';

/** One page of the learner's takes, newest first. */
export const TAKES_PAGE_SIZE = 30;

/** Long enough to watch a take and scrub back; the video route signs a fresh one on every load. */
export const TAKE_VIDEO_URL_TTL_MS = 2 * 60 * 60 * 1000;

export const takeDocumentSchema = newTakeSchema.extend({
  video: z
    .object({
      path: z.string().min(1).max(512),
      type: z.enum(STORED_VIDEO_TYPES),
      bytes: z.number().int().min(1).max(MAX_VIDEO_BYTES),
    })
    .nullable(),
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
    words: document.words,
    wpm: document.wpm,
    fillersPerMinute: document.fillersPerMinute,
    hedgesPer100: document.hedgesPer100,
    indiaPhrases: document.indiaPhrases,
    score: document.score,
    video:
      document.video === null ? null : { type: document.video.type, bytes: document.video.bytes },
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
  const document: TakeDocument = { ...input, video: null, feedback: null, chat: [] };
  const id = await takesOf(uid).create(document);
  logger.info('Take saved', { uid, id, words: input.words, seconds: Math.round(input.seconds) });
  return toSavedTake(await getTake(uid, id));
}

/** Saves the coach's feedback, the follow-up conversation, or a transcript added later. */
export async function updateTake(uid: string, id: string, patch: TakePatch): Promise<SavedTake> {
  await getTake(uid, id);
  const change: Partial<TakeDocument> = {};
  if (patch.feedback !== undefined) change.feedback = patch.feedback;
  if (patch.chat !== undefined) change.chat = patch.chat;
  if (patch.analysis !== undefined) Object.assign(change, patch.analysis);
  await takesOf(uid).update(id, change);
  return toSavedTake(await getTake(uid, id));
}

/** Hides a take from the list. The document and its video stay, so it can be restored. */
export async function removeTake(uid: string, id: string): Promise<void> {
  await getTake(uid, id);
  await takesOf(uid).softDelete(id);
  logger.info('Take removed', { uid, id });
}

function videoPath(uid: string, id: string, type: StoredVideoType): string {
  const extension = type === 'video/mp4' ? 'mp4' : 'webm';
  return buildObjectPath({ collection: VIDEO_FOLDER, docId: uid, filename: `${id}.${extension}` });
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
