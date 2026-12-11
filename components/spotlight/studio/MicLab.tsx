'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { useClock } from '@/hooks/useClock';
import { useCues } from '@/hooks/useCues';
import { useDictation } from '@/hooks/useDictation';
import { useStoredValue } from '@/hooks/useStoredValue';
import { useStudioWin } from '@/hooks/useStudioWin';
import { useTakeLibrary } from '@/hooks/useTakeLibrary';
import { type Recording, type TakeRecordings, useTakeRecorder } from '@/hooks/useTakeRecorder';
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
import { type MediaState, TakeView } from './TakeView';

export interface MicLabProps {
  /** True when the learner already earned the room's win. */
  won: boolean;
  /** False when the server has no AI key: the coach hides. */
  aiEnabled: boolean;
}

const ROOM = getRoom('mic');
const CAMERA_KEY = 'spotlight.mic.camera';
const CLEAN_KEY = 'spotlight.mic.clean';

type Phase = 'idle' | 'starting' | 'recording' | 'saving';

/**
 * The chime waits for the live transcript to hear the microphone, but never
 * longer than this: the recording already runs, so nothing said is lost.
 */
const READY_WAIT_MS = 1_500;

/** A take the server did not accept yet, kept in the page so nothing is lost. */
interface Unsaved {
  input: NewTake;
  recordings: TakeRecordings;
}

const NO_RECORDINGS: TakeRecordings = { video: null, audio: null };

function parseFlag(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

/** The clock of the take: it ticks while the learner records. */
function Elapsed({ startedAt }: { startedAt: number | null }) {
  const now = useClock(startedAt !== null);
  const seconds = startedAt === null || now === 0 ? 0 : Math.max(0, (now - startedAt) / 1000);
  return <>{formatClock(seconds)}</>;
}

/** The "listening" light beside the clock: amber while the mic starts, green once it hears. */
function ListeningBadge({ phase }: { phase: Phase }) {
  if (phase !== 'starting' && phase !== 'recording') return null;
  const ready = phase === 'recording';
  return (
    <span
      className={cn(
        'rounded-pill text-micro inline-flex items-center gap-1.5 px-2.5 py-1 font-semibold',
        ready ? 'bg-easy-soft text-easy' : 'bg-medium-soft text-medium',
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-2 animate-pulse rounded-full', ready ? 'bg-easy' : 'bg-medium')}
      />
      {ready ? 'Listening' : 'Starting the mic'}
    </span>
  );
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
  const cues = useCues();
  const library = useTakeLibrary();
  const win = useStudioWin(ROOM?.win.id ?? 'mic-80', alreadyWon);
  const [cameraWanted, setCameraWanted] = useStoredValue(CAMERA_KEY, parseFlag, true);
  const [cleanWanted, setCleanWanted] = useStoredValue(CLEAN_KEY, parseFlag, true);
  const [topic, setTopic] = useState(MIC_TOPICS[0] ?? '');
  const [phase, setPhase] = useState<Phase>('idle');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [phrases, setPhrases] = useState<HeardPhrase[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [localMedia, setLocalMedia] = useState<Record<string, TakeRecordings>>({});
  const [media, setMedia] = useState<Record<string, MediaState>>({});
  const [unsaved, setUnsaved] = useState<Unsaved | null>(null);
  const [pasted, setPasted] = useState('');
  const [duration, setDuration] = useState('');
  const [sample, setSample] = useState<{ text: string; analysis: Analysis } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const takeView = useRef<HTMLDivElement | null>(null);
  const liveArea = useRef<HTMLDivElement | null>(null);
  // The take that is starting: its chime plays once, when the mic is live.
  const pendingStart = useRef<number | null>(null);

  const camera = cameraWanted && recorder.supported;
  const cleanVoice = cleanWanted && recorder.canCleanVoice;
  const { preloadCleanVoice } = recorder;
  const canRecord = recorder.supported || dictation.supported;
  const live = phase === 'starting' || phase === 'recording' || phase === 'saving';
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

  function mark(id: string, change: MediaState): void {
    setMedia((current) => ({ ...current, [id]: { ...current[id], ...change } }));
  }

  async function sendVideo(id: string, video: Recording): Promise<void> {
    mark(id, { video: 'uploading' });
    const stored = await library.uploadVideo(id, video.blob, video.type);
    mark(id, { video: stored ? null : 'failed' });
  }

  /** Makes the take's transcript from its stored sound. The take keeps its text on a failure. */
  async function makeTranscript(id: string): Promise<void> {
    mark(id, { transcript: 'working' });
    const result = await library.transcribe(id);
    if (result.kind === 'error') {
      mark(id, { transcript: 'failed' });
      setNote(result.message);
      return;
    }
    mark(id, { transcript: null });
    if (!result.heard) {
      setNote('The speech-to-text model heard no words in this take. The live transcript is kept.');
      return;
    }
    if (isMicWin(analyse(result.take.transcript, result.take.seconds))) win.claim();
  }

  async function sendAudio(id: string, audio: Recording): Promise<void> {
    // The transcript banner shows from the upload on: the text comes right after it.
    mark(id, { audio: 'uploading', ...(aiEnabled && { transcript: 'working' as const }) });
    const stored = await library.uploadAudio(id, audio.blob, audio.type);
    mark(id, stored ? { audio: null } : { audio: 'failed', transcript: null });
    if (stored && aiEnabled) await makeTranscript(id);
  }

  /**
   * Saves a take with its live (or typed) transcript, then sends its sound and
   * its video. The sound's transcript replaces the live one when it is ready.
   */
  async function keep(input: NewTake, recordings: TakeRecordings): Promise<void> {
    const { video, audio } = recordings;
    if (video === null && audio === null && input.transcript === '') {
      setNote('Nothing was heard or recorded. Press the mic and speak again.');
      return;
    }
    const saved = await library.save(input);
    if (saved === null) {
      setUnsaved({ input, recordings });
      return;
    }
    setUnsaved(null);
    setOpenId(saved.id);
    if (video === null && audio === null) return;
    setLocalMedia((current) => ({ ...current, [saved.id]: recordings }));
    // Not awaited: the learner can read the take, or start the next one, meanwhile.
    if (audio !== null) void sendAudio(saved.id, audio);
    if (video !== null) void sendVideo(saved.id, video);
  }

  /** The mic is live: start the clock, play the chime and bring the take into view. */
  function goLive(take: number): void {
    if (pendingStart.current !== take) return;
    pendingStart.current = null;
    setStartedAt(Date.now());
    setPhase('recording');
    cues.start();
    // On a phone, bring the camera, the pace and the transcript into view together.
    liveArea.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function startTake(): Promise<void> {
    if (phase !== 'idle') return;
    // Phones play sound only from a tap, so the chime's output opens now.
    cues.prime();
    setNote(null);
    setSample(null);
    setPhrases([]);
    setPhase('starting');
    let track: MediaStreamTrack | undefined;
    if (recorder.supported) {
      const stream = await recorder.start({ video: camera, clean: cleanVoice });
      if (stream === null) {
        setPhase('idle');
        return;
      }
      track = stream.getAudioTracks()[0];
    }
    const take = Date.now();
    pendingStart.current = take;
    if (dictation.supported) {
      dictation.start(appendFinal, track, () => goLive(take));
      window.setTimeout(() => goLive(take), READY_WAIT_MS);
    } else {
      goLive(take);
    }
  }

  async function stopTake(): Promise<void> {
    if (phase !== 'recording' || startedAt === null) return;
    setPhase('saving');
    dictation.stop();
    cues.stop();
    const seconds = Math.min(MAX_TAKE_SECONDS + 30, (Date.now() - startedAt) / 1000);
    const transcript = liveText.trim().slice(0, MAX_TAKE_CHARS);
    const recordings = recorder.supported ? await recorder.stop() : NO_RECORDINGS;
    const analysis = transcript === '' ? null : analyse(transcript, seconds);
    if (analysis !== null && isMicWin(analysis)) win.claim();
    await keep(
      {
        recordedAt: new Date(startedAt).toISOString(),
        topic,
        seconds,
        transcript,
        transcriptSource: 'live',
        ...takeNumbers(analysis),
      },
      recordings,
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

  // The noise model downloads while the learner reads, not after the tap.
  useEffect(() => {
    if (cleanVoice) preloadCleanVoice();
  }, [cleanVoice, preloadCleanVoice]);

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
        transcriptSource: 'typed',
        ...takeNumbers(analysis),
      },
      NO_RECORDINGS,
    );
  }

  function openFromList(id: string): void {
    setOpenId(id);
    setSample(null);
    takeView.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const status =
    phase === 'starting'
      ? 'Starting the mic. Speak after the chime.'
      : phase === 'saving'
        ? 'Saving your take…'
        : phase === 'recording'
          ? dictation.supported
            ? 'Listening. Speak now, and press the button again to stop.'
            : 'Recording. This browser shows no live transcript; the full one comes when you stop.'
          : canRecord
            ? `Press the ${camera ? 'record button' : 'mic'} and speak for two minutes on “${topic}”.`
            : 'This browser cannot record or make a transcript. Paste a transcript below.';

  return (
    <StudioFrame
      title="Mic Lab"
      intro="Record a take on camera or with the mic. Your pace shows live against 130 words a minute. When you stop, the full transcript is written from your recording, and the take is saved to your account with its date and time, so you can watch and listen to yourself improve."
    >
      <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
        <div className="sm:col-span-2">
          <Select
            label="Topic"
            value={topic}
            disabled={phase !== 'idle'}
            onChange={(event) => setTopic(event.target.value)}
            options={MIC_TOPICS.map((item) => ({ value: item, label: item }))}
          />
        </div>
        {recorder.supported && (
          <Switch
            label="Record video"
            hint="To watch your body language later."
            checked={cameraWanted}
            disabled={phase !== 'idle'}
            onChange={(event) => setCameraWanted(event.target.checked)}
          />
        )}
        {recorder.canCleanVoice && (
          <Switch
            label="Clean voice"
            hint="Removes fan, traffic and room noise."
            checked={cleanWanted}
            disabled={phase !== 'idle'}
            onChange={(event) => setCleanWanted(event.target.checked)}
          />
        )}
      </div>

      <div ref={liveArea} className="flex scroll-mt-20 flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4">
          {canRecord && (
            <button
              type="button"
              onClick={() => void (phase === 'recording' ? stopTake() : startTake())}
              disabled={phase !== 'idle' && phase !== 'recording'}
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
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-3">
              <span className="font-display text-display leading-none font-semibold tabular-nums">
                <Elapsed startedAt={phase === 'recording' ? startedAt : null} />
              </span>
              <ListeningBadge phase={phase} />
            </span>
            <span aria-live="polite" className="text-small text-ink-soft">
              {status}
            </span>
          </div>
        </div>

        {cleanVoice && phase === 'recording' && recorder.voice === 'plain' && (
          <p className="text-small text-ink-soft">
            Clean voice could not start on this device, so this take records the plain mic.
          </p>
        )}

        {(recorder.error ?? dictation.error) !== null && (
          <p role="alert" className="text-small text-hard">
            {recorder.error ?? dictation.error}
            {recorder.error === null && aiEnabled
              ? ' Keep talking: the full transcript is made from the recording when you stop.'
              : ''}
          </p>
        )}

        {live && (
          <div className={cn('grid gap-5', camera && 'md:grid-cols-2 md:items-start')}>
            {camera && (
              <CameraPreview
                stream={recorder.stream}
                startedAt={phase === 'recording' ? startedAt : null}
              />
            )}
            <div className="flex min-w-0 flex-col gap-5">
              {phase === 'recording' && startedAt !== null && (
                <PaceMeter words={countWords(liveText)} samples={samples} startedAt={startedAt} />
              )}
              <div className="flex flex-col gap-1">
                <p className="text-small font-semibold">
                  Live transcript{' '}
                  <span className="text-ink-faint font-normal">· a preview while you speak</span>
                </p>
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
            <Button size="sm" onClick={() => void keep(unsaved.input, unsaved.recordings)}>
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
            local={localMedia[openTake.id] ?? NO_RECORDINGS}
            media={media[openTake.id] ?? {}}
            aiEnabled={aiEnabled}
            onRetryVideo={() => {
              const video = localMedia[openTake.id]?.video;
              if (video !== undefined && video !== null) void sendVideo(openTake.id, video);
            }}
            onRetryAudio={() => {
              const audio = localMedia[openTake.id]?.audio;
              if (audio !== undefined && audio !== null) void sendAudio(openTake.id, audio);
            }}
            onTranscribe={() => void makeTranscript(openTake.id)}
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
        only you can open them. When a take ends, its sound goes through OpenRouter to a
        speech-to-text model that writes every word, “um” included; the sound is not kept. The live
        preview runs in your browser: Chrome and Edge send the sound to their maker&apos;s speech
        service. Clean voice removes background noise on your device, with a noise model that
        downloads once from the jsDelivr CDN.
      </p>
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
