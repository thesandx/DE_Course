'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { type SimTone, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { useDictation } from '@/hooks/useDictation';
import { useSpeech } from '@/hooks/useSpeech';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom } from '@/lib/course/spotlight/rooms';
import { SHADOW_TRACKS } from '@/lib/course/spotlight/studio/data-shadow';
import {
  lineText,
  MY_SCRIPT_KEY,
  paceSteps,
  parseLine,
  scoreShadow,
} from '@/lib/course/spotlight/studio/shadow';
import { cn } from '@/lib/utils';

import { StudioFrame, WinLine } from './StudioFrame';

export interface ShadowStudioProps {
  won: boolean;
}

const ROOM = getRoom('shadow');
const PACES = ['110', '130', '150'] as const;
type Pace = (typeof PACES)[number];

function parseScript(value: unknown): string[] | undefined {
  return Array.isArray(value)
    ? value.filter((line): line is string => typeof line === 'string').slice(0, 20)
    : undefined;
}

const NO_LINES: string[] = [];

interface Verdict {
  tone: SimTone;
  headline: string;
  text: string;
}

/**
 * The Shadowing Studio: read a model line at a steady pace, hear it, then say
 * it and see how many of its words the speech-to-text heard.
 */
export function ShadowStudio({ won: alreadyWon }: ShadowStudioProps) {
  const dictation = useDictation();
  const speech = useSpeech();
  const win = useStudioWin(ROOM?.win.id ?? 'shadow-90', alreadyWon);
  const [mine] = useStoredValue(MY_SCRIPT_KEY, parseScript, NO_LINES);
  const tracks: Record<string, { name: string; lines: readonly string[] }> = {
    ...(mine.length > 0
      ? { mine: { name: 'My script (from the Talk Builder)', lines: mine } }
      : {}),
    ...SHADOW_TRACKS,
  };
  const [trackKey, setTrackKey] = useState<string | null>(null);
  const track = tracks[trackKey ?? (mine.length > 0 ? 'mine' : 'open')] ?? SHADOW_TRACKS.open;
  const lines = track?.lines ?? [];
  const [position, setPosition] = useState(0);
  const index = lines.length === 0 ? 0 : ((position % lines.length) + lines.length) % lines.length;
  const line = lines[index] ?? '';
  const tokens = parseLine(line);
  const [pace, setPace] = useState<Pace>('130');
  const [active, setActive] = useState<number | null>(null);
  const [heard, setHeard] = useState('');
  const [missed, setMissed] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const timers = useRef<number[]>([]);
  const heardRef = useRef('');

  const stopPlay = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
    setActive(null);
  }, []);

  useEffect(() => stopPlay, [stopPlay]);

  function reset(): void {
    stopPlay();
    speech.stop();
    setHeard('');
    setMissed([]);
    setVerdict(null);
  }

  function move(step: number): void {
    reset();
    setPosition(index + step);
  }

  function play(): void {
    reset();
    let at = 0;
    for (const step of paceSteps(line, Number(pace))) {
      timers.current.push(window.setTimeout(() => setActive(step.token), at));
      at += step.ms;
    }
    timers.current.push(
      window.setTimeout(() => {
        setActive(null);
        setVerdict({
          tone: 'ok',
          headline: 'Paced',
          text: `That was ${pace} words a minute with every pause. Now say it aloud at the same pace, twice.`,
        });
      }, at),
    );
  }

  function score(said: string): void {
    const result = scoreShadow(line, said);
    setMissed(result.missedWords);
    const tone: SimTone = result.percent >= 90 ? 'ok' : result.percent >= 70 ? 'meh' : 'no';
    setVerdict({
      tone,
      headline:
        result.percent >= 90 ? 'Locked in' : result.percent >= 70 ? 'Close' : 'Again, slower',
      text:
        `${result.percent}% of the words matched.` +
        (result.missed.length > 0 ? ` Missed: ${result.missed.slice(0, 6).join(', ')}.` : '') +
        (result.percent >= 90 ? ' Next line.' : ' Hear it once more, then try again, slower.'),
    });
    if (result.percent >= 90) win.claim();
  }

  function toggleSay(): void {
    if (dictation.listening) {
      dictation.stop();
      score(heardRef.current);
      return;
    }
    reset();
    heardRef.current = '';
    dictation.start((text) => {
      heardRef.current = `${heardRef.current} ${text}`.trim();
      setHeard(heardRef.current);
    });
  }

  // The index of each token among the line's words, so a missed word can be marked.
  const wordAt = tokens.map(
    (_, tokenIndex) =>
      tokens.slice(0, tokenIndex + 1).filter((token) => token.kind === 'word').length - 1,
  );

  return (
    <StudioFrame
      title="Shadowing Studio"
      intro="Read along at a steady pace, hear a model voice, then say the line yourself and see how close you got. Bold words carry the stress; bars are pauses."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Track"
          value={trackKey ?? (mine.length > 0 ? 'mine' : 'open')}
          onChange={(event) => {
            reset();
            setTrackKey(event.target.value);
            setPosition(0);
          }}
          options={Object.entries(tracks).map(([key, value]) => ({
            value: key,
            label: value.name,
          }))}
        />
        <Segmented
          label="Pace"
          value={pace}
          onChange={setPace}
          options={PACES.map((value) => ({ value, label: `${value} wpm` }))}
        />
      </div>

      <p className="text-small text-ink-soft">
        Line {index + 1} of {lines.length}
      </p>
      <p
        aria-label={lineText(line)}
        className="bg-sunken rounded-input font-display text-title flex flex-wrap items-center gap-x-2 gap-y-3 p-5 leading-snug"
      >
        {tokens.map((token, tokenIndex) => {
          if (token.kind === 'pause') {
            return (
              <span
                key={tokenIndex}
                aria-hidden="true"
                className={cn(
                  'rounded-pill inline-block h-6 transition-colors',
                  token.long ? 'w-2.5' : 'w-1',
                  active === tokenIndex ? 'bg-brand' : 'bg-line-strong',
                )}
              />
            );
          }
          return (
            <span
              key={tokenIndex}
              aria-hidden="true"
              className={cn(
                'rounded px-0.5 transition-colors',
                token.stressed &&
                  'decoration-brand font-bold underline decoration-2 underline-offset-4',
                active === tokenIndex && 'bg-brand text-on-night',
                missed.includes(wordAt[tokenIndex] ?? -1) && 'bg-hard-soft text-hard',
              )}
            >
              {token.text}
            </span>
          );
        })}
      </p>

      <div className="flex flex-wrap gap-3">
        <Button onClick={play}>Play pace</Button>
        {speech.supported && (
          <Button
            variant="secondary"
            onClick={() => {
              reset();
              speech.speak(lineText(line), Math.max(0.7, Math.min(1.1, Number(pace) / 150)));
            }}
          >
            {speech.speaking ? 'Playing…' : 'Hear it'}
          </Button>
        )}
        {dictation.supported && (
          <Button variant={dictation.listening ? 'dark' : 'secondary'} onClick={toggleSay}>
            {dictation.listening ? 'Stop and score' : 'Say it'}
          </Button>
        )}
        <Button variant="quiet" onClick={() => move(-1)}>
          Previous line
        </Button>
        <Button variant="quiet" onClick={() => move(1)}>
          Next line
        </Button>
      </div>
      <p aria-live="polite" className="text-small text-ink-soft">
        {dictation.error ??
          (dictation.listening
            ? dictation.partial !== ''
              ? `Hearing: ${dictation.partial}`
              : 'Listening… say the line, then press Stop and score.'
            : heard !== ''
              ? `Heard: ${heard}`
              : dictation.supported
                ? ''
                : "Speech-to-text isn't in this browser: say the line along with Play pace and listen back to a phone recording.")}
      </p>
      {verdict !== null && (
        <SimVerdict tone={verdict.tone} headline={verdict.headline} text={verdict.text} />
      )}
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
