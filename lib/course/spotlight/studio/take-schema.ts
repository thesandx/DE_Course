/**
 * The server's checks for a Mic Lab take: the body that saves a new take,
 * and the body that changes one. Pure. The routes in
 * `app/api/spotlight/takes/` parse with them, and `services/take.service.ts`
 * builds its document schema from them. See ADR-0022.
 */

import { z } from 'zod';

import {
  MAX_FEEDBACK_CHARS,
  MAX_QUESTION_CHARS,
  MAX_STORED_CHAT,
  MAX_TAKE_CHARS,
  MAX_TAKE_SECONDS,
} from '@/lib/course/spotlight/studio/takes';

/**
 * The sources a browser may name. Only the server writes `recording`, when
 * its speech-to-text model made the text (ADR-0023).
 */
const browserSourceSchema = z.enum(['live', 'typed']);

/** The numbers the analysis gives a take. The browser measures them; they are practice data. */
export const takeNumbersSchema = z.object({
  words: z.number().int().min(0).max(5_000),
  wpm: z.number().min(0).max(400).nullable(),
  fillersPerMinute: z.number().min(0).max(200).nullable(),
  hedgesPer100: z.number().min(0).max(100),
  indiaPhrases: z.number().int().min(0).max(500),
  score: z.number().int().min(0).max(100),
});

/** One line of the conversation with the coach about a take. */
export const chatTurnSchema = z.discriminatedUnion('who', [
  z
    .object({ who: z.literal('coach'), text: z.string().trim().min(1).max(MAX_FEEDBACK_CHARS) })
    .strict(),
  z
    .object({ who: z.literal('learner'), text: z.string().trim().min(1).max(MAX_QUESTION_CHARS) })
    .strict(),
]);

/** The body of `POST /api/spotlight/takes`. */
export const newTakeSchema = takeNumbersSchema
  .extend({
    recordedAt: z.iso.datetime(),
    topic: z.string().trim().min(1).max(120),
    // A recording can run a little past the limit before the stop lands.
    seconds: z
      .number()
      .min(0)
      .max(MAX_TAKE_SECONDS + 60),
    transcript: z.string().trim().max(MAX_TAKE_CHARS),
    // Optional: a page loaded before ADR-0023 saves takes without it.
    transcriptSource: browserSourceSchema.optional(),
  })
  .strict();

/**
 * The body of `PATCH /api/spotlight/takes/<id>`: the coach's feedback, the
 * follow-up conversation, or a transcript the learner typed, with its numbers. Every field is optional; at least one is needed.
 */
export const takePatchSchema = z
  .object({
    feedback: z.string().trim().min(1).max(MAX_FEEDBACK_CHARS).nullable(),
    chat: z.array(chatTurnSchema).max(MAX_STORED_CHAT),
    analysis: takeNumbersSchema
      .extend({
        transcript: z.string().trim().min(1).max(MAX_TAKE_CHARS),
        transcriptSource: browserSourceSchema.optional(),
      })
      .strict(),
  })
  .partial()
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, 'Send at least one change.');

export type NewTakeInput = z.infer<typeof newTakeSchema>;
export type TakePatch = z.infer<typeof takePatchSchema>;
