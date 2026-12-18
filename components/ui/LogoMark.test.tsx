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

  it('renders at the requested size', () => {
    const { container } = render(<LogoMark size={40} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('width', '40');
    expect(svg).toHaveAttribute('height', '40');
  });

  it('is a sticker: a white rim behind a dark outline, so it shows on any page', () => {
    const { container } = render(<LogoMark />);
    expect(container.querySelector('[data-part="rim"]')).toHaveAttribute('stroke', '#ffffff');
    expect(container.querySelector('[data-part="rim"]')).toHaveAttribute('fill', '#ffffff');
    expect(container.querySelector('[data-part="body"] path')).toHaveAttribute('stroke', '#2a2250');
  });

  it('uses no colour token, so a course world cannot hide it', () => {
    const { container } = render(<LogoMark />);
    for (const node of container.querySelectorAll('svg *')) {
      expect(node.getAttribute('class') ?? '').not.toMatch(/(fill|stroke|text)-/);
    }
  });
});
