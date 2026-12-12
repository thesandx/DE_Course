import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SidebarNav } from './SidebarNav';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

describe('SidebarNav', () => {
  it('lists the hub, every course and the profile', () => {
    pathname = '/';
    render(<SidebarNav enrolled={['de']} />);
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /DE course/ })).toHaveAttribute('href', '/de');
    expect(screen.getByRole('link', { name: /GCP course/ })).toHaveTextContent('Join');
    expect(screen.getByRole('link', { name: /K8s course/ })).toHaveAttribute('href', '/k8s');
    const pca = screen.getByRole('link', { name: /PCA course/ });
    expect(pca).toHaveAttribute('href', '/gcp-architect');
    expect(pca).toHaveTextContent('Join');
  });

  it("opens the current course's sections for a learner in it", () => {
    pathname = '/gcp/lines/design';
    render(<SidebarNav enrolled={['gcp']} counts={{ '/gcp/lines': 5 }} />);
    expect(screen.getByRole('link', { name: /Lines/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Dashboard/ })).toHaveAttribute('href', '/gcp');
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('opens the architect course on its own, not as part of the GCP course', () => {
    pathname = '/gcp-architect/case-studies';
    render(<SidebarNav enrolled={['gcp', 'gcp-architect']} />);
    expect(screen.getByRole('link', { name: /Dashboard/ })).toHaveAttribute(
      'href',
      '/gcp-architect',
    );
    expect(screen.getByRole('link', { name: /Lines/ })).toHaveAttribute(
      'href',
      '/gcp-architect/lines',
    );
  });

  it('keeps the sections shut for a course the learner has not joined', () => {
    pathname = '/gcp';
    render(<SidebarNav enrolled={[]} />);
    expect(screen.queryByRole('link', { name: /Dashboard/ })).not.toBeInTheDocument();
  });
});
