'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';

import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import type { TakeChange } from '@/hooks/useTakeLibrary';
import type { Recording, TakeRecordings } from '@/hooks/useTakeRecorder';
import { analyse, formatClock } from '@/lib/course/spotlight/studio/analyse';
import {
  earlierTakes,
  formatTakeTime,
  MAX_TAKE_CHARS,
  type SavedTake,
  takeFileName,
  takeNumbers,
  type TranscriptSource,
} from '@/lib/course/spotlight/studio/takes';

import { TakeCoach } from './TakeCoach';
import { TakeResults } from './TakeResults';

export type UploadState = 'uploading' | 'failed';

/** What is happening to a take's recordings and transcript in this page. Null or absent: nothing. */
export interface MediaState {
  video?: UploadState | null;
  audio?: UploadState | null;
  transcript?: 'working' | 'failed' | null;
}

export interface TakeViewProps {
  take: SavedTake;
  /** Every loaded take, for the coach's comparison with earlier ones. */
  takes: readonly SavedTake[];
  /** The recordings of a take made on this page, before or after their upload. */
  local: TakeRecordings;
  media: MediaState;
  aiEnabled: boolean;
  onRetryVideo: () => void;
  onRetryAudio: () => void;
  /** Makes the transcript from the stored sound. */
  onTranscribe: () => void;
  onChange: (id: string, change: TakeChange) => Promise<SavedTake | null>;
  onRemove: (id: string) => Promise<boolean>;
}

const LISTEN_FOR: readonly string[] = [
  'A pause at the end of each idea.',
  'An "um" or "uh" between ideas.',
  'Sentences that end strong, not trailing off.',
  'Your pace in the first twenty seconds.',
  'One clear change of voice at your key point.',
];

/** Where the take's transcript came from, in the learner's words. */
const SOURCE_TEXT: Readonly<Record<TranscriptSource, string>> = {
  recording: 'Transcript made from your recording, word for word.',
  live: 'Live transcript from the browser. It can miss words, so the pace can read low.',
  typed: 'Transcript you typed.',
};

const WATCH_FOR: readonly string[] = [
  'Base: weight on both feet, or forearms on the desk.',
  'Eyes: on the lens for the key point, not on your own face.',
  'Hands: open, in the frame, still between gestures.',
  'Face: a real smile at the start and at the end.',
  'Stillness: head still on the key point, no rocking.',
];

/** The lesson that teaches each checklist. A test checks that both lessons exist. */
const WATCH_LESSON: ChecklistLesson = {
  href: '/spotlight/acts/keynote/body-language',
  title: 'Body language the camera sees',
};
const LISTEN_LESSON: ChecklistLesson = {
  href: '/spotlight/acts/voice/four-voices',
  title: 'Four voices',
};

/** Plays a recording that is still in the page's memory. */
function LocalVideo({ blob }: { blob: Blob }) {
  // A ref callback with a cleanup: the object URL lives as long as the element.
  const attach = useCallback(
    (node: HTMLVideoElement | null) => {
      if (node === null) return undefined;
      const url = URL.createObjectURL(blob);
      node.src = url;
      return () => {
        node.removeAttribute('src');
        URL.revokeObjectURL(url);
      };
    },
    [blob],
  );
  return (
    <video
      ref={attach}
      controls
      playsInline
      preload="metadata"
      aria-label="Your take"
      className="bg-night rounded-card aspect-video w-full object-contain"
    />
  );
}

/** Plays a recording of sound that is still in the page's memory. */
function LocalAudio({ blob }: { blob: Blob }) {
  const attach = useCallback(
    (node: HTMLAudioElement | null) => {
      if (node === null) return undefined;
      const url = URL.createObjectURL(blob);
      node.src = url;
      return () => {
        node.removeAttribute('src');
        URL.revokeObjectURL(url);
      };
    },
    [blob],
  );
  return (
    <audio ref={attach} controls preload="metadata" aria-label="Your take" className="w-full" />
  );
}

/** The state of one upload, with a retry when it failed. */
function UploadLine({
  state,
  what,
  onRetry,
}: {
  state: UploadState | null | undefined;
  what: 'video' | 'recording';
  onRetry: () => void;
}) {
  if (state === 'uploading') {
    return (
      <p aria-live="polite" className="text-small text-ink-soft">
        Uploading the {what} to your account…
      </p>
    );
  }
  if (state !== 'failed') return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-small text-hard">The {what} is not in your account yet.</p>
      <Button size="sm" variant="secondary" onClick={onRetry}>
        Upload again
      </Button>
    </div>
  );
}

/** A checklist beside the player: what to watch or listen for. */
interface ChecklistLesson {
  href: string;
  title: string;
}

function Checklist({
  title,
  items,
  lesson,
}: {
  title: string;
  items: readonly string[];
  lesson: ChecklistLesson;
}) {
  return (
    <div className="bg-sunken rounded-input flex flex-col gap-2 p-4 md:col-span-2">
      <p className="eyebrow text-ink-soft">{title}</p>
      <ul className="text-small flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <Icon name="check" className="text-easy mt-0.5 size-4 shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <Link
        href={lesson.href}
        className="text-small text-brand-deep mt-1 inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4"
      >
        Lesson: {lesson.title}
      </Link>
    </div>
  );
}

function download(recording: Recording, recordedAt: string): void {
  const url = URL.createObjectURL(recording.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = takeFileName(recordedAt, recording.type);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * One take: its video (or its sound), a checklist, its numbers and marked
 * transcript, the AI coach, and the controls to download or remove it.
 */
export function TakeView({
  take,
  takes,
  local,
  media,
  aiEnabled,
  onRetryVideo,
  onRetryAudio,
  onTranscribe,
  onChange,
  onRemove,
}: TakeViewProps) {
  const [typed, setTyped] = useState('');
  const [removeArmed, setRemoveArmed] = useState(false);
  const analysis = take.transcript.trim() === '' ? null : analyse(take.transcript, take.seconds);
  const localVideo = local.video;
  const localAudio = local.audio;
  const hasVideo = localVideo !== null || take.video !== null;
  const hasAudio = localAudio !== null || take.audio !== null;
  const base = `/api/spotlight/takes/${encodeURIComponent(take.id)}`;
  const remoteSrc = `${base}/video`;
  const remoteAudio = `${base}/audio`;
  const working = media.transcript === 'working';
  // A take with its sound in the account can have its transcript made again from it.
  const canTranscribe =
    aiEnabled && take.audio !== null && take.transcriptSource !== 'recording' && !working;

  return (
    <article
      aria-label={`Take of ${formatTakeTime(take.recordedAt)}`}
      className="flex flex-col gap-4"
    >
      <header className="flex flex-col gap-1">
        <p className="eyebrow text-brand-deep">Take · {formatTakeTime(take.recordedAt)}</p>
        <h3 className="text-heading">{take.topic}</h3>
        <p className="text-small text-ink-soft">
          {formatClock(take.seconds)} long
          {take.words > 0 ? ` · ${take.words} words` : ''}
          {take.wpm === null ? '' : ` · ${Math.round(take.wpm)} wpm`}
          {take.words > 0 ? ` · score ${take.score}` : ''}
        </p>
      </header>

      {hasVideo && (
        <div className="grid gap-4 md:grid-cols-5">
          <div className="flex flex-col gap-2 md:col-span-3">
            {localVideo !== null ? (
              <LocalVideo blob={localVideo.blob} />
            ) : (
              <video
                src={remoteSrc}
                controls
                playsInline
                preload="metadata"
                aria-label="Your take"
                className="bg-night rounded-card aspect-video w-full object-contain"
              />
            )}
            <UploadLine state={media.video} what="video" onRetry={onRetryVideo} />
            <div className="flex flex-wrap gap-3">
              {localVideo !== null ? (
                <Button
                  size="sm"
                  variant="quiet"
                  onClick={() => download(localVideo, take.recordedAt)}
                >
                  Download the video
                </Button>
              ) : (
                <a
                  href={remoteSrc}
                  target="_blank"
                  rel="noreferrer"
                  className="text-small text-brand-deep font-semibold underline underline-offset-4"
                >
                  Open the video in a new tab
                </a>
              )}
            </div>
          </div>
          <Checklist title="Watch it with the sound off" items={WATCH_FOR} lesson={WATCH_LESSON} />
        </div>
      )}

      {!hasVideo && hasAudio && (
        <div className="grid gap-4 md:grid-cols-5">
          <div className="bg-sunken rounded-card flex flex-col gap-3 p-4 md:col-span-3">
            <p className="text-small flex items-center gap-2 font-semibold">
              <Icon name="mic" className="text-brand-deep size-4" />
              Listen back
            </p>
            {localAudio !== null ? (
              <LocalAudio blob={localAudio.blob} />
            ) : (
              <audio
                src={remoteAudio}
                controls
                preload="metadata"
                aria-label="Your take"
                className="w-full"
              />
            )}
            <div className="flex flex-wrap gap-3">
              {localAudio !== null ? (
                <Button
                  size="sm"
                  variant="quiet"
                  onClick={() => download(localAudio, take.recordedAt)}
                >
                  Download the recording
                </Button>
              ) : (
                <a
                  href={remoteAudio}
                  target="_blank"
                  rel="noreferrer"
                  className="text-small text-brand-deep font-semibold underline underline-offset-4"
                >
                  Open the recording in a new tab
                </a>
              )}
            </div>
          </div>
          <Checklist title="Listen for" items={LISTEN_FOR} lesson={LISTEN_LESSON} />
        </div>
      )}
      <UploadLine state={media.audio} what="recording" onRetry={onRetryAudio} />

      {working && (
        <p
          aria-live="polite"
          className="bg-sunken border-line rounded-input text-small flex gap-3 border p-4"
        >
          <span
            aria-hidden="true"
            className="bg-brand mt-1.5 size-2 shrink-0 animate-pulse rounded-full"
          />
          <span>
            <strong>Writing the full transcript from your recording…</strong> The numbers below come
            from the live preview until it is ready, in a few seconds.
          </span>
        </p>
      )}
      {!working && take.transcriptSource !== null && take.transcript.trim() !== '' && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-small text-ink-soft">{SOURCE_TEXT[take.transcriptSource]}</p>
          {canTranscribe && (
            <Button size="sm" variant="secondary" onClick={onTranscribe}>
              Make the transcript from the recording
            </Button>
          )}
        </div>
      )}

      {analysis === null && working ? null : analysis === null ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const text = typed.trim();
            if (text === '') return;
            void onChange(take.id, {
              analysis: {
                ...takeNumbers(analyse(text, take.seconds)),
                transcript: text,
                transcriptSource: 'typed',
              },
            });
          }}
        >
          <p className="text-small text-ink-soft">
            Speech-to-text heard nothing in this take. Type or paste what you said to score it.
          </p>
          {canTranscribe && (
            <div>
              <Button size="sm" variant="secondary" onClick={onTranscribe}>
                Make the transcript from the recording
              </Button>
            </div>
          )}
          <Textarea
            label="What you said"
            rows={4}
            maxLength={MAX_TAKE_CHARS}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
          <div>
            <Button type="submit" variant="secondary" disabled={typed.trim() === ''}>
              Score this take
            </Button>
          </div>
        </form>
      ) : (
        <TakeResults text={take.transcript} analysis={analysis} />
      )}

      {aiEnabled && (
        <TakeCoach
          key={take.id}
          take={take}
          earlier={earlierTakes(takes, take)}
          onSave={(change) => onChange(take.id, change)}
        />
      )}

      <div>
        <Button
          size="sm"
          variant="quiet"
          onClick={() => {
            if (!removeArmed) {
              setRemoveArmed(true);
              return;
            }
            setRemoveArmed(false);
            void onRemove(take.id);
          }}
        >
          {removeArmed ? 'Press again to remove this take' : 'Remove this take'}
        </Button>
      </div>
    </article>
  );
}
