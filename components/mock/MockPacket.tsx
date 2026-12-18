'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

import { PipMascot } from '@/components/assistant/PipMascot';
import { codeKeyFor, draftKeyFor } from '@/components/mock/MockQuestion';
import { Alert } from '@/components/ui/Alert';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { usePipModels } from '@/hooks/usePipModels';
import { type AssistantModel, MODEL_STORAGE_KEY, startingModel } from '@/lib/assistant/models';
import { MAX_PACKET_ANSWER_CHARS, MAX_PACKET_TOTAL_CHARS } from '@/lib/assistant/packet';
import {
  deciderFor,
  draftPacket,
  levelLabel,
  mergePipPacket,
  type Packet,
  packetKeyFor,
  type PacketRoundInput,
  parseStoredPacket,
  pipPacketSchema,
  type StoredPacket,
  targetFor,
} from '@/lib/course/mock-packet';
import { percent, toneOf, type Verdict } from '@/lib/course/mock-score';
import { elapsedMs, type MockSession } from '@/lib/course/mock-session';
import type { MockLoopView, MockRoundView } from '@/types/mock';

export interface MockPacketProps {
  loop: MockLoopView;
  rounds: readonly MockRoundView[];
  session: MockSession;
  scores: readonly number[];
  verdict: Verdict;
  limits: readonly number[];
  storageKey: string;
  /** False when the server has no OpenRouter key: the draft packet only. */
  pipEnabled: boolean;
  onBack: () => void;
  headingRef: React.Ref<HTMLHeadingElement>;
}

const BADGE_TONE: Readonly<Record<Verdict['tone'], BadgeTone>> = {
  easy: 'success',
  medium: 'brand',
  hard: 'danger',
};

/** How the people who decide read a packet: what to do in the room so the notes carry it. */
const READING_TIPS = [
  'Think out loud. The interviewer can only write down what you said, including the options you rejected and why.',
  'Give numbers that survive being copied: scale, latency, cost, and your own part next to the team’s.',
  'Keep your stories the same across rounds. Two interviewers who heard different versions can turn a lean hire into a no.',
  'Take a hint where it can be seen: repeat it back, then extend it. How you use a nudge is collaboration evidence.',
  'Pitch scope at the level you want: platforms, trade-offs and the people you grew, not tickets.',
];

function readModel(models: readonly AssistantModel[]): string {
  try {
    return startingModel(window.localStorage.getItem(MODEL_STORAGE_KEY), models);
  } catch {
    return startingModel(null, models);
  }
}

function modelName(id: string, models: readonly AssistantModel[]): string {
  return models.find((model) => model.id === id)?.label ?? id;
}

/** What the learner wrote for each question, read back from this browser. */
function useWrittenAll(storageKey: string, rounds: readonly MockRoundView[]): string[][] | null {
  const [written, setWritten] = useState<string[][] | null>(null);
  useEffect(() => {
    const read = (key: string): string => {
      try {
        return window.localStorage.getItem(key) ?? '';
      } catch {
        // Storage can be blocked. The packet then has no text to quote.
        return '';
      }
    };
    // Reading browser storage is only possible after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the loop's work once, on mount
    setWritten(
      rounds.map((round) =>
        round.questions.map((question) =>
          read(
            question.runner !== undefined
              ? codeKeyFor(storageKey, question.slug)
              : draftKeyFor(storageKey, question.slug),
          ),
        ),
      ),
    );
  }, [storageKey, rounds]);
  return written;
}

/**
 * The interviewer packet: what the people who decide read instead of the
 * interview. A feedback form per round, the committee's reading and what to
 * fix. A draft comes from the run's facts; Pip can rewrite it as an
 * interviewer would, with quotes from the learner's own answers (ADR-0031).
 */
export function MockPacket({
  loop,
  rounds,
  session,
  scores,
  verdict,
  limits,
  storageKey,
  pipEnabled,
  onBack,
  headingRef,
}: MockPacketProps) {
  const models = usePipModels();
  const written = useWrittenAll(storageKey, rounds);
  const [stored, setStored] = useState<StoredPacket | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const key = packetKeyFor(storageKey);
  const target = targetFor(loop.slug);
  const decider = deciderFor(loop.company);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    try {
      // Reading browser storage is only possible after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restores Pip's packet once, on mount
      setStored(parseStoredPacket(window.localStorage.getItem(key)));
    } catch {
      setStored(null);
    }
  }, [key]);

  const inputs = useMemo((): PacketRoundInput[] => {
    return rounds.map((round, index) => {
      const record = session.rounds[index];
      const limit = limits[index] ?? 0;
      return {
        name: round.name,
        score: scores[index] ?? 0,
        timedOut: record?.timedOut ?? false,
        usedMs: record === undefined ? 0 : Math.min(elapsedMs(record, record.endedAt ?? 0), limit),
        limitMs: limit,
        questions: round.questions.map((question, at) => {
          const problem = record?.problems[at];
          return {
            title: question.title,
            signals: question.signals,
            runnable: question.runner !== undefined,
            hints: problem?.hints ?? 0,
            tests: problem?.tests ?? null,
            covered: problem?.covered ?? [],
            pip: problem?.pip,
            written: written?.[index]?.[at] ?? '',
          };
        }),
      };
    });
  }, [rounds, session, scores, limits, written]);

  const draft = draftPacket(inputs, verdict.label, target);
  const packet: Packet =
    stored === null ? draft : mergePipPacket(draft, inputs, stored.pip, target);

  async function askPip() {
    setBusy(true);
    setError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    const count = inputs.reduce((sum, round) => sum + round.questions.length, 0);
    const room = Math.min(
      MAX_PACKET_ANSWER_CHARS,
      Math.floor(MAX_PACKET_TOTAL_CHARS / Math.max(1, count)),
    );
    const model = readModel(models);
    try {
      const response = await fetch('/api/mock/packet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loop: loop.slug,
          seed: session.seed,
          model,
          rounds: inputs.map((round, index) => ({
            timedOut: round.timedOut,
            usedMinutes: Math.round((round.usedMs / 60_000) * 10) / 10,
            questions: round.questions.map((question, at) => ({
              slug: rounds[index]?.questions[at]?.slug ?? '',
              written: question.written.slice(0, room),
              hints: question.hints,
              tests: question.tests,
              covered: [...question.covered],
              pipGraded: question.pip !== undefined,
            })),
          })),
        }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(170_000)]),
      });
      const body: unknown = await response.json().catch(() => null);
      const pip = pipPacketSchema.safeParse(body);
      if (!response.ok || !pip.success) {
        throw new Error(
          response.status === 401
            ? 'Your session ended. Sign in again to ask Pip.'
            : typeof body === 'object' && body !== null && 'message' in body
              ? String(body.message)
              : 'Pip could not write the packet just now. Try again.',
        );
      }
      const next: StoredPacket = { model, writtenAt: Date.now(), pip: pip.data };
      setStored(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage can be blocked or full. The packet shows for this visit only.
      }
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(caught instanceof Error ? caught.message : 'Pip could not write the packet.');
    } finally {
      setBusy(false);
    }
  }

  const tone = BADGE_TONE[toneOf(packet.recommendation)];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-8 md:py-8">
      <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-4 p-6 sm:p-8">
        <p className="eyebrow text-on-night-soft">Interviewer packet: {loop.name}</p>
        <h1 ref={headingRef} tabIndex={-1} className="text-display outline-none">
          What the people who decide will read
        </h1>
        <p className="text-body text-on-night-soft max-w-3xl">
          <span className="text-on-night font-semibold">{decider.who} decides.</span> {decider.how}
        </p>
        <div className="border-night-line flex flex-wrap items-center gap-3 border-t pt-4">
          <span className="text-small text-on-night-soft">Packet recommendation</span>
          <Badge tone={tone}>{packet.recommendation}</Badge>
        </div>
      </header>

      <section
        aria-label="Who wrote this packet"
        className="bg-sunken border-line rounded-card flex flex-col gap-4 border p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <PipMascot size={40} className="shrink-0" />
          <p className="text-small text-ink-soft min-w-0">
            {packet.source === 'pip' && stored !== null
              ? `Written by Pip with ${modelName(stored.model, models)}, as your interviewers would write it. Every quote is checked against your own answers.`
              : pipEnabled
                ? 'A draft from your scores, tests, hints and clock. Ask Pip to write it as an interviewer would, with quotes from your answers and lines to say next time.'
                : 'A draft from your scores, tests, hints and clock.'}
          </p>
        </div>
        {pipEnabled ? (
          <Button
            variant={packet.source === 'pip' ? 'quiet' : 'primary'}
            onClick={() => void askPip()}
            disabled={busy || written === null}
            className="shrink-0 self-start sm:self-center"
          >
            {busy
              ? 'Pip is writing'
              : packet.source === 'pip'
                ? 'Write it again'
                : 'Have Pip write it'}
          </Button>
        ) : null}
      </section>
      {busy ? <Spinner label="Pip is reading every round" /> : null}
      {error !== null ? <Alert tone="danger" title={error} /> : null}

      <div className="grid gap-6 lg:grid-cols-5 lg:items-start">
        <section
          aria-labelledby="forms-heading"
          className="flex min-w-0 flex-col gap-4 lg:col-span-3"
        >
          <h2 id="forms-heading" className="text-title">
            Feedback forms, one per round
          </h2>
          <ol className="flex flex-col gap-4">
            {packet.rounds.map((round, index) => (
              <li key={`${round.name}-${index}`}>
                <article
                  aria-labelledby={`form-${index}`}
                  className="bg-surface border-line rounded-card shadow-card flex min-w-0 flex-col gap-4 border p-5 sm:p-6"
                >
                  <header className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 id={`form-${index}`} className="text-heading min-w-0">
                        Round {index + 1}: {round.name}
                      </h3>
                      <Badge tone={BADGE_TONE[toneOf(round.rating)]}>{round.rating}</Badge>
                    </div>
                    <p className="text-small text-ink-faint">
                      {round.questions.join('; ')}. Score {percent(round.score)}.
                    </p>
                    <p className="text-small font-semibold">
                      Level signal: {levelLabel(round.level, target, loop.company)}
                    </p>
                    {round.headline !== '' ? <p className="text-body">{round.headline}</p> : null}
                  </header>

                  <div className="flex flex-col gap-2">
                    <h4 className="eyebrow text-ink-faint">Evidence</h4>
                    {round.evidence.length === 0 ? (
                      <p className="text-small text-ink-soft">
                        Nothing in this round gives the readers evidence to quote.
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {round.evidence.map((item, at) => (
                          <li key={at} className="flex min-w-0 flex-col gap-1">
                            <p className="text-body">
                              {item.note}
                              {item.selfCheck === true ? (
                                <span className="text-small text-ink-faint"> (your own tick)</span>
                              ) : null}
                            </p>
                            {item.quote !== undefined ? (
                              <blockquote className="bg-sunken border-l-brand rounded-input text-small text-ink-soft border-l-4 px-3 py-2 break-words">
                                “{item.quote}”
                              </blockquote>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {round.concerns.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      <h4 className="eyebrow text-ink-faint">Concerns</h4>
                      <ul className="text-body flex list-disc flex-col gap-1 pl-5">
                        {round.concerns.map((concern, at) => (
                          <li key={at}>{concern}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </article>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <section
            aria-labelledby="committee-heading"
            className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5 sm:p-6"
          >
            <h2 id="committee-heading" className="text-title">
              How the decision reads
            </h2>
            <p className="text-body">{packet.committee}</p>
          </section>

          <section
            aria-labelledby="improve-heading"
            className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5 sm:p-6"
          >
            <h2 id="improve-heading" className="text-title">
              Fix before the next loop
            </h2>
            {packet.improve.length === 0 ? (
              <p className="text-body text-ink-soft">
                The notes give the readers what they need. Try a harder loop next.
              </p>
            ) : (
              <ol className="flex list-decimal flex-col gap-3 pl-5">
                {packet.improve.map((item, at) => (
                  <li key={at} className="text-body">
                    {item.fix}
                    {item.say !== undefined ? (
                      <p className="text-small text-ink-soft mt-1">
                        <span className="font-semibold">Try saying: </span>“{item.say}”
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section
            aria-labelledby="tips-heading"
            className="bg-sunken border-line rounded-card flex flex-col gap-3 border p-5 sm:p-6"
          >
            <h2 id="tips-heading" className="text-heading">
              Make the notes write themselves
            </h2>
            <ul className="text-small text-ink-soft flex list-disc flex-col gap-2 pl-5">
              {READING_TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            {loop.guideHref !== undefined ? (
              <Link
                href={loop.guideHref}
                className="text-small text-brand-deep inline-flex min-h-11 items-center font-semibold hover:underline md:min-h-0"
              >
                Read this company’s loop guide →
              </Link>
            ) : null}
          </section>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button variant="secondary" onClick={onBack}>
          Back to the scorecard
        </Button>
      </div>
    </main>
  );
}
