import { NextResponse } from 'next/server';

import { RateLimiter } from '@/lib/assistant/rate-limit';
import { MAX_VIDEO_BYTES, storedVideoType, TAKE_ID } from '@/lib/course/spotlight/studio/takes';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { UploadRejectedError } from '@/lib/storage-paths';
import { getCurrentUser, requireUser } from '@/services/auth.service';
import { saveTakeVideo, takeVideoUrl } from '@/services/take.service';

/**
 * `PUT /api/spotlight/takes/<id>/video` stores the video of one of the
 * learner's takes. The body is the recording itself, WebM or MP4, at most
 * 30 MiB. The server checks the type, the size and the first bytes before it
 * writes the object.
 *
 * `GET` answers with a redirect to a short-lived signed URL, so playback
 * comes straight from the bucket. The folder is the session's uid, so an id
 * from someone else's account finds nothing. See ADR-0022.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Twenty videos in ten minutes is a take every thirty seconds. */
const limiter = new RateLimiter({ limit: 20, windowMs: 10 * 60 * 1000 });

type Context = { params: Promise<{ id: string }> };

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

export async function PUT(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');

    const type = storedVideoType(request.headers.get('content-type') ?? '');
    if (type === null) return json(415, 'unsupported_type', 'Send the video as WebM or MP4.');
    const declared = Number(request.headers.get('content-length') ?? '0');
    if (declared > MAX_VIDEO_BYTES) {
      return json(413, 'too_large', 'That video is too large. Keep a take under five minutes.');
    }

    const wait = limiter.take(user.uid, Date.now());
    if (wait > 0) {
      return json(
        429,
        'rate_limited',
        `You uploaded a lot of videos in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
        { 'Retry-After': String(wait) },
      );
    }

    const bytes = new Uint8Array(await request.arrayBuffer());
    const take = await saveTakeVideo(user.uid, id, bytes, type);
    logger.info('Take video saved', { uid: user.uid, id, bytes: bytes.byteLength, type });
    return NextResponse.json({ take });
  } catch (error) {
    if (error instanceof UploadRejectedError) return json(400, 'rejected', error.message);
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Saving a take video failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}

export async function GET(_request: Request, { params }: Context): Promise<NextResponse> {
  const { id } = await params;
  if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');
  const user = await getCurrentUser();
  if (user === null) return json(401, 'unauthenticated', 'Sign in to watch your takes.');
  try {
    const url = await takeVideoUrl(user.uid, id);
    if (url === null) return json(404, 'not_found', 'That take has no video.');
    return NextResponse.redirect(url, {
      status: 302,
      // Private: the URL is the learner's own. Shorter than the URL's lifetime.
      headers: { 'Cache-Control': 'private, max-age=1800' },
    });
  } catch (error) {
    const mapped = mapHttpError(error);
    if (mapped.status === 404) return NextResponse.json(mapped.body, { status: 404 });
    logger.error('Signing a take video failed', error, { uid: user.uid, id });
    return json(503, 'unavailable', 'The video could not be loaded.');
  }
}
