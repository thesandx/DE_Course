'use client';

import { useState } from 'react';

import { Segmented } from '@/components/k8s/sims/SimControls';
import { type SimTone, SimVerdict } from '@/components/k8s/sims/SimFrame';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { useClock } from '@/hooks/useClock';
import { useCoach } from '@/hooks/useCoach';
import { useDictation } from '@/hooks/useDictation';
import { useSpeech } from '@/hooks/useSpeech';
import { useStudioWin } from '@/hooks/useStudioWin';
import { MAX_TURNS } from '@/lib/course/spotlight/coach';
import { getRoom } from '@/lib/course/spotlight/rooms';
import { formatClock } from '@/lib/course/spotlight/studio/analyse';
import {
  FOLLOW_UP_LADDER,
  GUESTS,
  type PracticeGuest,
  QUICK_FIRE,
  SEGMENTS,
  TRANSITIONS,
} from '@/lib/course/spotlight/studio/data-host';
import { classifyQuestion, firstName, pick, shuffle } from '@/lib/course/spotlight/studio/games';
import { cn } from '@/lib/utils';

import { StudioFrame, WinLine } from './StudioFrame';

export interface HostDeskProps {
  won: boolean;
  /** False when the server has no AI key: the live interview hides. */
  aiEnabled: boolean;
}

const ROOM = getRoom('host');
const SHOW_SECONDS = SEGMENTS.reduce((sum, [, seconds]) => sum + seconds, 0);

interface Show {
  segment: number;
  startedAt: number;
  segmentStartedAt: number;
  /** Seconds spent in each finished segment. */
  times: number[];
  /** Picked once per segment, so the prompt does not change while the learner reads it. */
  transition: string;
  quickFire: string[];
}

interface Turn {
  who: 'host' | 'guest' | 'coach';
  text: string;
}

function segmentPrompt(index: number, guest: PracticeGuest, show: Show): React.ReactNode {
  const name = firstName(guest.name);
  switch (index) {
    case 0:
      return (
        <>
          <strong>Cold open.</strong> Hook the room in one or two sentences: a question, a
          surprising fact or a moment. Idea: “Our guest today {guest.story}. How?”
        </>
      );
    case 1:
      return (
        <>
          <strong>Introduce {name}.</strong> Name and role · one impressive detail · why today ·
          welcome by name. “{guest.name}. {guest.role}. {name} {guest.story}. [Why today.] {name},
          welcome.”
        </>
      );
    case 2:
      return (
        <>
          <strong>Big opening question.</strong> Open, specific, visual: “Take us back to when you{' '}
          {guest.story}. What happened first?” Then listen. Do not plan your next question.
        </>
      );
    case 3:
      return (
        <>
          <strong>Follow-up ladder.</strong> Climb at least three rungs: echo, expand, picture,
          feeling, lesson. Press <em>Draw a follow-up</em> if you get stuck.
        </>
      );
    case 4:
      return (
        <>
          <strong>Transition.</strong> {show.transition} Move to their team, their habits, or what
          comes next.
        </>
      );
    case 5:
      return (
        <>
          <strong>Quick-fire round.</strong> Fast questions, short answers:
          <span className="mt-1 flex flex-col">
            {show.quickFire.map((question) => (
              <span key={question}>{question}</span>
            ))}
          </span>
        </>
      );
    default:
      return (
        <>
          <strong>Close.</strong> “{name}, one sentence: what should our audience do on Monday
          morning?” Then thank them by name and say what comes next. No “so yeah, that’s it”.
        </>
      );
  }
}

/**
 * The Host Desk: run a timed seven-minute show with a practice guest, or
 * interview an AI guest who answers in character. The guests are invented.
 */
export function HostDesk({ won: alreadyWon, aiEnabled }: HostDeskProps) {
  const win = useStudioWin(ROOM?.win.id ?? 'host-show', alreadyWon);
  const coach = useCoach();
  const dictation = useDictation();
  const speech = useSpeech();
  const [mode, setMode] = useState<'show' | 'live'>('show');
  const [guestIndex, setGuestIndex] = useState(0);
  const guest = GUESTS[guestIndex] ?? GUESTS[0];
  const [show, setShow] = useState<Show | null>(null);
  const [finished, setFinished] = useState<number[] | null>(null);
  const [followUp, setFollowUp] = useState<readonly [string, string] | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState('');
  const [readAloud, setReadAloud] = useState(false);
  const [openQuestions, setOpenQuestions] = useState(0);
  const now = useClock(show !== null);
  if (guest === undefined) return null;

  const segmentTarget = show === null ? 0 : (SEGMENTS[show.segment]?.[1] ?? 0);
  const segmentElapsed =
    show === null || now === 0 ? 0 : Math.max(0, (now - show.segmentStartedAt) / 1000);
  const totalElapsed = show === null || now === 0 ? 0 : Math.max(0, (now - show.startedAt) / 1000);

  function newGuest(): void {
    let next = guestIndex;
    while (next === guestIndex && GUESTS.length > 1) {
      next = Math.floor(Math.random() * GUESTS.length);
    }
    setGuestIndex(next);
    setShow(null);
    setFinished(null);
    setTurns([]);
    setOpenQuestions(0);
    coach.stop();
  }

  function startShow(): void {
    const at = Date.now();
    setFinished(null);
    setFollowUp(null);
    setShow({
      segment: 0,
      startedAt: at,
      segmentStartedAt: at,
      times: [],
      transition: pick(TRANSITIONS, Math.random) ?? '',
      quickFire: shuffle(QUICK_FIRE, Math.random).slice(0, 5),
    });
  }

  function nextSegment(): void {
    if (show === null) return;
    const at = Date.now();
    const times = [...show.times, (at - show.segmentStartedAt) / 1000];
    if (show.segment + 1 < SEGMENTS.length) {
      setShow({ ...show, segment: show.segment + 1, segmentStartedAt: at, times });
      return;
    }
    setShow(null);
    setFinished(times);
    win.claim();
  }

  async function ask(): Promise<void> {
    const text = question.trim();
    if (text === '' || coach.busy || guest === undefined) return;
    const check = classifyQuestion(text);
    const opened = check.verdict === 'open' ? openQuestions + 1 : openQuestions;
    setOpenQuestions(opened);
    const asked: Turn[] = [
      ...turns,
      { who: 'host', text },
      { who: 'coach', text: `Coach: ${check.tip}` },
    ];
    setTurns(asked);
    setQuestion('');
    const conversation = asked
      .filter((turn): turn is Turn & { who: 'host' | 'guest' } => turn.who !== 'coach')
      .slice(-MAX_TURNS)
      .map((turn) => ({ who: turn.who, text: turn.text.slice(0, 1200) }));
    const reply = await coach.ask({ mode: 'guest', guest: guestIndex, turns: conversation });
    if (reply === null) return;
    const answer = reply.replace(/^GUEST:\s*/i, '').trim();
    setTurns([...asked, { who: 'guest', text: answer }]);
    if (readAloud) speech.speak(answer, 1);
  }

  const total = finished?.reduce((sum, seconds) => sum + seconds, 0) ?? 0;
  const over =
    finished === null
      ? []
      : SEGMENTS.filter(([, target], index) => (finished[index] ?? 0) > target + 15).map(([name]) =>
          name.toLowerCase(),
        );
  const clockTone =
    segmentElapsed > segmentTarget + 10
      ? 'text-hard'
      : segmentElapsed > segmentTarget
        ? 'text-medium'
        : 'text-ink';
  const showTone: SimTone = Math.abs(total - SHOW_SECONDS) <= 60 ? 'ok' : 'meh';

  return (
    <StudioFrame
      title="Host Desk"
      intro="Practise hosting: run a timed seven-minute show with a practice guest, or interview an AI guest who answers in character."
    >
      <Segmented
        label="Mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'show', label: 'Run of show' },
          ...(aiEnabled ? [{ value: 'live' as const, label: 'Live interview (AI guest)' }] : []),
        ]}
      />

      <div className="bg-sunken rounded-input flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-heading">{guest.name}</p>
          <p className="text-small text-ink-soft">{guest.role}</p>
          <p className="text-small">
            {firstName(guest.name)} {guest.story}.
          </p>
          <ul className="text-small text-ink-soft list-disc pl-5">
            {guest.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
        <Button variant="secondary" size="sm" onClick={newGuest}>
          New guest
        </Button>
      </div>

      {mode === 'show' ? (
        <div className="flex flex-col gap-4">
          <ol className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {SEGMENTS.map(([name, seconds], index) => {
              const current = show?.segment === index;
              const done = show !== null ? index < show.segment : finished !== null;
              const spent = show?.times[index] ?? finished?.[index];
              return (
                <li
                  key={name}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    'rounded-input text-small flex items-center justify-between gap-2 px-3 py-2',
                    current
                      ? 'bg-brand-soft text-ink font-semibold'
                      : done
                        ? 'text-ink-faint'
                        : 'text-ink-soft',
                  )}
                >
                  <span>
                    {index + 1}. {name}
                  </span>
                  <span className="font-mono">{formatClock(spent ?? seconds)}</span>
                </li>
              );
            })}
          </ol>
          {show !== null && (
            <p className="bg-surface border-line rounded-input text-body border p-4">
              {segmentPrompt(show.segment, guest, show)}
            </p>
          )}
          {show !== null && (
            <div className="flex flex-col items-center gap-1 text-center">
              <span
                className={cn(
                  'font-display text-display leading-none font-semibold tabular-nums',
                  clockTone,
                )}
              >
                {formatClock(segmentElapsed)} / {formatClock(segmentTarget)}
              </span>
              <span className="text-small text-ink-soft">
                Total {formatClock(totalElapsed)} of {formatClock(SHOW_SECONDS)}
              </span>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {show === null ? (
              <Button onClick={startShow}>Start the show</Button>
            ) : (
              <Button onClick={nextSegment}>
                {show.segment + 1 < SEGMENTS.length ? 'Next segment' : 'End the show'}
              </Button>
            )}
            <Button
              variant="secondary"
              onClick={() => setFollowUp(pick(FOLLOW_UP_LADDER, Math.random) ?? null)}
            >
              Draw a follow-up
            </Button>
            {show !== null && (
              <Button variant="quiet" onClick={() => setShow(null)}>
                Reset
              </Button>
            )}
          </div>
          {followUp !== null && <SimVerdict tone="meh" headline={followUp[0]} text={followUp[1]} />}
          {show === null && finished === null && (
            <p className="text-small text-ink-soft">
              Press Start the show. Speak each segment out loud (record it on your phone), then
              press Next segment. The clock turns amber, then red, when you run long.
            </p>
          )}
          {finished !== null && (
            <SimVerdict
              tone={showTone}
              headline={`Show complete in ${formatClock(total)}`}
              text={
                (Math.abs(total - SHOW_SECONDS) <= 60
                  ? 'Right on time. '
                  : total > SHOW_SECONDS
                    ? 'A bit long. '
                    : 'A bit short. ') +
                (over.length > 0
                  ? `Over time in: ${over.join(', ')}.`
                  : 'Every segment close to its target.') +
                ' Listen back: did the guest (or the empty chair) get more airtime than you?'
              }
            />
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <ol aria-live="polite" className="flex max-h-96 flex-col gap-2 overflow-y-auto">
            {turns.length === 0 && (
              <li className="text-small text-ink-soft">
                {firstName(guest.name)} is in the studio. Open with your introduction, then ask your
                first question.
              </li>
            )}
            {turns.map((turn, index) => (
              <li
                key={index}
                className={cn(
                  'rounded-input text-body max-w-[85%] p-3',
                  turn.who === 'host' && 'bg-brand-soft self-end',
                  turn.who === 'guest' && 'bg-sunken self-start',
                  turn.who === 'coach' && 'text-small text-ink-soft self-center',
                )}
              >
                {turn.text}
              </li>
            ))}
            {coach.busy && (
              <li className="bg-sunken rounded-input text-body max-w-[85%] self-start p-3">
                {coach.text === '' ? '…' : coach.text}
              </li>
            )}
          </ol>
          {coach.error !== null && <p className="text-small text-hard">{coach.error}</p>}
          <Textarea
            label="Your question"
            rows={3}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Type (or speak) your question to the guest…"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={coach.busy || question.trim() === ''} onClick={() => void ask()}>
              Ask
            </Button>
            {dictation.supported && (
              <Button
                variant="secondary"
                onClick={() => {
                  if (dictation.listening) {
                    dictation.stop();
                    return;
                  }
                  dictation.start((text) =>
                    setQuestion((current) => (current === '' ? text : `${current} ${text}`)),
                  );
                }}
              >
                {dictation.listening ? 'Stop' : 'Speak my question'}
              </Button>
            )}
            {speech.supported && (
              <Switch
                label="Read the answers aloud"
                checked={readAloud}
                onChange={(event) => {
                  setReadAloud(event.target.checked);
                  if (!event.target.checked) speech.stop();
                }}
              />
            )}
          </div>
          {openQuestions >= 5 && (
            <SimVerdict
              tone="ok"
              headline={`${openQuestions} open questions`}
              text="That is a real interview. Now climb the ladder: echo, expand, picture."
            />
          )}
        </div>
      )}
      <p className="text-micro text-ink-faint">Practice guests are invented for rehearsal.</p>
      <WinLine won={win.won} target={ROOM?.win.target ?? ''} error={win.error} />
    </StudioFrame>
  );
}
