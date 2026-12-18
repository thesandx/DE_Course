import { NextResponse } from 'next/server';
import { z } from 'zod';

import { pipModelChoiceSchema } from '@/lib/assistant/model-schema';
import type { AssistantModel } from '@/lib/assistant/models';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { requireUser } from '@/services/auth.service';
import {
  CatalogueUnavailableError,
  listCatalogue,
  MAX_OUTPUT_USD_PER_MILLION,
} from '@/services/model-catalogue.service';
import { savePipModels } from '@/services/progress.service';

/**
 * The models in the learner's Pip dropdown.
 *
 * - `GET` lists OpenRouter's DeepSeek, Claude and OpenAI chat models, newest
 *   first. `?fresh=1` skips the server's 10-minute copy, so a model launched
 *   today shows at once.
 * - `PUT { ids }` saves the ticked models to `learners/{uid}`. Each id must be
 *   in the catalogue now; the label, note and image flag come from the
 *   catalogue, never from the body. An empty list goes back to the built-in list.
 *
 * Signed-in only: the list is public on OpenRouter, but the route must not be
 * an open proxy to it. The caller can only change their own list.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function unavailable(): NextResponse {
  return NextResponse.json(
    {
      error: 'catalogue_unavailable',
      message: 'OpenRouter did not answer. Try again in a minute.',
    },
    { status: 503 },
  );
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireUser();
    const fresh = new URL(request.url).searchParams.get('fresh') === '1';
    const models = await listCatalogue({ fresh });
    return NextResponse.json(
      { models, maxOutputPrice: MAX_OUTPUT_USD_PER_MILLION },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    if (error instanceof CatalogueUnavailableError) {
      logger.warn('The model catalogue is unavailable', { detail: error.message });
      return unavailable();
    }
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Listing Pip models failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    const user = await requireUser();

    let ids: string[];
    try {
      ids = pipModelChoiceSchema.parse(await request.json()).ids;
    } catch (error) {
      return NextResponse.json(
        {
          error: 'invalid_body',
          message: error instanceof z.ZodError ? z.prettifyError(error) : 'Body must be valid JSON',
        },
        { status: 400 },
      );
    }

    const catalogue = await listCatalogue();
    const chosen: AssistantModel[] = [];
    for (const id of new Set(ids)) {
      const found = catalogue.find((model) => model.id === id);
      if (found === undefined) {
        return NextResponse.json(
          {
            error: 'unknown_model',
            message: `${id} is not in OpenRouter's list any more. Fetch the latest models and pick again.`,
          },
          { status: 400 },
        );
      }
      chosen.push({ id: found.id, label: found.label, note: found.note, images: found.images });
    }

    await savePipModels(user, chosen);
    return NextResponse.json({ models: chosen });
  } catch (error) {
    if (error instanceof CatalogueUnavailableError) return unavailable();
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Saving Pip models failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
