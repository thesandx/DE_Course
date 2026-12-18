import { NextResponse } from 'next/server';

import { RateLimiter } from '@/lib/assistant/rate-limit';
import { TAKE_ID } from '@/lib/course/spotlight/studio/takes';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { requireUser } from '@/services/auth.service';
import { AssistantError, type AssistantFailure } from '@/services/openrouter.service';
import { TakeHasNoAudioError, transcribeTake } from '@/services/take.service';

/**
 * `POST /api/spotlight/takes/<id>/transcribe` makes the transcript of one of
 * the learner's takes from its stored sound, with a speech-to-text model
 * through OpenRouter. The server scores the text with the same analysis the
 * browser runs, saves both on the take, and answers `{ take, heard }`, with
 * `heard` false when the model heard no words. See ADR-0023.
 *
 * Signed-in learners only: every call costs money. The body is empty; the
 * sound comes from the bucket, under the session's uid.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Thirty transcripts in ten minutes is a take every twenty seconds. */
const limiter = new RateLimiter({ limit: 30, windowMs: 10 * 60 * 1000 });

type Context = { params: Promise<{ id: string }> };

/** What the learner sees when no model could make the text. The take keeps its transcript. */
const TRANSCRIBE_FAILURES: Readonly<Record<AssistantFailure, { status: number; message: string }>> =
  {
    not_configured: {
      status: 503,
      message: 'Speech-to-text from the recording is not set up yet. The live transcript is kept.',
    },
    model_blocked: {
      status: 503,
      message:
        'The OpenRouter account does not allow the speech-to-text models. The live transcript is kept.',
    },
    // Chat-model checks; transcription never raises them, but the map is total.
    model_unavailable: {
      status: 502,
      message: 'No speech-to-text model answered. The live transcript is kept.',
    },
    images_unsupported: {
      status: 502,
      message: 'No speech-to-text model answered. The live transcript is kept.',
    },
    out_of_credits: {
      status: 402,
      message: 'The OpenRouter account is out of credit. The live transcript is kept.',
    },
    busy: {
      status: 429,
      message: 'Speech-to-text is busy right now. The live transcript is kept; try again soon.',
    },
    upstream: {
      status: 502,
      message: 'The recording could not be turned into text just now. The live transcript is kept.',
    },
  };

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

export async function POST(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');

    const wait = limiter.take(user.uid, Date.now());
    if (wait > 0) {
      return json(
        429,
        'rate_limited',
        `You made a lot of transcripts in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
        { 'Retry-After': String(wait) },
      );
    }

    const { take, heard } = await transcribeTake(user.uid, id, request.signal);
    return NextResponse.json({ take, heard }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof TakeHasNoAudioError) return json(409, 'no_audio', error.message);
    if (error instanceof AssistantError) {
      logger.warn('A Spotlight take could not be transcribed', {
        reason: error.reason,
        detail: error.message,
      });
      const failure = TRANSCRIBE_FAILURES[error.reason];
      return json(failure.status, error.reason, failure.message);
    }
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Transcribing a Spotlight take failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
