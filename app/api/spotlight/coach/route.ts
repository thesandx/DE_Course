import { NextResponse } from 'next/server';
import { z } from 'zod';

import { MODEL_FAILURES } from '@/lib/assistant/failures';
import { RateLimiter } from '@/lib/assistant/rate-limit';
import {
  buildCoachMessages,
  COACH_MAX_TOKENS,
  coachRequestSchema,
} from '@/lib/course/spotlight/coach';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { requireUser } from '@/services/auth.service';
import { AssistantError, streamAnswer } from '@/services/openrouter.service';

/**
 * `POST /api/spotlight/coach` is the Spotlight studio's AI coach: a rewrite of
 * a Mic Lab take, or the practice guest's next answer in the Host Desk. The
 * reply streams back as plain UTF-8 text, like Pip's.
 *
 * Signed-in learners only: every reply costs money. Nothing is stored. The
 * guest's character comes from the catalogue on the server.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A practice interview is a dozen questions; a take is rewritten a few times a day. */
const limiter = new RateLimiter({ limit: 40, windowMs: 10 * 60 * 1000 });

const COACH_TIMEOUT_MS = 60_000;

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireUser();

    let input: z.infer<typeof coachRequestSchema>;
    try {
      input = coachRequestSchema.parse(await request.json());
    } catch (error) {
      return json(
        400,
        'invalid_body',
        error instanceof z.ZodError ? z.prettifyError(error) : 'Body must be valid JSON',
      );
    }

    const wait = limiter.take(user.uid, Date.now());
    if (wait > 0) {
      return json(
        429,
        'rate_limited',
        `The coach answered a lot in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
        { 'Retry-After': String(wait) },
      );
    }

    const stream = await streamAnswer(
      input.model,
      buildCoachMessages(input),
      request.signal,
      false,
      { maxTokens: COACH_MAX_TOKENS[input.mode], timeoutMs: COACH_TIMEOUT_MS },
    );
    logger.info('Spotlight coach', { uid: user.uid, mode: input.mode, model: input.model });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        // Cloud Run and proxies pass the stream through instead of buffering it.
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    if (error instanceof AssistantError) {
      logger.warn('The Spotlight coach could not answer', {
        reason: error.reason,
        detail: error.message,
      });
      const failure = MODEL_FAILURES[error.reason];
      return json(failure.status, error.reason, failure.message);
    }
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('The Spotlight coach failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
