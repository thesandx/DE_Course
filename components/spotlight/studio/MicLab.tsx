'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { useClock } from '@/hooks/useClock';
import { useDictation } from '@/hooks/useDictation';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { useTakeLibrary } from '@/hooks/useTakeLibrary';
import { type Recording, useTakeRecorder } from '@/hooks/useTakeRecorder';
import { getRoom } from '@/lib/course/spotlight/rooms';
import {
  analyse,
  type Analysis,
  formatClock,
  isMicWin,
  MIC_TOPICS,
  parseDuration,
  SAMPLE_SECONDS,
  SAMPLE_TAKE,
} from '@/lib/course/spotlight/studio/analyse';
import { countWords } from '@/lib/course/spotlight/studio/games';
import {
  type HeardPhrase,
  joinHeard,
  MAX_TAKE_CHARS,
  MAX_TAKE_SECONDS,
  type NewTake,
  phraseSamples,
  takeNumbers,
} from '@/lib/course/spotlight/studio/takes';
import { cn } from '@/lib/utils';

import { PaceMeter } from './PaceMeter';
import { StudioFrame, WinLine } from './StudioFrame';
import { TakeList } from './TakeList';
import { TakeResults } from './TakeResults';
import { TakeView, type UploadState } from './TakeView';

export interface MicLabProps {
  /** True when the learner already earned the room's win. */
  won: boolean;
  /** False when the server has no AI key: the coach hides. */
  aiEnabled: boolean;
}

const ROOM = getRoom('mic');
const CAMERA_KEY = 'spotlight.mic.camera';

type Phase = 'idle' | 'starting' | 'recording' | 'saving';

/** A take the server did not accept yet, kept in the page so nothing is lost. */
interface Unsaved {
  input: NewTake;
  recording: Recording | null;
}

function parseFlag(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function without<T>(record: Readonly<Record<string, T>>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
}

/** The clock of the take: it ticks while the learner records. */
function Elapsed({ startedAt }: { startedAt: number | null }) {
  const now = useClock(startedAt !== null);
  const seconds = startedAt === null || now === 0 ? 0 : Math.max(0, (now - startedAt) / 1000);
  return <>{formatClock(seconds)}</>;
}

/** The camera while recording, mirrored like a mirror, with a recording badge. */
function CameraPreview({
  stream,
  startedAt,
}: {
  stream: MediaStream | null;
  startedAt: number | null;
}) {
  const attach = useCallback(
    (node: HTMLVideoElement | null) => {
      if (node === null || stream === null) return undefined;
      node.srcObject = stream;
      return () => {
        node.srcObject = null;
      };
    },
    [stream],
  );
  return (
    <div className="bg-night rounded-card relative aspect-video w-full overflow-hidden">
      <video
        ref={attach}
        autoPlay
        muted
        playsInline
        aria-label="Your camera"
        className="size-full -scale-x-100 object-cover"
      />
      <span className="bg-hard text-on-night rounded-pill text-micro absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 font-semibold tabular-nums">
        <span aria-hidden="true" className="bg-on-night size-2 animate-pulse rounded-full" />
        {startedAt === null ? 'Starting' : <Elapsed startedAt={startedAt} />}
      </span>
    </div>
  );
}

/**
 * The Mic Lab: record a take on camera (or with the mic only), watch the
 * transcript fill in and the pace meter move while you speak, then get the
 * numbers and the AI coach's feedback. Every take is saved to the learner's
 * account with its date and time, so they can watch their progress.
 */
export function MicLab({ won: alreadyWon, aiEnabled }: MicLabProps) {
  const dictation = useDictation();
  const recorder = useTakeRecorder();
  const library = useTakeLibrary();
  const win = useStudioWin(ROOM?.win.id ?? 'mic-80', alreadyWon);
  const [cameraWanted, setCameraWanted] = useStoredValue(CAMERA_KEY, parseFlag, true);
  const [topic, setTopic] = useState(MIC_TOPICS[0] ?? '');
  const [phase, setPhase] = useState<Phase>('idle');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [phrases, setPhrases] = useState<HeardPhrase[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [localVideos, setLocalVideos] = useState<Record<string, Recording>>({});
  const [uploads, setUploads] = useState<Record<string, UploadState>>({});
  const [unsaved, setUnsaved] = useState<Unsaved | null>(null);
  const [pasted, setPasted] = useState('');
  const [duration, setDuration] = useState('');
  const [sample, setSample] = useState<{ text: string; analysis: Analysis } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const takeView = useRef<HTMLDivElement | null>(null);
  const liveArea = useRef<HTMLDivElement | null>(null);

  const camera = cameraWanted && recorder.supported;
  const canRecord = camera || dictation.supported;
  const live = phase === 'recording' || phase === 'saving';
  const liveText = joinHeard(phrases, dictation.partial);
  const samples = useMemo(
    () => (startedAt === null ? [] : phraseSamples(startedAt, phrases)),
    [startedAt, phrases],
  );
  const openTake = library.takes.find((take) => take.id === openId) ?? null;

  const appendFinal = useCallback((text: string) => {
    const at = Date.now();
    setPhrases((current) => [...current, { at, text }]);
  }, []);

  async function upload(id: string, recording: Recording): Promise<void> {
    setUploads((current) => ({ ...current, [id]: 'uploading' }));
    const stored = await library.uploadVideo(id, recording.blob, recording.type);
    setUploads((current) =>
      stored ? without(current, id) : { ...current, [id]: 'failed' as const },
    );
  }

  async function keep(input: NewTake, recording: Recording | null): Promise<void> {
    if (recording === null && input.transcript === '') {
      setNote('Nothing was heard or recorded. Press the mic and speak again.');
      return;
    }
    const saved = await library.save(input);
    if (saved === null) {
      setUnsaved({ input, recording });
      return;
    }
    setUnsaved(null);
    setOpenId(saved.id);
    if (recording !== null) {
      setLocalVideos((current) => ({ ...current, [saved.id]: recording }));
      await upload(saved.id, recording);
    }
  }

  async function startTake(): Promise<void> {
    if (phase !== 'idle') return;
    setNote(null);
    setSample(null);
    setPhrases([]);
    let track: MediaStreamTrack | undefined;
    if (camera) {
      setPhase('starting');
      const stream = await recorder.start();
      if (stream === null) {
        setPhase('idle');
        return;
      }
      track = stream.getAudioTracks()[0];
    }
    setStartedAt(Date.now());
    if (dictation.supported) dictation.start(appendFinal, track);
    setPhase('recording');
    // On a phone, bring the camera, the pace and the transcript into view together.
    liveArea.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function stopTake(): Promise<void> {
    if (phase !== 'recording' || startedAt === null) return;
    setPhase('saving');
    dictation.stop();
    const seconds = Math.min(MAX_TAKE_SECONDS + 30, (Date.now() - startedAt) / 1000);
    const transcript = liveText.trim().slice(0, MAX_TAKE_CHARS);
    const recording = camera ? await recorder.stop() : null;
    const analysis = transcript === '' ? null : analyse(transcript, seconds);
    if (analysis !== null && isMicWin(analysis)) win.claim();
    await keep(
      {
        recordedAt: new Date(startedAt).toISOString(),
        topic,
        seconds,
        transcript,
        ...takeNumbers(analysis),
      },
      recording,
    );
    setStartedAt(null);
    setPhase('idle');
  }

  // A take stops by itself at the limit, so its video stays uploadable.
  const onTimeUp = useEffectEvent(() => {
    void stopTake();
  });
  useEffect(() => {
    if (phase !== 'recording' || startedAt === null) return undefined;
    const left = startedAt + MAX_TAKE_SECONDS * 1000 - Date.now();
    const timer = window.setTimeout(onTimeUp, Math.max(0, left));
    return () => window.clearTimeout(timer);
  }, [phase, startedAt]);

  function analysePasted(): void {
    const text = pasted.trim();
    if (text === '') {
      setNote('Paste a transcript first, or load the sample take.');
      return;
    }
    const seconds = parseDuration(duration);
    const analysis = analyse(text, seconds);
    if (text === SAMPLE_TAKE) {
      setSample({ text, analysis });
      setNote('This is the invented sample take, so it is not saved.');
      return;
    }
    setSample(null);
    setNote(null);
    if (isMicWin(analysis)) win.claim();
    setPasted('');
    setDuration('');
    void keep(
      {
        recordedAt: new Date().toISOString(),
        topic,
        seconds,
        transcript: text.slice(0, MAX_TAKE_CHARS),
        ...takeNumbers(analysis),
      },
      null,
    );
  }

  function openFromList(id: string): void {
    setOpenId(id);
    setSample(null);
    takeView.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const status =
    phase === 'starting'
      ? 'Allow the camera and the microphone when the browser asks.'
      : phase === 'saving'
        ? 'Saving your take…'
        : phase === 'recording'
          ? dictation.supported
            ? 'Recording. Press the button again to stop.'
            : 'Recording. This browser makes no live transcript; your video is still saved.'
          : canRecord
            ? `Press the ${camera ? 'record button' : 'mic'} and speak for two minutes on “${topic}”.`
            : 'This browser cannot record or make a transcript. Paste a transcript below.';

  return (
    <StudioFrame
      title="Mic Lab"
      intro="Record a take on camera. Your words appear as you speak, your pace shows live against 130 words a minute, and every take is saved to your account with its date and time, so you can watch yourself improve."
    >
      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <Select
          label="Topic"
          value={topic}
          disabled={phase !== 'idle'}
          onChange={(event) => setTopic(event.target.value)}
          options={MIC_TOPICS.map((item) => ({ value: item, label: item }))}
        />
        {recorder.supported && (
          <Switch
            label="Record video"
            hint="To watch your body language later."
            checked={cameraWanted}
            disabled={phase !== 'idle'}
            onChange={(event) => setCameraWanted(event.target.checked)}
          />
        )}
      </div>

      <div ref={liveArea} className="flex scroll-mt-20 flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4">
          {canRecord && (
            <button
              type="button"
              onClick={() => void (phase === 'recording' ? stopTake() : startTake())}
              disabled={phase === 'starting' || phase === 'saving'}
              aria-pressed={phase === 'recording'}
              aria-label={phase === 'recording' ? 'Stop the take' : 'Start a take'}
              className={cn(
                'squish inline-grid size-16 shrink-0 place-items-center rounded-full border transition-colors disabled:opacity-60',
                phase === 'recording'
                  ? 'bg-hard text-on-night border-hard'
                  : 'bg-brand text-on-night border-brand shadow-glow',
              )}
            >
              <Icon
                name={phase === 'recording' ? 'stop' : camera ? 'video' : 'mic'}
                filled={phase === 'recording'}
                className="size-7"
              />
            </button>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-display text-display leading-none font-semibold tabular-nums">
              <Elapsed startedAt={phase === 'recording' ? startedAt : null} />
            </span>
            <span aria-live="polite" className="text-small text-ink-soft">
              {status}
            </span>
          </div>
        </div>

        {(recorder.error ?? dictation.error) !== null && (
          <p role="alert" className="text-small text-hard">
            {recorder.error ?? dictation.error}
            {camera && recorder.error === null
              ? ' If this phone cannot make a transcript while it films, your video is still saved: type what you said after the take, or turn the video off for a live transcript.'
              : ''}
          </p>
        )}

        {live && (
          <div className={cn('grid gap-5', camera && 'md:grid-cols-2 md:items-start')}>
            {camera && <CameraPreview stream={recorder.stream} startedAt={startedAt} />}
            <div className="flex min-w-0 flex-col gap-5">
              {phase === 'recording' && startedAt !== null && (
                <PaceMeter words={countWords(liveText)} samples={samples} startedAt={startedAt} />
              )}
              <div className="flex flex-col gap-1">
                <p className="text-small font-semibold">Live transcript</p>
                <p
                  aria-live="polite"
                  className="bg-sunken rounded-input text-body min-h-24 p-4 leading-relaxed break-words"
                >
                  {phrases.length === 0 && dictation.partial === '' ? (
                    <span className="text-ink-faint">
                      {dictation.supported
                        ? 'Start speaking. Your words appear here as you talk.'
                        : 'No live transcript in this browser. You can type what you said after the take.'}
                    </span>
                  ) : (
                    <>
                      {joinHeard(phrases, '')}{' '}
                      <span className="text-ink-faint">{dictation.partial}</span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
        {camera && phase === 'starting' && (
          <CameraPreview stream={recorder.stream} startedAt={null} />
        )}
      </div>

      {note !== null && <p className="text-small text-ink-soft">{note}</p>}
      {library.error !== null && <p className="text-small text-hard">{library.error}</p>}

      {unsaved !== null && (
        <div className="bg-hard-soft rounded-input flex flex-col gap-2 p-4">
          <p className="text-small">
            <strong>This take is not saved yet.</strong> It is still in this page. Save it again
            before you leave.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="sm" onClick={() => void keep(unsaved.input, unsaved.recording)}>
              Save again
            </Button>
          </div>
        </div>
      )}

      <div ref={takeView} className="scroll-mt-24">
        {openTake !== null && (
          <TakeView
            take={openTake}
            takes={library.takes}
            localVideo={localVideos[openTake.id] ?? null}
            upload={uploads[openTake.id] ?? null}
            aiEnabled={aiEnabled}
            onRetryUpload={() => {
              const recording = localVideos[openTake.id];
              if (recording !== undefined) void upload(openTake.id, recording);
            }}
            onChange={library.change}
            onRemove={async (id) => {
              const removed = await library.remove(id);
              if (removed) setOpenId(null);
              return removed;
            }}
          />
        )}
        {sample !== null && <TakeResults text={sample.text} analysis={sample.analysis} />}
      </div>

      <details className="border-line rounded-input border p-4">
        <summary className="text-small cursor-pointer font-semibold">
          No mic here? Paste a transcript instead
        </summary>
        <div className="mt-4 flex flex-col gap-3">
          <Textarea
            label="Transcript"
            rows={5}
            maxLength={MAX_TAKE_CHARS}
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder="Paste what you said, for example from your phone's voice notes."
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
            <Button variant="secondary" onClick={analysePasted}>
              Analyse
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                setPasted(SAMPLE_TAKE);
                setDuration(formatClock(SAMPLE_SECONDS));
                setNote(
                  'Sample take loaded. It is invented and full of common slips. Press Analyse.',
                );
              }}
            >
              Load a sample take
            </Button>
          </div>
        </div>
      </details>

      {library.status === 'loading' && (
        <p className="text-small text-ink-soft">Loading your takes…</p>
      )}
      {library.status === 'signed-out' && (
        <p className="text-small text-hard">Sign in again to see and save your takes.</p>
      )}
      {library.takes.length > 0 && (
        <TakeList
          takes={library.takes}
          openId={openId}
          onOpen={openFromList}
          more={library.more}
          onLoadMore={() => void library.loadMore()}
        />
      )}

      <p className="text-micro text-ink-faint">
        Your videos and transcripts are saved in your account, in the course&apos;s private storage;
        only you can open them. Speech-to-text runs in your browser: Chrome and Edge send the sound
        to their maker&apos;s speech service to make the text. It often drops “um”, so compare
        yourself with yourself, week after week.
      </p>
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
