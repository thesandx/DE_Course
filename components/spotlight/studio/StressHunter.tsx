'use client';

import { useState } from 'react';

import { SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import { useSpeech } from '@/hooks/useSpeech';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom } from '@/lib/course/spotlight/rooms';
import {
  STRESS_ROUND,
  STRESS_WIN,
  stressRound,
  type StressWord,
} from '@/lib/course/spotlight/studio/games';
import { cn } from '@/lib/utils';

import { StudioFrame, WinLine } from './StudioFrame';

export interface StressHunterProps {
  won: boolean;
}

const ROOM = getRoom('stress');

interface Round {
  words: StressWord[];
  position: number;
  score: number;
  /** The syllable the learner tapped for the current word, or null. */
  picked: number | null;
  misses: string[];
  finished: boolean;
}

/** Stress Hunter: tap the syllable that carries the beat, ten words a round. */
export function StressHunter({ won: alreadyWon }: StressHunterProps) {
  const speech = useSpeech();
  const win = useStudioWin(ROOM?.win.id ?? 'stress-8', alreadyWon);
  const [round, setRound] = useState<Round | null>(null);
  const word = round?.words[round.position];

  function start(): void {
    setRound({
      words: stressRound(Math.random),
      position: 0,
      score: 0,
      picked: null,
      misses: [],
      finished: false,
    });
  }

  function answer(syllable: number): void {
    if (round === null || word === undefined || round.picked !== null) return;
    const right = syllable === word.stressed;
    setRound({
      ...round,
      picked: syllable,
      score: round.score + (right ? 1 : 0),
      misses: right ? round.misses : [...round.misses, word.shown],
    });
  }

  function next(): void {
    if (round === null || round.picked === null) return;
    if (round.position + 1 < round.words.length) {
      setRound({ ...round, position: round.position + 1, picked: null });
      return;
    }
    setRound({ ...round, finished: true });
    if (round.score >= STRESS_WIN) win.claim();
  }

  return (
    <StudioFrame
      title="Stress Hunter"
      intro="Tap the syllable that carries the beat. Ten words a round. Press Hear it after each answer to lock the sound in."
    >
      {round === null || word === undefined ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body text-ink-soft">
            Words like “development”, “analytics” and “record” trip up many speakers. One round
            takes about two minutes.
          </p>
          <Button onClick={start}>Start a round</Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-small text-ink-soft">
            Word {round.position + 1} of {STRESS_ROUND} · Score {round.score}
          </p>
          <p className="text-heading">
            {word.context !== '' ? word.context : 'Where is the beat?'}
          </p>
          <div role="group" aria-label="Syllables" className="flex flex-wrap justify-center gap-2">
            {word.syllables.map((syllable, index) => {
              const shown = round.picked !== null;
              return (
                <button
                  key={`${word.word}-${index}`}
                  type="button"
                  disabled={shown}
                  onClick={() => answer(index)}
                  className={cn(
                    'rounded-input font-display text-title min-h-14 min-w-14 border px-4 font-semibold transition-colors',
                    !shown && 'bg-surface border-line-strong hover:border-ink',
                    shown && index === word.stressed && 'bg-easy-soft border-easy text-easy',
                    shown &&
                      index === round.picked &&
                      index !== word.stressed &&
                      'bg-hard-soft border-hard text-hard',
                    shown && index !== word.stressed && index !== round.picked && 'opacity-50',
                  )}
                >
                  {syllable}
                </button>
              );
            })}
          </div>
          {round.picked !== null && (
            <p aria-live="polite" className="text-body">
              <strong className={round.picked === word.stressed ? 'text-easy' : 'text-hard'}>
                {round.picked === word.stressed ? 'Yes.' : 'Not quite.'}
              </strong>{' '}
              <span className="font-display text-title">{word.shown}</span>
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {speech.supported && (
              <Button
                variant="secondary"
                onClick={() => speech.speak(`${word.word}. ${word.word}.`, 0.8)}
              >
                Hear it
              </Button>
            )}
            {!round.finished && (
              <Button disabled={round.picked === null} onClick={next}>
                {round.position + 1 < STRESS_ROUND ? 'Next word' : 'See results'}
              </Button>
            )}
            <Button variant="quiet" onClick={start}>
              New round
            </Button>
          </div>
          {round.finished && (
            <SimVerdict
              tone={round.score >= STRESS_WIN ? 'ok' : round.score >= 5 ? 'meh' : 'no'}
              headline={`${round.score} / ${STRESS_ROUND}`}
              text={
                (round.score >= STRESS_WIN ? 'Excellent ear. ' : 'Good practice. ') +
                (round.misses.length > 0
                  ? `Say these five times each, clapping on the capitals: ${round.misses.join(', ')}.`
                  : 'A perfect round. Try a new one tomorrow.')
              }
            />
          )}
        </div>
      )}
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
