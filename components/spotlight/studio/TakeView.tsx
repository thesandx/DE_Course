'use client';

import { useCallback, useState } from 'react';

import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import type { TakeChange } from '@/hooks/useTakeLibrary';
import type { Recording } from '@/hooks/useTakeRecorder';
import { analyse, formatClock } from '@/lib/course/spotlight/studio/analyse';
import {
  earlierTakes,
  formatTakeTime,
  MAX_TAKE_CHARS,
  type SavedTake,
  takeFileName,
  takeNumbers,
} from '@/lib/course/spotlight/studio/takes';

import { TakeCoach } from './TakeCoach';
import { TakeResults } from './TakeResults';

export type UploadState = 'uploading' | 'failed';

export interface TakeViewProps {
  take: SavedTake;
  /** Every loaded take, for the coach's comparison with earlier ones. */
  takes: readonly SavedTake[];
  /** The recording of a take made on this page, before or after its upload. */
  localVideo: Recording | null;
  upload: UploadState | null;
  aiEnabled: boolean;
  onRetryUpload: () => void;
  onChange: (id: string, change: TakeChange) => Promise<SavedTake | null>;
  onRemove: (id: string) => Promise<boolean>;
}

const WATCH_FOR: readonly string[] = [
  'Eyes on the lens, not on the screen.',
  'Hands open and in the frame.',
  'Shoulders and feet still.',
  'A smile at the start and at the end.',
  'A pause where an "um" wanted to be.',
];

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

function download(recording: Recording, recordedAt: string): void {
  const url = URL.createObjectURL(recording.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = takeFileName(recordedAt, recording.type);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * One take: its video, a body-language checklist, its numbers and marked
 * transcript, the AI coach, and the controls to download or remove it.
 */
export function TakeView({
  take,
  takes,
  localVideo,
  upload,
  aiEnabled,
  onRetryUpload,
  onChange,
  onRemove,
}: TakeViewProps) {
  const [typed, setTyped] = useState('');
  const [removeArmed, setRemoveArmed] = useState(false);
  const analysis = take.transcript.trim() === '' ? null : analyse(take.transcript, take.seconds);
  const hasVideo = localVideo !== null || take.video !== null;
  const remoteSrc = `/api/spotlight/takes/${encodeURIComponent(take.id)}/video`;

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
            {upload === 'uploading' && (
              <p aria-live="polite" className="text-small text-ink-soft">
                Uploading the video to your account…
              </p>
            )}
            {upload === 'failed' && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-small text-hard">The video is not in your account yet.</p>
                <Button size="sm" variant="secondary" onClick={onRetryUpload}>
                  Upload again
                </Button>
              </div>
            )}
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
          <div className="bg-sunken rounded-input flex flex-col gap-2 p-4 md:col-span-2">
            <p className="eyebrow text-ink-soft">Watch yourself for</p>
            <ul className="text-small flex flex-col gap-1.5">
              {WATCH_FOR.map((item) => (
                <li key={item} className="flex gap-2">
                  <Icon name="check" className="text-easy mt-0.5 size-4 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {analysis === null ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const text = typed.trim();
            if (text === '') return;
            void onChange(take.id, {
              analysis: { ...takeNumbers(analyse(text, take.seconds)), transcript: text },
            });
          }}
        >
          <p className="text-small text-ink-soft">
            Speech-to-text heard nothing in this take. Type or paste what you said to score it.
          </p>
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
