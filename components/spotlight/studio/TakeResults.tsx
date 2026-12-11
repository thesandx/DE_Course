import { type SimTone, SimVerdict } from '@/components/k8s/sims/SimFrame';
import type { Analysis, MarkKind } from '@/lib/course/spotlight/studio/analyse';
import { PACE_TARGET, PACE_TEXT, paceBand } from '@/lib/course/spotlight/studio/takes';
import { cn } from '@/lib/utils';

import { Metric } from './StudioFrame';

export interface TakeResultsProps {
  /** The text that was analysed. */
  text: string;
  analysis: Analysis;
}

const MARK_STYLE: Readonly<Record<MarkKind, { className: string; label: string }>> = {
  filler: { className: 'bg-medium-soft text-medium', label: 'filler' },
  hedge: { className: 'bg-brand-soft text-brand-deep', label: 'hedge' },
  india: { className: 'bg-hard-soft text-hard', label: 'India-only phrase' },
  ending: { className: 'bg-sunken text-ink-soft underline', label: 'weak ending' },
};

function band(value: number | null, good: number, ok: number): SimTone | 'plain' {
  if (value === null) return 'plain';
  return value <= good ? 'ok' : value <= ok ? 'meh' : 'no';
}

/** The score of a take as a tone. */
export function scoreTone(score: number): SimTone {
  return score >= 80 ? 'ok' : score >= 60 ? 'meh' : 'no';
}

function Marked({ text, analysis }: TakeResultsProps) {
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
 * The measured numbers of a take, its transcript with the slips marked, and
 * a verdict with the next fixes.
 */
export function TakeResults({ text, analysis }: TakeResultsProps) {
  const tone = scoreTone(analysis.score);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric value={String(analysis.score)} label="score / 100" tone={tone} />
        <Metric
          value={analysis.wpm === null ? '—' : String(Math.round(analysis.wpm))}
          label={
            analysis.wpm === null
              ? 'add the length for speed'
              : `words per minute (target ${PACE_TARGET})`
          }
          tone={analysis.wpm === null ? 'plain' : PACE_TEXT[paceBand(analysis.wpm)].tone}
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
            analysis.wordsPerSentence === null ? '—' : String(Math.round(analysis.wordsPerSentence))
          }
          label={analysis.wordsPerSentence === null ? 'no punctuation found' : 'words per sentence'}
          tone={band(analysis.wordsPerSentence, 16, 22)}
        />
        <Metric
          value={analysis.grade === null ? '—' : String(Math.max(1, Math.round(analysis.grade)))}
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
      <Marked text={text} analysis={analysis} />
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
  );
}
