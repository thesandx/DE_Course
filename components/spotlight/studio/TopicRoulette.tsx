'use client';

import { useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { type SimTone, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import { useClock } from '@/hooks/useClock';
import { localDay } from '@/hooks/useRecordProgress';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom } from '@/lib/course/spotlight/rooms';
import { formatClock } from '@/lib/course/spotlight/studio/analyse';
import { TOPIC_CATEGORIES } from '@/lib/course/spotlight/studio/data-roulette';
import {
  fillersPerMinute,
  isCleanRound,
  pick,
  type RouletteRound,
  SPEAK_LENGTHS,
  THINK_SECONDS,
} from '@/lib/course/spotlight/studio/games';
import { cn } from '@/lib/utils';

import { StudioFrame, WinLine } from './StudioFrame';

export interface TopicRouletteProps {
  won: boolean;
}

const ROOM = getRoom('roulette');
const ROUNDS_KEY = 'spotlight.roulette';
type Length = `${(typeof SPEAK_LENGTHS)[number]}`;

function isRound(value: unknown): value is RouletteRound {
  return (
    typeof value === 'object' &&
    value !== null &&
    'day' in value &&
    typeof value.day === 'string' &&
    'topic' in value &&
    typeof value.topic === 'string' &&
    'seconds' in value &&
    typeof value.seconds === 'number' &&
    'fillersPerMinute' in value &&
    typeof value.fillersPerMinute === 'number'
  );
}

function parseRounds(value: unknown): RouletteRound[] | undefined {
  return Array.isArray(value) ? value.filter(isRound).slice(-30) : undefined;
}

const NO_ROUNDS: RouletteRound[] = [];

interface Run {
  /** When the thinking time began. Speaking starts 15 seconds later. */
  startedAt: number;
}

interface Result {
  seconds: number;
  perMinute: number;
}

/**
 * Topic Roulette: a random topic, 15 seconds to think, then 60 to 120
 * seconds to speak. The learner taps the big button for every filler.
 */
export function TopicRoulette({ won: alreadyWon }: TopicRouletteProps) {
  const win = useStudioWin(ROOM?.win.id ?? 'roulette-clean', alreadyWon);
  const [rounds, setRounds] = useStoredValue(ROUNDS_KEY, parseRounds, NO_ROUNDS);
  const [category, setCategory] = useState<string>('all');
  const [length, setLength] = useState<Length>('60');
  const [topic, setTopic] = useState<{ text: string; category: string } | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [fillers, setFillers] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const now = useClock(run !== null, 200);
  const elapsed = run === null || now === 0 ? 0 : Math.max(0, (now - run.startedAt) / 1000);
  const speakFor = Number(length);
  // The stage follows the clock, without an effect: 15 seconds to think, then speak.
  const speaking = run !== null && elapsed >= THINK_SECONDS;
  const speakStart = run === null ? 0 : run.startedAt + THINK_SECONDS * 1000;
  const spoken = run === null || now === 0 ? 0 : Math.max(0, (now - speakStart) / 1000);
  const timeUp = speaking && spoken >= speakFor;

  function spin(nextCategory = category): void {
    const keys = nextCategory === 'all' ? Object.keys(TOPIC_CATEGORIES) : [nextCategory];
    for (let tries = 0; tries < 6; tries += 1) {
      const key = pick(keys, Math.random) ?? 'tech';
      const text = pick(TOPIC_CATEGORIES[key]?.topics ?? [], Math.random);
      if (text !== undefined && text !== topic?.text) {
        setTopic({ text, category: key });
        return;
      }
    }
  }

  function finish(seconds: number): void {
    setRun(null);
    const spokenFor = Math.min(speakFor, seconds);
    const perMinute = fillersPerMinute(fillers, spokenFor);
    setResult({ seconds: spokenFor, perMinute });
    setRounds(
      [
        ...rounds,
        {
          day: localDay(),
          topic: topic?.text ?? '',
          seconds: Math.round(spokenFor),
          fillersPerMinute: Math.round(perMinute * 10) / 10,
        },
      ].slice(-30),
    );
    if (isCleanRound(fillers, spokenFor)) win.claim();
  }

  function stop(): void {
    if (run === null) return;
    if (!speaking) {
      setRun(null);
      return;
    }
    finish((Date.now() - speakStart) / 1000);
  }

  const shape = topic === null ? '' : (TOPIC_CATEGORIES[topic.category]?.shape ?? '');
  const tone: SimTone =
    result === null ? 'meh' : result.perMinute <= 2 ? 'ok' : result.perMinute <= 5 ? 'meh' : 'no';

  return (
    <StudioFrame
      title="Topic Roulette"
      intro="Spin a topic, think for 15 seconds, then speak. Tap the big button every time you hear yourself say um, uh, basically or actually."
    >
      <div className="flex flex-col gap-4">
        <Segmented
          label="Category"
          value={category}
          onChange={(value) => {
            setCategory(value);
            spin(value);
          }}
          options={[
            { value: 'all', label: 'All' },
            ...Object.entries(TOPIC_CATEGORIES).map(([value, item]) => ({
              value,
              label: item.name,
            })),
          ]}
        />
        <Segmented
          label="Speak for"
          value={length}
          onChange={setLength}
          options={SPEAK_LENGTHS.map((value) => ({
            value: `${value}` as Length,
            label: `${value} s`,
          }))}
        />
      </div>

      <div className="bg-night-glow text-on-night rounded-card flex flex-col gap-2 p-5 text-center">
        <p className="font-display text-title">{topic?.text ?? 'Press Spin for a topic.'}</p>
        {shape !== '' && (
          <p className="text-small text-on-night-soft">
            {TOPIC_CATEGORIES[topic?.category ?? '']?.name} · Shape: {shape}
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <span className="font-display text-display leading-none font-semibold tabular-nums">
          {run === null
            ? formatClock(result?.seconds ?? 0)
            : speaking
              ? formatClock(Math.max(0, speakFor - spoken))
              : formatClock(Math.max(0, THINK_SECONDS - elapsed))}
        </span>
        <span aria-live="polite" className="text-small text-ink-soft">
          {run === null
            ? result === null
              ? 'Ready'
              : 'Done'
            : timeUp
              ? 'Time is up'
              : speaking
                ? 'Speak now'
                : 'Think…'}
        </span>
      </div>

      <button
        type="button"
        disabled={!speaking || timeUp}
        onClick={() => setFillers(fillers + 1)}
        aria-label={`Count a filler. ${fillers} so far.`}
        className={cn(
          'squish rounded-sheet font-display text-title mx-auto flex min-h-28 w-full max-w-xs flex-col items-center justify-center border font-semibold transition-colors',
          speaking && !timeUp
            ? 'bg-medium-soft border-medium-bar text-medium'
            : 'bg-sunken border-line text-ink-faint',
        )}
      >
        Filler!
        <span className="text-display">{fillers}</span>
      </button>

      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={() => spin()}>
          Spin
        </Button>
        {timeUp && run !== null ? (
          <Button onClick={() => finish(speakFor)}>See the result</Button>
        ) : (
          <Button
            disabled={run !== null}
            onClick={() => {
              if (topic === null) spin();
              setFillers(0);
              setResult(null);
              setRun({ startedAt: Date.now() });
            }}
          >
            Start
          </Button>
        )}
        <Button variant="quiet" disabled={run === null} onClick={stop}>
          Stop
        </Button>
      </div>

      {result !== null && (
        <SimVerdict
          tone={tone}
          headline={`${result.perMinute.toFixed(1)} fillers/min`}
          text={
            result.perMinute <= 2
              ? 'Clean. Next time try a harder category.'
              : result.perMinute <= 5
                ? 'Getting there. Keep your mouth closed until you know your first words.'
                : "Lots of fillers: slow down, and use 'Let me think for a second' instead."
          }
        />
      )}

      {rounds.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-heading">Recent rounds</h3>
          <ul className="divide-line border-line rounded-input divide-y border">
            {rounds
              .slice(-5)
              .reverse()
              .map((round, index) => (
                <li
                  key={`${round.day}-${index}`}
                  className="text-small grid grid-cols-1 gap-1 p-3 sm:grid-cols-[auto_1fr_auto] sm:gap-4"
                >
                  <span className="text-ink-faint">{round.day}</span>
                  <span>{round.topic}</span>
                  <span className="font-semibold whitespace-nowrap">
                    {round.seconds} s · {round.fillersPerMinute.toFixed(1)} fillers/min
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
