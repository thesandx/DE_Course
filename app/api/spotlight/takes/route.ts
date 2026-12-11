import { NextResponse } from 'next/server';
import { z } from 'zod';

import { RateLimiter } from '@/lib/assistant/rate-limit';
import { newTakeSchema } from '@/lib/course/spotlight/studio/take-schema';
import { TAKE_ID } from '@/lib/course/spotlight/studio/takes';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { requireUser } from '@/services/auth.service';
import { createTake, listTakes } from '@/services/take.service';

/**
 * `GET /api/spotlight/takes` lists the learner's Mic Lab takes, newest first,
 * one page at a time (`?cursor=<id>` for the next). `POST` saves a new take
 * without its video; the video follows with `PUT .../<id>/video`.
 *
 * Takes are private: both need a session, and the uid comes from it. See
 * ADR-0022.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Sixty takes in ten minutes is far more than anyone speaks; more is a script. */
const limiter = new RateLimiter({ limit: 60, windowMs: 10 * 60 * 1000 });

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

function failed(error: unknown, what: string): NextResponse {
  const mapped = mapHttpError(error);
  if (!mapped.exposeDetail) logger.error(what, error);
  return NextResponse.json(mapped.body, { status: mapped.status });
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const cursor = new URL(request.url).searchParams.get('cursor') ?? '';
    if (cursor !== '' && !TAKE_ID.test(cursor)) {
      return json(400, 'invalid_cursor', 'That page of takes does not exist.');
    }
    const page = await listTakes(user.uid, cursor);
    return NextResponse.json(page, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return failed(error, 'Listing takes failed');
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const user = await requireUser();

    let input: z.infer<typeof newTakeSchema>;
    try {
      input = newTakeSchema.parse(await request.json());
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
        `You saved a lot of takes in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
        { 'Retry-After': String(wait) },
      );
    }

    const take = await createTake(user.uid, input);
    return NextResponse.json({ take }, { status: 201 });
  } catch (error) {
    return failed(error, 'Saving a take failed');
  }
}
