import { NextResponse } from 'next/server';

import { RateLimiter } from '@/lib/assistant/rate-limit';
import { MAX_AUDIO_BYTES, storedAudioType, TAKE_ID } from '@/lib/course/spotlight/studio/takes';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { UploadRejectedError } from '@/lib/storage-paths';
import { getCurrentUser, requireUser } from '@/services/auth.service';
import { saveTakeAudio, takeAudioUrl } from '@/services/take.service';

/**
 * `PUT /api/spotlight/takes/<id>/audio` stores the sound of one of the
 * learner's takes. The body is the recording itself, WebM, MP4 or Ogg audio,
 * at most 12 MiB. The server checks the type, the size and the first bytes
 * before it writes the object. The speech-to-text model reads it later.
 *
 * `GET` answers with a redirect to a short-lived signed URL, so playback
 * comes straight from the bucket. The folder is the session's uid, so an id
 * from someone else's account finds nothing. See ADR-0023.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Thirty recordings in ten minutes is a take every twenty seconds. */
const limiter = new RateLimiter({ limit: 30, windowMs: 10 * 60 * 1000 });

type Context = { params: Promise<{ id: string }> };

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

export async function PUT(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');

    const type = storedAudioType(request.headers.get('content-type') ?? '');
    if (type === null) {
      return json(415, 'unsupported_type', 'Send the recording as WebM, MP4 or Ogg audio.');
    }
    const declared = Number(request.headers.get('content-length') ?? '0');
    if (declared > MAX_AUDIO_BYTES) {
      return json(413, 'too_large', 'That recording is too large. Keep a take under five minutes.');
    }

    const wait = limiter.take(user.uid, Date.now());
    if (wait > 0) {
      return json(
        429,
        'rate_limited',
        `You uploaded a lot of recordings in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
        { 'Retry-After': String(wait) },
      );
    }

    const bytes = new Uint8Array(await request.arrayBuffer());
    const take = await saveTakeAudio(user.uid, id, bytes, type);
    logger.info('Take audio saved', { uid: user.uid, id, bytes: bytes.byteLength, type });
    return NextResponse.json({ take });
  } catch (error) {
    if (error instanceof UploadRejectedError) return json(400, 'rejected', error.message);
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Saving a take recording failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}

export async function GET(_request: Request, { params }: Context): Promise<NextResponse> {
  const { id } = await params;
  if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');
  const user = await getCurrentUser();
  if (user === null) return json(401, 'unauthenticated', 'Sign in to listen to your takes.');
  try {
    const url = await takeAudioUrl(user.uid, id);
    if (url === null) return json(404, 'not_found', 'That take has no recording of its sound.');
    return NextResponse.redirect(url, {
      status: 302,
      // Private: the URL is the learner's own. Shorter than the URL's lifetime.
      headers: { 'Cache-Control': 'private, max-age=1800' },
    });
  } catch (error) {
    const mapped = mapHttpError(error);
    if (mapped.status === 404) return NextResponse.json(mapped.body, { status: 404 });
    logger.error('Signing a take recording failed', error, { uid: user.uid, id });
    return json(503, 'unavailable', 'The recording could not be loaded.');
  }
}
