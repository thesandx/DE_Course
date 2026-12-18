import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { draftKeyFor } from '@/components/mock/MockQuestion';
import { verdictFor } from '@/lib/course/mock-score';
import { advance, endRound, newSession, sessionKey } from '@/lib/course/mock-session';
import type { MockRoundView } from '@/types/mock';

import { MockPacket } from './MockPacket';

const ROUNDS: MockRoundView[] = [
  {
    name: 'System design',
    minutes: 60,
    focus: null,
    questions: [
      {
        slug: 'ride-events',
        title: 'Ride events pipeline',
        kindLabel: 'Design',
        difficulty: 'hard',
        track: { slug: 'system-design', title: 'System design' },
        prompt: null,
        answer: null,
        hints: [],
        signals: ['Estimates the event rate', 'Plans for late data'],
        followUps: [],
      },
    ],
  },
];

const KEY = sessionKey('google', 9);
const ANSWER = 'Roughly 12k events a second at peak, so Pub/Sub then Dataflow.';

function finished() {
  let session = advance(newSession('google', 9, [['ride-events']]), 0);
  session = endRound(session, 30 * 60_000, false);
  return { ...advance(session, 31 * 60_000), finishedAt: 31 * 60_000 };
}

function renderPacket(pipEnabled: boolean) {
  const onBack = vi.fn();
  render(
    <MockPacket
      loop={{
        slug: 'google',
        name: 'Google loop',
        summary: '',
        company: 'google',
        guideHref: '/de/companies/google',
      }}
      rounds={ROUNDS}
      session={finished()}
      scores={[0]}
      verdict={verdictFor([0])}
      limits={[60 * 60_000]}
      storageKey={KEY}
      pipEnabled={pipEnabled}
      onBack={onBack}
      headingRef={null}
    />,
  );
  return onBack;
}

describe('MockPacket', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(draftKeyFor(KEY, 'ride-events'), ANSWER);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows a draft packet from the run, with who decides and the gaps', () => {
    const onBack = renderPacket(false);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'What the people who decide will read',
    );
    expect(screen.getByText('A hiring committee decides.')).toBeInTheDocument();
    expect(screen.getByText('Level signal: Below the senior bar (L4)')).toBeInTheDocument();
    expect(
      screen.getByText('No evidence that the candidate estimates the event rate.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Have Pip write it' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the scorecard' }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('asks Pip for the packet, shows its quoted notes and keeps them in this browser', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          committee: 'Sized the load; never planned for late data.',
          rounds: [
            {
              headline: 'Sized the load, skipped lateness.',
              level: 'below',
              evidence: [{ note: 'Sized the peak load.', quote: '12k events a second at peak' }],
              concerns: ['No plan for late events.'],
            },
          ],
          improve: [{ fix: 'Name a watermark.', say: 'I would allow 10 minutes of lateness.' }],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderPacket(true);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Have Pip write it' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Have Pip write it' }));
    expect(await screen.findByText('Sized the load, skipped lateness.')).toBeInTheDocument();
    expect(screen.getByText('“12k events a second at peak”')).toBeInTheDocument();
    expect(screen.getByText('“I would allow 10 minutes of lateness.”')).toBeInTheDocument();
    const sent = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      loop: string;
      rounds: { questions: { written: string }[] }[];
    };
    expect(sent.loop).toBe('google');
    expect(sent.rounds[0]?.questions[0]?.written).toBe(ANSWER);
    expect(window.localStorage.getItem(`${KEY}:packet`)).toContain('Sized the load');
    expect(screen.getByRole('button', { name: 'Write it again' })).toBeInTheDocument();
  });

  it('shows the server’s message when Pip cannot write the packet', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'The OpenRouter account is out of credit.' }), {
          status: 402,
        }),
      ),
    );
    renderPacket(true);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Have Pip write it' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Have Pip write it' }));
    expect(await screen.findByText('The OpenRouter account is out of credit.')).toBeInTheDocument();
  });
});
