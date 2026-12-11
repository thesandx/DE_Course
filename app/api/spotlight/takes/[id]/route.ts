import { NextResponse } from 'next/server';
import { z } from 'zod';

import { RateLimiter } from '@/lib/assistant/rate-limit';
import { takePatchSchema } from '@/lib/course/spotlight/studio/take-schema';
import { TAKE_ID } from '@/lib/course/spotlight/studio/takes';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { requireUser } from '@/services/auth.service';
import { removeTake, updateTake } from '@/services/take.service';

/**
 * `PATCH /api/spotlight/takes/<id>` saves the coach's feedback on a take, the
 * follow-up conversation, or a transcript the learner added later.
 * `DELETE` hides the take; it stays restorable (soft delete). The take must
 * be in the session's own account. See ADR-0022.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Each coach reply is one save; a busy session asks a few dozen questions. */
const limiter = new RateLimiter({ limit: 120, windowMs: 10 * 60 * 1000 });

type Context = { params: Promise<{ id: string }> };

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

function failed(error: unknown, what: string): NextResponse {
  const mapped = mapHttpError(error);
  if (!mapped.exposeDetail) logger.error(what, error);
  return NextResponse.json(mapped.body, { status: mapped.status });
}

function limited(uid: string): NextResponse | null {
  const wait = limiter.take(uid, Date.now());
  if (wait <= 0) return null;
  return json(
    429,
    'rate_limited',
    `That was a lot of changes in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
    { 'Retry-After': String(wait) },
  );
}

export async function PATCH(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');

    let patch: z.infer<typeof takePatchSchema>;
    try {
      patch = takePatchSchema.parse(await request.json());
    } catch (error) {
      return json(
        400,
        'invalid_body',
        error instanceof z.ZodError ? z.prettifyError(error) : 'Body must be valid JSON',
      );
    }

    const refused = limited(user.uid);
    if (refused !== null) return refused;

    const take = await updateTake(user.uid, id, patch);
    return NextResponse.json({ take });
  } catch (error) {
    return failed(error, 'Updating a take failed');
  }
}

export async function DELETE(_request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!TAKE_ID.test(id)) return json(404, 'not_found', 'That take is not in your account.');

    const refused = limited(user.uid);
    if (refused !== null) return refused;

    await removeTake(user.uid, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return failed(error, 'Removing a take failed');
  }
}
