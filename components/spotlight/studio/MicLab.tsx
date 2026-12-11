'use client';

import { useCallback, useState } from 'react';

import { type SimTone, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useClock } from '@/hooks/useClock';
import { useCoach } from '@/hooks/useCoach';
import { useDictation } from '@/hooks/useDictation';
import { localDay } from '@/hooks/useRecordProgress';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { getRoom } from '@/lib/course/spotlight/rooms';
import {
  addTake,
  analyse,
  type Analysis,
  formatClock,
  isMicWin,
  type MarkKind,
  MIC_TOPICS,
  parseDuration,
  SAMPLE_SECONDS,
  SAMPLE_TAKE,
  type TakeRecord,
} from '@/lib/course/spotlight/studio/analyse';
import { cn } from '@/lib/utils';

import { Metric, StudioFrame, WinLine } from './StudioFrame';

export interface MicLabProps {
  /** True when the learner already earned the room's win. */
  won: boolean;
  /** False when the server has no AI key: the coach button hides. */
  aiEnabled: boolean;
}

const ROOM = getRoom('mic');
const TAKES_KEY = 'spotlight.takes';

const MARK_STYLE: Readonly<Record<MarkKind, { className: string; label: string }>> = {
  filler: { className: 'bg-medium-soft text-medium', label: 'filler' },
  hedge: { className: 'bg-brand-soft text-brand-deep', label: 'hedge' },
  india: { className: 'bg-hard-soft text-hard', label: 'India-only phrase' },
  ending: { className: 'bg-sunken text-ink-soft underline', label: 'weak ending' },
};

function isTake(value: unknown): value is TakeRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    'day' in value &&
    typeof value.day === 'string' &&
    'words' in value &&
    typeof value.words === 'number' &&
    'score' in value &&
    typeof value.score === 'number'
  );
}

function parseTakes(value: unknown): TakeRecord[] | undefined {
  return Array.isArray(value) ? value.filter(isTake) : undefined;
}

const NO_TAKES: TakeRecord[] = [];

function band(value: number | null, good: number, ok: number): SimTone | 'plain' {
  if (value === null) return 'plain';
  return value <= good ? 'ok' : value <= ok ? 'meh' : 'no';
}

function Marked({ text, analysis }: { text: string; analysis: Analysis }) {
  const parts: React.ReactNode[] = [];
  let position = 0;
  analysis.marks.forEach((mark, index) => {
    parts.push(text.slice(position, mark.start));
    parts.push(
      <mark
        key={index}
        title={MARK_STYLE[mark.kind].label}
        className={cn('rounded px-0.5', MARK_STYLE[mark.kind].className)}
      >
        {text.slice(mark.start, mark.end)}
      </mark>,
    );
    position = mark.end;
  });
  parts.push(text.slice(position));
  return (
    <p className="bg-sunken rounded-input text-body p-4 leading-relaxed break-words">{parts}</p>
  );
}

/**
 * The Mic Lab: speak (or paste) a take and measure it. The take stays in the
 * browser; the history of scores is kept in this browser's storage.
 */
export function MicLab({ won: alreadyWon, aiEnabled }: MicLabProps) {
  const dictation = useDictation();
  const coach = useCoach();
  const win = useStudioWin(ROOM?.win.id ?? 'mic-80', alreadyWon);
  const [takes, setTakes] = useStoredValue(TAKES_KEY, parseTakes, NO_TAKES);
  const [topic, setTopic] = useState(MIC_TOPICS[0] ?? '');
  const [transcript, setTranscript] = useState('');
  const [duration, setDuration] = useState('');
  const [clock, setClock] = useState<{ startedAt: number | null; seconds: number }>({
    startedAt: null,
    seconds: 0,
  });
  const [result, setResult] = useState<{ text: string; analysis: Analysis } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [wipeArmed, setWipeArmed] = useState(false);
  const recording = clock.startedAt !== null;

  const appendFinal = useCallback((text: string) => {
    setTranscript((current) => (current.trim() === '' ? text : `${current.trimEnd()} ${text}`));
  }, []);

  function toggleMic(): void {
    if (recording) {
      dictation.stop();
      const seconds = clock.seconds + (Date.now() - (clock.startedAt ?? Date.now())) / 1000;
      setClock({ startedAt: null, seconds });
      setDuration(formatClock(seconds));
      return;
    }
    dictation.start(appendFinal);
    setClock((current) => ({ ...current, startedAt: Date.now() }));
  }

  function run(): void {
    const text = transcript.trim();
    if (text === '') {
      setNote('Speak with the mic, or paste a transcript first.');
      return;
    }
    setNote(null);
    const seconds = parseDuration(duration) || (clock.seconds > 3 ? clock.seconds : 0);
    const analysis = analyse(text, seconds);
    setResult({ text, analysis });
    setTakes(
      addTake(takes, {
        day: localDay(),
        words: analysis.words,
        wpm: analysis.wpm,
        fillersPerMinute: analysis.fillersPerMinute,
        score: analysis.score,
      }),
    );
    if (isMicWin(analysis)) win.claim();
  }

  function clear(): void {
    setTranscript('');
    setDuration('');
    setClock({ startedAt: null, seconds: 0 });
    setResult(null);
    setNote(null);
  }

  const analysis = result?.analysis;
  const tone: SimTone =
    analysis === undefined
      ? 'meh'
      : analysis.score >= 80
        ? 'ok'
        : analysis.score >= 60
          ? 'meh'
          : 'no';
  const shown = takes.length > 7 ? [takes[0], ...takes.slice(-6)] : takes;
  const first = takes[0];
  const last = takes.at(-1);

  return (
    <StudioFrame
      title="Mic Lab"
      intro="Speak (or paste) a take. It measures your speed, fillers, hedges, India-only phrases and sentence length, and keeps your history in this browser so you can see your progress."
    >
      <Select
        label="Topic"
        value={topic}
        onChange={(event) => setTopic(event.target.value)}
        options={MIC_TOPICS.map((item) => ({ value: item, label: item }))}
      />

      <div className="flex flex-wrap items-center gap-4">
        {dictation.supported && (
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={recording}
            aria-label={recording ? 'Stop recording' : 'Start speaking'}
            className={cn(
              'squish inline-grid size-16 shrink-0 place-items-center rounded-full border transition-colors',
              recording
                ? 'bg-hard text-on-night border-hard animate-pulse'
                : 'bg-brand text-on-night border-brand shadow-glow',
            )}
          >
            <Icon name={recording ? 'stop' : 'mic'} filled={recording} className="size-7" />
          </button>
        )}
        <div className="flex min-w-0 flex-col">
          <span className="font-display text-display leading-none font-semibold tabular-nums">
            <RecordingClock clock={clock} />
          </span>
          <span aria-live="polite" className="text-small text-ink-soft">
            {dictation.error ??
              (dictation.supported
                ? recording
                  ? dictation.partial !== ''
                    ? `Hearing: ${dictation.partial.slice(-90)}`
                    : 'Listening… press again to stop.'
                  : `Press the mic and speak for two minutes on “${topic}”.`
                : "Speech-to-text isn't in this browser. Record on your phone, then paste its transcript below.")}
          </span>
        </div>
      </div>

      <Textarea
        label="Transcript"
        rows={6}
        value={transcript}
        onChange={(event) => setTranscript(event.target.value)}
        placeholder="Your words appear here as you speak. Or paste a transcript from your phone."
      />
      <Input
        label="Length of the take (m:ss)"
        value={duration}
        inputMode="numeric"
        placeholder="2:00"
        onChange={(event) => setDuration(event.target.value)}
        className="max-w-40"
      />
      <div className="flex flex-wrap gap-3">
        <Button onClick={run}>Analyse</Button>
        <Button
          variant="secondary"
          onClick={() => {
            setTranscript(SAMPLE_TAKE);
            setDuration(formatClock(SAMPLE_SECONDS));
            setNote('Sample take loaded. It is invented and full of common slips. Press Analyse.');
          }}
        >
          Load a sample take
        </Button>
        <Button variant="quiet" onClick={clear}>
          Clear
        </Button>
      </div>
      {note !== null && <p className="text-small text-ink-soft">{note}</p>}

      {analysis !== undefined && result !== null && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric value={String(analysis.score)} label="score / 100" tone={tone} />
            <Metric
              value={analysis.wpm === null ? '—' : String(Math.round(analysis.wpm))}
              label={analysis.wpm === null ? 'add the length for speed' : 'words per minute'}
              tone={
                analysis.wpm === null
                  ? 'plain'
                  : analysis.wpm >= 115 && analysis.wpm <= 150
                    ? 'ok'
                    : analysis.wpm > 170 || analysis.wpm < 95
                      ? 'no'
                      : 'meh'
              }
            />
            <Metric
              value={(analysis.fillersPerMinute ?? analysis.fillersPer100).toFixed(1)}
              label={
                analysis.fillersPerMinute === null ? 'fillers per 100 words' : 'fillers per minute'
              }
              tone={band(analysis.fillersPerMinute ?? analysis.fillersPer100, 2, 5)}
            />
            <Metric
              value={analysis.hedgesPer100.toFixed(1)}
              label="hedges per 100 words"
              tone={band(analysis.hedgesPer100, 3, 6)}
            />
            <Metric
              value={String(analysis.counts.india)}
              label="India-only phrases"
              tone={analysis.counts.india > 0 ? 'no' : 'ok'}
            />
            <Metric
              value={
                analysis.wordsPerSentence === null
                  ? '—'
                  : String(Math.round(analysis.wordsPerSentence))
              }
              label={
                analysis.wordsPerSentence === null ? 'no punctuation found' : 'words per sentence'
              }
              tone={band(analysis.wordsPerSentence, 16, 22)}
            />
            <Metric
              value={
                analysis.grade === null ? '—' : String(Math.max(1, Math.round(analysis.grade)))
              }
              label="reading grade (lower is clearer)"
              tone={band(analysis.grade, 8, 11)}
            />
            <Metric
              value={String(analysis.counts.ending)}
              label="weak endings"
              tone={analysis.counts.ending > 0 ? 'no' : 'ok'}
            />
          </div>
          <ul aria-label="What the colours mean" className="text-micro flex flex-wrap gap-2">
            {Object.values(MARK_STYLE).map((style) => (
              <li key={style.label} className={cn('rounded-pill px-2.5 py-1', style.className)}>
                {style.label}
              </li>
            ))}
          </ul>
          <Marked text={result.text} analysis={analysis} />
          {analysis.repeated.length > 0 && (
            <p className="text-small">
              <strong>Workhorse words:</strong> {analysis.repeated.join(' · ')}
            </p>
          )}
          <SimVerdict
            tone={tone}
            headline={
              analysis.score >= 80
                ? 'Stage ready'
                : analysis.score >= 60
                  ? 'Getting there'
                  : 'Rehearse again'
            }
            text={
              (analysis.fixes.length > 0
                ? `Next: ${analysis.fixes.slice(0, 2).join(' ')}`
                : 'Clean take. Record it again tomorrow, standing up.') +
              (analysis.wpm === null ? ' Add the length of the take to measure your speed.' : '')
            }
          />
        </div>
      )}

      {aiEnabled && (
        <div className="bg-sunken rounded-input flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="dark"
              disabled={coach.busy}
              onClick={() => {
                void coach.ask({ mode: 'rewrite', transcript: transcript.trim() });
              }}
            >
              {coach.busy ? 'The coach is writing…' : 'Ask the AI coach for a rewrite'}
            </Button>
            {coach.busy && (
              <Button variant="quiet" onClick={coach.stop}>
                Stop
              </Button>
            )}
          </div>
          <p className="text-small text-ink-soft">
            Sends this transcript to the AI model you picked for Pip. You get a plain-English
            rewrite, three fixes, one strength and a drill for tomorrow.
          </p>
          {coach.error !== null && <p className="text-small text-hard">{coach.error}</p>}
          {coach.text !== '' && (
            <p
              aria-live="polite"
              className="bg-surface border-line rounded-input text-body border p-4 whitespace-pre-wrap"
            >
              {coach.text}
            </p>
          )}
        </div>
      )}

      {takes.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-heading">Your takes</h3>
          <div className="border-line rounded-input overflow-x-auto border">
            <table className="text-small w-full text-left">
              <thead className="bg-sunken text-ink-soft">
                <tr>
                  {['Take', 'Date', 'Words', 'WPM', 'Fillers/min', 'Score'].map((head) => (
                    <th
                      key={head}
                      scope="col"
                      className="px-3 py-2 font-semibold whitespace-nowrap"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {shown.map((take) => {
                  if (take === undefined) return null;
                  const index = takes.indexOf(take);
                  return (
                    <tr key={`${index}-${take.day}`}>
                      <td className="px-3 py-2">{index === 0 ? 'Baseline' : `#${index + 1}`}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{take.day}</td>
                      <td className="px-3 py-2">{take.words}</td>
                      <td className="px-3 py-2">
                        {take.wpm === null ? '—' : Math.round(take.wpm)}
                      </td>
                      <td className="px-3 py-2">
                        {take.fillersPerMinute === null ? '—' : take.fillersPerMinute.toFixed(1)}
                      </td>
                      <td className="px-3 py-2 font-semibold">{take.score}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {first !== undefined && last !== undefined && takes.length > 1 && (
            <p className="text-small text-ink-soft">
              Since your baseline: score {last.score - first.score >= 0 ? '+' : ''}
              {last.score - first.score}
              {first.wpm !== null && last.wpm !== null
                ? `, speed ${Math.round(first.wpm)} → ${Math.round(last.wpm)} wpm`
                : ''}
              .
            </p>
          )}
          <div>
            <Button
              variant="quiet"
              onClick={() => {
                if (!wipeArmed) {
                  setWipeArmed(true);
                  return;
                }
                setTakes([]);
                setWipeArmed(false);
              }}
            >
              {wipeArmed ? 'Press again to delete every saved take' : 'Clear history'}
            </Button>
          </div>
        </div>
      )}

      <p className="text-micro text-ink-faint">
        Speech-to-text runs in your browser. Chrome and Edge send the sound to their maker&apos;s
        speech service to turn it into text; this app gets only the text. It often drops “um”, so
        compare yourself with yourself, week after week.
      </p>
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}

/** The clock of the take: it ticks while the learner records. */
function RecordingClock({ clock }: { clock: { startedAt: number | null; seconds: number } }) {
  const now = useClock(clock.startedAt !== null);
  const live = clock.startedAt === null ? 0 : Math.max(0, (now - clock.startedAt) / 1000);
  return <>{formatClock(clock.seconds + live)}</>;
}
