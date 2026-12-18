import { NextResponse } from 'next/server';
import { z } from 'zod';

import { MODEL_FAILURES } from '@/lib/assistant/failures';
import {
  buildPacketMessages,
  packetRequestSchema,
  type PacketRound,
  parsePacket,
} from '@/lib/assistant/packet';
import { RateLimiter } from '@/lib/assistant/rate-limit';
import { getMockLoop, planMock } from '@/lib/course/mock';
import { deciderFor, targetFor } from '@/lib/course/mock-packet';
import { average, problemScore, ratingFor } from '@/lib/course/mock-score';
import { getRunnable } from '@/lib/course/runnables';
import { mapHttpError } from '@/lib/http-errors';
import { logger } from '@/lib/logger';
import { requireUser } from '@/services/auth.service';
import { AssistantError, streamAnswer } from '@/services/openrouter.service';

/**
 * `POST /api/mock/packet` asks Pip to write the interviewer packet of a
 * finished mock: per round, the notes an interviewer would type for the
 * people who decide, then the committee's reading and the fixes (ADR-0031).
 *
 * The loop and seed name the questions, and the server plans them again from
 * the catalogue: the request carries only the learner's text and the facts of
 * the run. The server scores each round itself, so the rating Pip explains is
 * the scorecard's. `parsePacket` keeps only evidence whose quote is in the
 * learner's own words. Nothing is stored on the server: the mock keeps its
 * state in the browser (ADR-0017).
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A packet is one call for a whole loop. A few rewrites an hour is plenty. */
const limiter = new RateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 });

/**
 * A packet for six rounds is about 1,500 tokens of JSON. Reasoning models
 * think first, and their thinking counts against the same cap: DeepSeek V4.1
 * Flash spent 3,000 tokens on thinking and wrote nothing, and with 10,000 it
 * was cut off mid-packet (tried 2026-12-18). So the call asks for low effort,
 * and the cap is a brake on cost, not the expected size.
 */
const PACKET_MAX_TOKENS = 12_000;
const PACKET_TIMEOUT_MS = 150_000;

function json(status: number, error: string, message: string, headers?: HeadersInit): NextResponse {
  return NextResponse.json({ error, message }, { status, ...(headers && { headers }) });
}

async function readAll(stream: ReadableStream<Uint8Array>): Promise<string> {
  const decoder = new TextDecoder();
  const reader = stream.getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    text += decoder.decode(value, { stream: true });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await requireUser();

    let input: z.infer<typeof packetRequestSchema>;
    try {
      input = packetRequestSchema.parse(await request.json());
    } catch (error) {
      return json(
        400,
        'invalid_body',
        error instanceof z.ZodError ? z.prettifyError(error) : 'Body must be valid JSON',
      );
    }

    const loop = getMockLoop(input.loop);
    if (loop === undefined) return json(404, 'unknown_loop', 'That mock loop does not exist.');
    const plan = planMock(loop, input.seed);
    const matches =
      plan.length === input.rounds.length &&
      plan.every(
        (planned, index) =>
          planned.problems.length === input.rounds[index]?.questions.length &&
          planned.problems.every(
            (problem, at) => problem.slug === input.rounds[index]?.questions[at]?.slug,
          ),
      );
    if (!matches) {
      return json(400, 'plan_mismatch', 'These answers do not match the questions of this loop.');
    }

    const rounds: PacketRound[] = plan.map((planned, index) => {
      const asked = input.rounds[index]?.questions ?? [];
      const scores = planned.problems.map((problem, at) => {
        const question = asked[at];
        if (question === undefined) return 0;
        return problemScore(
          { signals: problem.signals.length, runnable: getRunnable(problem.slug) !== undefined },
          { hints: question.hints, tests: question.tests, covered: question.covered },
        );
      });
      const score = average(scores);
      return {
        name: planned.round.name,
        minutes: planned.round.minutes,
        rating: ratingFor(score),
        score,
        problems: planned.problems.map((problem) => ({
          title: problem.title,
          prompt: problem.prompt,
          signals: problem.signals,
          runnable: getRunnable(problem.slug) !== undefined,
        })),
      };
    });

    const wait = limiter.take(user.uid, Date.now());
    if (wait > 0) {
      return json(
        429,
        'rate_limited',
        `Pip wrote a lot of packets in a short time. Try again in ${Math.ceil(wait / 60)} min.`,
        { 'Retry-After': String(wait) },
      );
    }

    const target = targetFor(loop.slug);
    const stream = await streamAnswer(
      input.model,
      buildPacketMessages(
        { loopName: loop.name, target, decider: deciderFor(loop.company).who },
        rounds,
        input,
      ),
      request.signal,
      false,
      { maxTokens: PACKET_MAX_TOKENS, timeoutMs: PACKET_TIMEOUT_MS, reasoningEffort: 'low' },
    );
    const text = await readAll(stream);
    const packet = parsePacket(
      text,
      rounds.map((round, index) => ({
        rating: round.rating,
        written: (input.rounds[index]?.questions ?? []).map((question) => question.written),
      })),
      target,
    );
    if (packet === null) {
      logger.warn('Pip gave no usable packet', {
        uid: user.uid,
        loop: loop.slug,
        model: input.model,
      });
      return json(
        502,
        'no_packet',
        'Pip could not write the packet just now. Try again, or pick another model.',
      );
    }
    logger.info('Mock packet written', {
      uid: user.uid,
      loop: loop.slug,
      model: input.model,
      rounds: rounds.length,
      evidence: packet.rounds.reduce((sum, round) => sum + round.evidence.length, 0),
    });
    return NextResponse.json(packet, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof AssistantError) {
      logger.warn('Pip could not write a packet', { reason: error.reason, detail: error.message });
      const failure = MODEL_FAILURES[error.reason];
      return json(failure.status, error.reason, failure.message);
    }
    const mapped = mapHttpError(error);
    if (!mapped.exposeDetail) logger.error('Writing a mock packet failed', error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
