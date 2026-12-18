import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PipelineMap } from '@/components/course/PipelineMap';

const STAGES = [
  { slug: 'sql', title: 'SQL', ratio: 1 },
  { slug: 'python', title: 'Python', ratio: 0.4 },
  { slug: 'spark', title: 'Spark', ratio: 0 },
];

describe('PipelineMap', () => {
  it('shows each track as a stage with its state', () => {
    render(<PipelineMap stages={STAGES} runningSlug="python" />);
    expect(screen.getByRole('link', { name: 'Stage 1, SQL: success, 100%' })).toHaveAttribute(
      'href',
      '/de/tracks/sql',
    );
    expect(screen.getByRole('link', { name: 'Stage 2, Python: running, 40%' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Stage 3, Spark: queued, 0%' })).toBeInTheDocument();
    expect(screen.getByText('1/3 stages green')).toBeInTheDocument();
  });

  it('shows a finished stage as success even when it is the running track', () => {
    render(<PipelineMap stages={STAGES} runningSlug="sql" />);
    expect(screen.getByRole('link', { name: 'Stage 1, SQL: success, 100%' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Stage 2, Python: queued, 40%' })).toBeInTheDocument();
  });
});
