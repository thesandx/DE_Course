import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CourseInfo } from '@/lib/course/courses';

import { CourseComingSoon } from './CourseComingSoon';

// Every course in COURSES is open now, so the test uses its own course.
const COURSE: CourseInfo = {
  slug: 'azure-de',
  title: 'Azure Data Engineer',
  short: 'AZ',
  tagline: 'Microsoft certified exam prep',
  summary: 'Pipelines, storage and analytics on Azure.',
  status: 'soon',
  plan: ['Design and build data storage', 'Develop data processing'],
  hue: 6,
  href: '/azure-de',
  learn: { href: '/azure-de/lines', label: 'Lines' },
  practice: { href: '/azure-de/practice', label: 'Drills' },
  facts: ['2 parts'],
};

describe('CourseComingSoon', () => {
  it('names the course, says it is on the way and lists its plan', () => {
    render(<CourseComingSoon course={COURSE} />);
    expect(screen.getByRole('heading', { level: 1, name: COURSE.title })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Coming soon');
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(COURSE.plan?.length ?? 0);
    expect(screen.getByText('Develop data processing')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /join/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All courses' })).toHaveAttribute('href', '/');
  });
});
