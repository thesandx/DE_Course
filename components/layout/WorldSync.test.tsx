import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WorldSync } from './WorldSync';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

describe('WorldSync', () => {
  const root = document.documentElement;

  afterEach(() => {
    root.removeAttribute('data-world');
  });

  it('sets the course world on <html>', () => {
    pathname = '/k8s/ports';
    render(<WorldSync />);
    expect(root).toHaveAttribute('data-world', 'k8s');
  });

  it('clears the world on the campus', () => {
    root.setAttribute('data-world', 'de');
    pathname = '/profile';
    render(<WorldSync />);
    expect(root).not.toHaveAttribute('data-world');
  });

  it('follows a navigation', () => {
    pathname = '/de';
    const { rerender } = render(<WorldSync />);
    expect(root).toHaveAttribute('data-world', 'de');
    pathname = '/spotlight/acts';
    rerender(<WorldSync />);
    expect(root).toHaveAttribute('data-world', 'spotlight');
  });
});
