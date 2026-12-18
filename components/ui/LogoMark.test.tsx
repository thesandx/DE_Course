import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LogoMark } from './LogoMark';

describe('LogoMark', () => {
  it('is decoration by default, so screen readers read the app name instead', () => {
    const { container } = render(<LogoMark />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).not.toHaveAttribute('role');
  });

  it('becomes an image with a name when it stands alone', () => {
    render(<LogoMark label="Loop Ready" />);
    expect(screen.getByRole('img', { name: 'Loop Ready' })).toBeInTheDocument();
  });

  it('draws only in the current colour, so the fill behind it decides the contrast', () => {
    const { container } = render(<LogoMark size={40} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '40');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('fill', 'none');
    for (const path of container.querySelectorAll('path')) {
      expect(path).not.toHaveAttribute('stroke');
      expect(path).not.toHaveAttribute('fill');
    }
  });
});
