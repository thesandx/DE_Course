import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LabProgress } from '@/components/gcp/LabProgress';
import { EMPTY_PROGRESS, type ProgressRecord } from '@/lib/course/progress';
import {
  DOJO,
  dojoId,
  getAct,
  getLesson,
  lessonId,
  PHRASE_GROUPS,
  PHRASE_SWAPS,
} from '@/lib/course/spotlight/catalog';
import { summarizeSpotlight } from '@/lib/course/spotlight/summary';
import type { SpotlightAct } from '@/types/spotlight';

import { ActCard } from './ActCard';
import { ActRoute } from './ActRoute';
import { PausedScript } from './PausedScript';
import { PhraseBank } from './PhraseBank';
import { RewriteDojo } from './RewriteDojo';
import { SpeakStepCard } from './SpeakStepCard';
import { SpotlightDashboard } from './SpotlightDashboard';
import { StudioRoom } from './studio/StudioRoom';
import { TakeView, type TakeViewProps } from './studio/TakeView';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const TODAY = '2026-12-11';

function act(slug: string): SpotlightAct {
  const found = getAct(slug);
  if (found === undefined) throw new Error(`no act ${slug}`);
  return found;
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('SpotlightDashboard', () => {
  function renderDashboard(progress: ProgressRecord) {
    return render(
      <SpotlightDashboard
        name="Sandeep Jha"
        progress={progress}
        summary={summarizeSpotlight(progress, TODAY)}
        today={TODAY}
      />,
    );
  }

  it('greets a new learner and sends them to the first lesson', () => {
    renderDashboard(EMPTY_PROGRESS);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hi, Sandeep');
    expect(screen.getByText(/Rank 1 · Babbler/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go on: Record your baseline take/ })).toHaveAttribute(
      'href',
      '/spotlight/acts/greenroom/baseline-take',
    );
    expect(screen.getByRole('link', { name: 'Mic Lab' })).toHaveAttribute(
      'href',
      '/spotlight/studio/mic',
    );
    expect(screen.getByRole('link', { name: /Final show/ })).toHaveAttribute(
      'href',
      '/spotlight/studio/exam',
    );
  });
});

describe('ActCard and ActRoute', () => {
  it('shows the act, its lessons and a locked drill', () => {
    render(<ActCard act={act('voice')} done={{}} next />);
    expect(screen.getByRole('link', { name: /Voice booth/ })).toHaveAttribute(
      'href',
      '/spotlight/acts/voice',
    );
    expect(screen.getByText('Next act')).toBeInTheDocument();
  });

  it('opens the stage drill once every lesson is done', () => {
    const voice = act('voice');
    const { rerender } = render(<ActRoute act={voice} done={{}} nextSlug="pace-and-pause" />);
    expect(screen.getByText(/4 lessons to unlock/)).toBeInTheDocument();
    const done = Object.fromEntries(
      voice.lessons.map((lesson) => [lessonId('voice', lesson.slug), TODAY]),
    );
    rerender(<ActRoute act={voice} done={done} />);
    expect(screen.getByText('+100 XP')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Mission · on your own/ })).toHaveAttribute(
      'href',
      '/spotlight/acts/voice/mission',
    );
  });
});

describe('PausedScript', () => {
  it('draws free-standing pause marks and leaves other slashes alone', () => {
    render(<PausedScript text="We cut costs / by 40% // at 50 km/h." />);
    expect(screen.getByTitle('Short pause')).toHaveTextContent('/');
    expect(screen.getByTitle('Long pause')).toHaveTextContent('//');
    expect(screen.getByText(/km\/h/)).toBeInTheDocument();
  });
});

describe('SpeakStepCard', () => {
  it('hides the script until the learner predicts', () => {
    const ref = getLesson('plain', 'simple-words');
    const step = ref?.lesson.lab.find(
      (item) => item.predict !== undefined && item.script !== undefined,
    );
    if (step?.predict === undefined) throw new Error('no prediction step');
    render(
      <LabProgress station="spotlight-test">
        <ol>
          <SpeakStepCard id="step-1" number={1} step={step} fill="bg-track-7" />
        </ol>
      </LabProgress>,
    );
    expect(screen.getByText(/Answer the prediction to see the script/)).toBeInTheDocument();
    expect(screen.queryByText('Say it out loud')).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button')[0] as HTMLElement);
    expect(screen.getByText('Say it out loud')).toBeInTheDocument();
  });
});

describe('RewriteDojo', () => {
  it('accepts a rewrite in the learner own words and saves it once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const ids = DOJO.map((_, index) => dojoId(index));
    render(<RewriteDojo tasks={DOJO} ids={ids} solved={[]} xpPerTask={5} />);
    const box = screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: 'Please do the needful.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText(/Not quite/)).toBeInTheDocument();
    fireEvent.change(box, { target: { value: 'Could you take care of this, please?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText('Clear.')).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]?.[1]?.body)).toContain('dojo:0');
  });
});

describe('PhraseBank', () => {
  it('filters the swaps and the phrases as the learner types', () => {
    render(<PhraseBank groups={PHRASE_GROUPS} swaps={PHRASE_SWAPS} />);
    expect(screen.getByRole('heading', { name: 'Swap for global English' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'needful' } });
    expect(screen.getByText('Please do the needful.')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz' } });
    expect(screen.getByText(/Nothing matches/)).toBeInTheDocument();
  });
});

describe('the studio rooms', () => {
  function takesServer() {
    const saved: unknown[] = [];
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      if (String(input).startsWith('/api/spotlight/takes') && method === 'GET') {
        return Promise.resolve(Response.json({ takes: [], nextCursor: null }));
      }
      if (String(input) === '/api/spotlight/takes' && method === 'POST') {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        const take = { ...body, id: 'AbCdEfGhIjKlMnOpQrSt', video: null, feedback: null, chat: [] };
        saved.push(take);
        return Promise.resolve(Response.json({ take }, { status: 201 }));
      }
      return Promise.resolve(new Response('{}', { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);
    return { fetchMock, saved };
  }

  it('analyses the sample take in the Mic Lab without saving it', async () => {
    const { saved } = takesServer();
    render(<StudioRoom id="mic" won={false} aiEnabled={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Load a sample take' }));
    fireEvent.click(screen.getByRole('button', { name: 'Analyse' }));
    expect(screen.getByText('score / 100')).toBeInTheDocument();
    expect(screen.getByText('India-only phrases')).toBeInTheDocument();
    expect(screen.getByText(/not saved/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Loading your takes…')).toBeNull());
    expect(saved).toHaveLength(0);
  });

  it('saves a pasted take to the account and lists it with its date', async () => {
    const { saved } = takesServer();
    render(<StudioRoom id="mic" won={false} aiEnabled={false} />);
    fireEvent.change(screen.getByLabelText('Transcript'), {
      target: {
        value:
          'I lead the data platform team at a payments company. Last year we cut the cost of our pipelines by forty percent. Today I want to show you how.',
      },
    });
    fireEvent.change(screen.getByLabelText('Length of the take (m:ss)'), {
      target: { value: '0:15' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analyse' }));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toMatchObject({
      topic: 'Who I am and what I build',
      seconds: 15,
      transcriptSource: 'typed',
    });
    expect(await screen.findByRole('heading', { name: 'Your takes' })).toBeInTheDocument();
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.getByText('score / 100')).toBeInTheDocument();
    expect(screen.getByText('Transcript you typed.')).toBeInTheDocument();
  });

  function viewProps(overrides: Partial<TakeViewProps> = {}): TakeViewProps {
    return {
      take: {
        id: 'AbCdEfGhIjKlMnOpQrSt',
        recordedAt: '2026-12-11T13:39:00.000Z',
        topic: 'Who I am and what I build',
        seconds: 126,
        transcript: 'Hello everyone I think I should be able to hear me.',
        transcriptSource: 'live',
        words: 11,
        wpm: 44,
        fillersPerMinute: 0,
        hedgesPer100: 9,
        indiaPhrases: 0,
        score: 60,
        video: null,
        audio: { type: 'audio/webm', bytes: 700_000 },
        feedback: null,
        chat: [],
      },
      takes: [],
      local: { video: null, audio: null },
      media: {},
      aiEnabled: true,
      onRetryVideo: vi.fn(),
      onRetryAudio: vi.fn(),
      onTranscribe: vi.fn(),
      onChange: vi.fn(() => Promise.resolve(null)),
      onRemove: vi.fn(() => Promise.resolve(true)),
      ...overrides,
    };
  }

  it('plays back a take without video, and offers its transcript from the recording', () => {
    const props = viewProps();
    const { container } = render(<TakeView {...props} />);
    expect(screen.getByText('Listen back')).toBeInTheDocument();
    expect(container.querySelector('audio')).toHaveAttribute(
      'src',
      '/api/spotlight/takes/AbCdEfGhIjKlMnOpQrSt/audio',
    );
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByText(/Live transcript from the browser/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Make the transcript from the recording' }));
    expect(props.onTranscribe).toHaveBeenCalledTimes(1);
  });

  it('checks a video take for the five body signals, with the lesson that teaches them', () => {
    const take = { ...viewProps().take, video: { type: 'video/webm' as const, bytes: 2_000_000 } };
    render(<TakeView {...viewProps({ take })} />);
    expect(screen.getByText('Watch it with the sound off')).toBeInTheDocument();
    for (const signal of ['Base', 'Eyes', 'Hands', 'Face', 'Stillness']) {
      expect(screen.getByText(new RegExp(`^${signal}: `))).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: /Body language the camera sees/ })).toHaveAttribute(
      'href',
      '/spotlight/acts/keynote/body-language',
    );
    expect(screen.queryByText('Listen for')).toBeNull();
  });

  it('links the listening checklist to the four voices lesson, and both lessons exist', () => {
    render(<TakeView {...viewProps()} />);
    expect(screen.getByRole('link', { name: /Four voices/ })).toHaveAttribute(
      'href',
      '/spotlight/acts/voice/four-voices',
    );
    expect(getLesson('voice', 'four-voices')).toBeDefined();
    expect(getLesson('keynote', 'body-language')).toBeDefined();
  });

  it('shows the transcript at work, then where a finished one came from', () => {
    const { rerender } = render(<TakeView {...viewProps({ media: { transcript: 'working' } })} />);
    expect(screen.getByText(/Writing the full transcript from your recording/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /from the recording/ })).toBeNull();
    const done = viewProps().take;
    rerender(<TakeView {...viewProps({ take: { ...done, transcriptSource: 'recording' } })} />);
    expect(screen.getByText(/made from your recording, word for word/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /from the recording/ })).toBeNull();
  });

  it('offers to upload the recording again when its upload failed', () => {
    const props = viewProps({ media: { audio: 'failed' } });
    render(<TakeView {...props} />);
    expect(screen.getByText('The recording is not in your account yet.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Upload again' }));
    expect(props.onRetryAudio).toHaveBeenCalledTimes(1);
  });

  it('deals a round of syllables in the Stress Hunter', () => {
    render(<StudioRoom id="stress" won={false} aiEnabled={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start a round' }));
    expect(screen.getByText(/Word 1 of 10/)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Syllables' })).toBeInTheDocument();
  });

  it('shows every room with its win line', () => {
    for (const id of ['roulette', 'shadow', 'ladder', 'build', 'host', 'breath'] as const) {
      const { unmount } = render(<StudioRoom id={id} won={id === 'breath'} aiEnabled={false} />);
      expect(screen.getByRole('region', { name: /^Studio: / })).toBeInTheDocument();
      expect(
        screen.getByText(id === 'breath' ? /Studio win saved/ : /Studio win, \+25 XP once/),
      ).toBeInTheDocument();
      unmount();
    }
  });
});

describe('the Mic Lab clean voice setting', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'mediaDevices');
    window.localStorage.clear();
  });

  it('is on by default in a browser that can run the noise model, and remembers a change', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ takes: [], nextCursor: null }))),
    );
    vi.stubGlobal('MediaRecorder', class {});
    vi.stubGlobal('AudioContext', class {});
    vi.stubGlobal('AudioWorkletNode', class {});
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(), getSupportedConstraints: () => ({}) },
    });
    render(<StudioRoom id="mic" won={false} aiEnabled={false} />);
    const clean = await screen.findByLabelText('Clean voice');
    expect(clean).toBeChecked();
    fireEvent.click(clean);
    expect(clean).not.toBeChecked();
    expect(window.localStorage.getItem('spotlight.mic.clean')).toBe('false');
    await waitFor(() => expect(screen.queryByText('Loading your takes…')).toBeNull());
  });

  it('is hidden where the browser cannot run the noise model', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json({ takes: [], nextCursor: null }))),
    );
    vi.stubGlobal('MediaRecorder', class {});
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(), getSupportedConstraints: () => ({}) },
    });
    render(<StudioRoom id="mic" won={false} aiEnabled={false} />);
    expect(await screen.findByLabelText('Record video')).toBeInTheDocument();
    expect(screen.queryByLabelText('Clean voice')).toBeNull();
    await waitFor(() => expect(screen.queryByText('Loading your takes…')).toBeNull());
  });
});
