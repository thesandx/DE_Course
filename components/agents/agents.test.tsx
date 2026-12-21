import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LabProgress } from '@/components/gcp/LabProgress';
import {
  agentsTotalXp,
  getLesson,
  getStation,
  lessonId,
  missionId,
} from '@/lib/course/agents/catalog';
import { summarizeAgents } from '@/lib/course/agents/summary';
import { EMPTY_PROGRESS, type ProgressRecord } from '@/lib/course/progress';
import { agentsShellStats } from '@/lib/course/shell-stats';
import type { AgentStation } from '@/types/agents';

import { AgentsDashboard } from './AgentsDashboard';
import { AgentLabStepCard } from './LabStepCard';
import { StationCard } from './StationCard';
import { StationRail } from './StationRail';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const TODAY = '2026-12-01';

function station(slug: string): AgentStation {
  const found = getStation(slug);
  if (found === undefined) throw new Error(`no station ${slug}`);
  return found;
}

function lessonsDone(slug: string): Record<string, string> {
  return Object.fromEntries(
    station(slug).lessons.map((lesson) => [lessonId(slug, lesson.slug), TODAY]),
  );
}

function cleared(slug: string): Record<string, string> {
  return { ...lessonsDone(slug), [missionId(slug)]: TODAY, [`drill:${slug}`]: TODAY };
}

afterEach(() => {
  window.localStorage.clear();
});

describe('AgentsDashboard', () => {
  function renderDashboard(progress: ProgressRecord) {
    return render(
      <AgentsDashboard
        name="Asha Rao"
        progress={progress}
        summary={summarizeAgents(progress, TODAY)}
        today={TODAY}
      />,
    );
  }

  it('greets a new learner and sends them to the first lesson', () => {
    renderDashboard(EMPTY_PROGRESS);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hi, Asha');
    expect(screen.getByText(/Rank 1 · Plongeur/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Carry on:/ })).toHaveAttribute(
      'href',
      '/agents/stations/setup/wsl-station',
    );
  });

  it('counts a cleared station and feeds the shell', () => {
    const progress: ProgressRecord = { done: cleared('setup'), days: { [TODAY]: 5 } };
    renderDashboard(progress);
    expect(screen.getByText('1 / 13')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Carry on:/ })).toHaveAttribute(
      'href',
      '/agents/stations/first-agent/agent-loop',
    );
    expect(agentsShellStats(summarizeAgents(progress, TODAY))).toMatchObject({
      xp: agentsTotalXp(progress.done),
      streak: 1,
    });
  });
});

describe('StationCard and StationRail', () => {
  it('shows a tile with the station number and its lesson count', () => {
    render(<StationCard station={station('tools')} done={{}} next />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/agents/stations/tools');
    expect(link).toHaveTextContent('Station 2');
    expect(link).toHaveTextContent('Next station');
    expect(link).toHaveTextContent('0 of 3 lessons');
  });

  it('marks a cleared station', () => {
    render(<StationCard station={station('tools')} done={cleared('tools')} />);
    expect(screen.getByRole('link')).toHaveTextContent('mission done · drill passed');
  });

  it('locks the drill until every lesson is done, then opens it', () => {
    const tools = station('tools');
    const { rerender } = render(
      <StationRail station={tools} done={{}} nextSlug="function-tools" />,
    );
    const drill = () => screen.getByRole('link', { name: /Incident drill/ });
    expect(drill()).toHaveTextContent('3 lessons to unlock');
    rerender(<StationRail station={tools} done={lessonsDone('tools')} />);
    expect(drill()).toHaveTextContent('+100 XP');
  });
});

describe('AgentLabStepCard', () => {
  it('writes the file of a step, names the place and keeps the tick', () => {
    const lesson = getLesson('tools', 'function-tools')?.lesson;
    const step = lesson?.lab.find((item) => item.file !== undefined);
    if (lesson === undefined || step === undefined) throw new Error('no file step');
    const { predict: _predict, ...plain } = step;
    render(
      <LabProgress station="agents-test">
        <ol>
          <AgentLabStepCard id="step-1" number={1} lesson={lesson} step={plain} fill="bg-track-1" />
          <AgentLabStepCard
            id="step-2"
            number={2}
            lesson={lesson}
            step={{
              text: 'Break it.',
              code: 'kill %1',
              output: 'Terminated',
              breakIt: true,
              secondTerminal: true,
              cloud: true,
              browser: true,
            }}
            fill="bg-track-1"
          />
        </ol>
      </LabProgress>,
    );
    expect(screen.getByText(`Terminal · writes ${step.file ?? ''}`)).toBeInTheDocument();
    expect(screen.getByText('Break it')).toBeInTheDocument();
    expect(screen.getByText('Google Cloud · can cost')).toBeInTheDocument();
    expect(screen.getByText('Terminated')).toBeInTheDocument();
    const tick = screen.getAllByRole('checkbox', { name: 'I did this step' })[0] as HTMLElement;
    fireEvent.click(tick);
    expect(tick).toBeChecked();
  });
});
