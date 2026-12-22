/**
 * The backoff simulator: one model call against a busy preview model that
 * answers 429 most of the time. Pure: the seed gives the luck and the jitter.
 */

import { nextSeed } from '@/lib/course/k8s/sims/random';

export interface RetrySetup {
  attempts: number;
  /** Seconds before the first retry. Each later wait doubles. */
  initialDelay: number;
  /** The longest wait, in seconds, before jitter. */
  maxDelay: number;
  /** The chance of a 429, in percent. */
  busy: number;
}

export interface RetryAttempt {
  number: number;
  /** Seconds since the guest asked. */
  at: number;
  ok: boolean;
}

export interface RetryRun {
  attempts: readonly RetryAttempt[];
  ok: boolean;
  /** How long the guest waited, in seconds. */
  waited: number;
  /** The seed for the next run. */
  seed: number;
  tone: 'ok' | 'meh' | 'no';
  headline: string;
  text: string;
}

const RANGE = 2 ** 32;
const SUCCESS_SECONDS = 1.5;
const FAILURE_SECONDS = 0.3;
const SLOW_SECONDS = 20;

/** The wait before retry `retry` (from 1), without jitter. */
export function backoffDelay(setup: RetrySetup, retry: number): number {
  return Math.min(setup.initialDelay * 2 ** (retry - 1), setup.maxDelay);
}

export function runRetry(setup: RetrySetup, startSeed: number): RetryRun {
  let seed = startSeed;
  const random = (): number => {
    seed = nextSeed(seed);
    return seed / RANGE;
  };

  const attempts: RetryAttempt[] = [];
  let clock = 0;
  let ok = false;
  for (let number = 1; number <= setup.attempts && !ok; number += 1) {
    ok = random() * 100 >= setup.busy;
    attempts.push({ number, at: clock, ok });
    clock += ok ? SUCCESS_SECONDS : FAILURE_SECONDS;
    // Jitter: 75% to 125% of the delay, so the clients do not retry together.
    if (!ok && number < setup.attempts)
      clock += backoffDelay(setup, number) * (0.75 + random() / 2);
  }

  const wait = `${Math.round(clock)} s`;
  const base = { attempts, ok, waited: clock, seed };
  const tries = `${attempts.length} ${attempts.length === 1 ? 'attempt' : 'attempts'}`;
  if (!ok) {
    return {
      ...base,
      tone: 'no',
      headline: 'Gave up',
      text: `The model answered 429 to ${tries} in ${wait}, and the guest sees an error. More attempts or a fallback model would help.`,
    };
  }
  if (clock > SLOW_SECONDS) {
    return {
      ...base,
      tone: 'meh',
      headline: 'Slow success',
      text: `The retries saved the turn, but the guest waited ${wait}. Think about a switch of «BASIL_PROVIDER» when the model stays this busy.`,
    };
  }
  return {
    ...base,
    tone: 'ok',
    headline: 'Success',
    text: `Basil answered after ${tries}, in about ${wait}.`,
  };
}
