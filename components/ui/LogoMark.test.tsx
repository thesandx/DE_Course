import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LOGO_MARK_SRC, LogoMark } from './LogoMark';

describe('LogoMark', () => {
  it('is decoration by default, so screen readers read the app name instead', () => {
    const { container } = render(<LogoMark />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('aria-hidden', 'true');
  });

  it('becomes an image with a name when it stands alone', () => {
    render(<LogoMark label="Loop Ready" />);
    expect(screen.getByRole('img', { name: 'Loop Ready' })).toBeInTheDocument();
  });

  it('renders at the requested size', () => {
    const { container } = render(<LogoMark size={44} />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('width', '44');
    expect(img).toHaveAttribute('height', '44');
  });

  it('points at a small image that exists in public/', () => {
    const file = join(process.cwd(), 'public', LOGO_MARK_SRC);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(200 * 1024);
  });
});
