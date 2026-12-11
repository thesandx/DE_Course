'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { useCoach } from '@/hooks/useCoach';
import type { TakeChange } from '@/hooks/useTakeLibrary';
import {
  type EarlierTake,
  followUpTurns,
  MAX_QUESTION_CHARS,
  MAX_STORED_CHAT,
  type SavedTake,
} from '@/lib/course/spotlight/studio/takes';
import { cn } from '@/lib/utils';

export interface TakeCoachProps {
  take: SavedTake;
  /** Up to three earlier takes, oldest first, for the coach to compare with. */
  earlier: readonly EarlierTake[];
  /** Saves the feedback or the follow-ups on the take. Resolves to null when it failed. */
  onSave: (change: TakeChange) => Promise<SavedTake | null>;
}

const MIN_TRANSCRIPT = 40;

function Bubble({ who, children }: { who: 'learner' | 'coach'; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'rounded-input text-body p-4 whitespace-pre-wrap',
        who === 'coach'
          ? 'bg-surface border-line border'
          : 'bg-brand-soft text-ink ml-6 self-end sm:ml-16',
      )}
    >
      <p className="eyebrow text-ink-soft mb-1">{who === 'coach' ? 'Coach' : 'You'}</p>
      {children}
    </div>
  );
}

/**
 * The AI coach on one take: feedback on pace, progress since the earlier
 * takes, three fixes, one strength, a better opening and the focus for the
 * next take. Then follow-up questions. Everything it says is saved on the
 * take, so the learner can read it again on any device.
 */
export function TakeCoach({ take, earlier, onSave }: TakeCoachProps) {
  const coach = useCoach();
  const [question, setQuestion] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const tooShort = take.transcript.trim().length < MIN_TRANSCRIPT;

  const stats = {
    seconds: take.seconds,
    wpm: take.wpm,
    fillersPerMinute: take.fillersPerMinute,
    hedgesPer100: take.hedgesPer100,
    indiaPhrases: take.indiaPhrases,
    score: take.score,
  };

  async function getFeedback(): Promise<void> {
    setUnsaved(false);
    const reply = await coach.ask({
      mode: 'feedback',
      topic: take.topic,
      transcript: take.transcript,
      stats,
      earlier,
      turns: [],
    });
    if (reply === null) return;
    const saved = await onSave({ feedback: reply.trim() });
    setUnsaved(saved === null);
  }

  async function ask(): Promise<void> {
    const text = question.trim();
    if (text === '' || take.feedback === null) return;
    setUnsaved(false);
    setAsked(text);
    const reply = await coach.ask({
      mode: 'feedback',
      topic: take.topic,
      transcript: take.transcript,
      stats,
      earlier,
      turns: followUpTurns(take.feedback, take.chat, text),
    });
    if (reply === null) {
      setAsked(null);
      return;
    }
    setQuestion('');
    const chat = [
      ...take.chat,
      { who: 'learner' as const, text },
      { who: 'coach' as const, text: reply.trim() },
    ].slice(-MAX_STORED_CHAT);
    const saved = await onSave({ chat });
    setUnsaved(saved === null);
    if (saved !== null) setAsked(null);
  }

  // The reply streams in here until it is saved on the take.
  const streaming = coach.busy || unsaved;

  return (
    <div className="bg-sunken rounded-input flex flex-col gap-3 p-4">
      <h3 className="text-heading">AI coach</h3>
      {take.feedback === null && !streaming && (
        <>
          <p className="text-small text-ink-soft">
            The coach reads this take&apos;s transcript and numbers
            {earlier.length > 0
              ? `, and compares them with your last ${earlier.length === 1 ? 'take' : `${earlier.length} takes`}`
              : ''}
            . You get your pace against 130 wpm, three fixes, one strength, a better opening and the
            focus for your next take. It cannot see the video.
          </p>
          <div>
            <Button variant="dark" disabled={tooShort} onClick={() => void getFeedback()}>
              Get AI feedback
            </Button>
          </div>
          {tooShort && (
            <p className="text-small text-ink-soft">
              The coach needs a few sentences of transcript first.
            </p>
          )}
        </>
      )}

      {take.feedback !== null && <Bubble who="coach">{take.feedback}</Bubble>}
      {take.chat.map((turn, index) => (
        <Bubble key={index} who={turn.who}>
          {turn.text}
        </Bubble>
      ))}
      {streaming && asked !== null && <Bubble who="learner">{asked}</Bubble>}
      {streaming && (
        <div aria-live="polite">
          <Bubble who="coach">
            {coach.text === '' ? 'The coach is listening back…' : coach.text}
          </Bubble>
        </div>
      )}
      {coach.busy && (
        <div>
          <Button variant="quiet" onClick={coach.stop}>
            Stop
          </Button>
        </div>
      )}
      {unsaved && !coach.busy && (
        <p className="text-small text-hard">This reply could not be saved on the take.</p>
      )}
      {coach.error !== null && <p className="text-small text-hard">{coach.error}</p>}

      {take.feedback !== null && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void ask();
          }}
        >
          <Textarea
            label="Ask a follow-up"
            rows={2}
            maxLength={MAX_QUESTION_CHARS}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="How do I sound less nervous at the start?"
          />
          <div>
            <Button
              type="submit"
              variant="secondary"
              disabled={coach.busy || question.trim() === ''}
            >
              Ask the coach
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
