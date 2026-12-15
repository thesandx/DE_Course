import { NextResponse } from 'next/server';

import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { createLinkToken, requireUser } from '@/services/auth.service';

/**
 * `POST /api/auth/link-token` — a one-time token to add a sign-in method.
 *
 * The profile's "Add phone number" and "Add Google" need the account as a
 * Firebase user in the browser. The session cookie is httpOnly, so when the
 * SDK no longer holds that user, this route mints a custom token for the
 * SESSION's uid. The body is ignored: the caller cannot choose the account.
 *
 * `no-store`, because a token in a shared cache would be a sign-in for anyone.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(): Promise<NextResponse> {
  try {
    const user = await requireUser();
    const token = await createLinkToken(user);
    return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Creating a link token failed', error);
    return NextResponse.json(mapped.body, {
      status: mapped.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
