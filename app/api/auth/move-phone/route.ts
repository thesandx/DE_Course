import { NextResponse } from 'next/server';
import { z } from 'zod';

import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { movePhoneNumber, requireUser, verifyPhoneOwner } from '@/services/auth.service';
import { mergeLearnerFrom } from '@/services/progress.service';

/**
 * `POST /api/auth/move-phone` — move a phone number from its own account to
 * the signed-in one, and copy that account's course progress here.
 *
 * It runs when "Add number" finds the number on another account. The browser
 * signs in to that account with the OTP the person just typed, and posts its
 * ID token here as proof that they hold the phone now. See ADR-0027.
 *
 * Identity comes from the session (the account that receives the number) and
 * from the verified proof token (the account that gives it). The body carries
 * no uid.
 *
 * Progress is merged FIRST, before the number moves. If the merge fails,
 * nothing has changed and the person can try again. Running it twice copies
 * nothing new.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Strict: a body that names a uid is refused, not silently trimmed.
const bodySchema = z.strictObject({
  idToken: z
    .string()
    .min(1)
    .max(8192)
    .regex(/^[\w-]+\.[\w-]+\.[\w-]+$/, 'must be a JWT'),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const user = await requireUser();

    let parsed: z.infer<typeof bodySchema>;
    try {
      parsed = bodySchema.parse(await request.json());
    } catch (error) {
      return NextResponse.json(
        {
          error: 'invalid_body',
          message: error instanceof z.ZodError ? z.prettifyError(error) : 'Body must be valid JSON',
        },
        { status: 400 },
      );
    }

    const owner = await verifyPhoneOwner(user, parsed.idToken);
    await mergeLearnerFrom(user, owner.uid);
    const closed = await movePhoneNumber(user, owner);

    return NextResponse.json({ ok: true, closedOldAccount: closed });
  } catch (error) {
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Moving a phone number failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
