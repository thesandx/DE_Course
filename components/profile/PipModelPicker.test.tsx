import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PipModelPicker } from './PipModelPicker';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

const CATALOGUE = [
  {
    id: 'deepseek/deepseek-v4.1-flash-1214',
    label: 'DeepSeek V4.1 Flash 1214',
    note: '$0.03 in · $0.50 out per M',
    images: true,
    provider: 'deepseek',
    added: '2026-12-14',
    isNew: true,
  },
  {
    id: 'anthropic/claude-sonnet-5.5',
    label: 'Claude Sonnet 5.5',
    note: '$2 in · $10 out per M',
    images: true,
    provider: 'anthropic',
    added: '2026-10-08',
    isNew: false,
  },
  {
    id: 'openai/gpt-6-luna',
    label: 'GPT-6 Luna',
    note: '$0.10 in · $0.50 out per M',
    images: true,
    provider: 'openai',
    added: '2026-09-23',
    isNew: false,
  },
];

describe('PipModelPicker', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    refresh.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the built-in list until the learner saves their own', () => {
    render(<PipModelPicker initial={[]} />);
    expect(screen.getByText(/Built-in dropdown · 4 of 12/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Use the built-in list' })).toBeNull();
  });

  it('fetches the latest models, filters them, and saves the ticked ones', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ models: CATALOGUE }));
    render(
      <PipModelPicker
        initial={[
          {
            id: 'deepseek/deepseek-v4.1-flash-1214',
            label: 'DeepSeek V4.1 Flash 1214',
            note: '',
            images: true,
          },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Fetch latest models' }));
    expect(await screen.findByText('3 models, newest first')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/profile/pip-models?fresh=1');
    expect(screen.getByText('New')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Claude' }));
    expect(screen.getByText('1 models, newest first')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Claude Sonnet 5.5' }));

    fetchMock.mockResolvedValueOnce(
      Response.json({
        models: [
          { id: CATALOGUE[0]?.id, label: 'DeepSeek', note: '', images: true },
          { id: CATALOGUE[1]?.id, label: 'Claude Sonnet 5.5', note: '', images: true },
        ],
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: "Save Pip's models" }));
    expect(await screen.findByText("Pip's dropdown is updated.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[1] ?? [];
    expect(url).toBe('/api/profile/pip-models');
    expect(JSON.parse(String(init?.body))).toEqual({
      ids: ['deepseek/deepseek-v4.1-flash-1214', 'anthropic/claude-sonnet-5.5'],
    });
    expect(refresh).toHaveBeenCalled();
  });

  it('goes back to the built-in list, and shows a failure in words', async () => {
    const saved = [{ id: 'openai/gpt-6-luna', label: 'GPT-6 Luna', note: '', images: true }];
    fetchMock.mockResolvedValueOnce(
      Response.json({ message: 'OpenRouter did not answer.' }, { status: 503 }),
    );
    render(<PipModelPicker initial={saved} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fetch latest models' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('OpenRouter did not answer.');

    fetchMock.mockResolvedValueOnce(Response.json({ models: [] }));
    fireEvent.click(screen.getByRole('button', { name: 'Use the built-in list' }));
    await waitFor(() => expect(screen.getByText(/Built-in dropdown · 4 of 12/)).toBeVisible());
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ ids: [] });
  });
});
