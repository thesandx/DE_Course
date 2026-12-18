'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { ASSISTANT_MODELS, type AssistantModel, MAX_PIP_MODELS } from '@/lib/assistant/models';
import { cn } from '@/lib/utils';

/** One model as `GET /api/profile/pip-models` lists it. */
export interface PickerModel extends AssistantModel {
  provider: string;
  added: string;
  isNew: boolean;
}

export interface PipModelPickerProps {
  /** The learner's saved models. Empty means the built-in list. */
  initial: readonly AssistantModel[];
  className?: string;
}

const PROVIDER_NAMES: Readonly<Record<string, string>> = {
  deepseek: 'DeepSeek',
  anthropic: 'Claude',
  openai: 'OpenAI',
  google: 'Gemini',
};

const FILTERS = ['all', 'deepseek', 'anthropic', 'openai'] as const;
type Filter = (typeof FILTERS)[number];

type Status =
  { kind: 'idle' } | { kind: 'saved'; count: number } | { kind: 'failed'; message: string };

function isPickerModel(value: unknown): value is PickerModel {
  if (typeof value !== 'object' || value === null) return false;
  const model = value as Record<string, unknown>;
  return (
    typeof model.id === 'string' &&
    typeof model.label === 'string' &&
    typeof model.note === 'string' &&
    typeof model.images === 'boolean' &&
    typeof model.provider === 'string' &&
    typeof model.added === 'string' &&
    typeof model.isNew === 'boolean'
  );
}

async function errorMessage(response: Response): Promise<string> {
  if (response.status === 401) return 'Your session ended. Sign in again.';
  const body: unknown = await response.json().catch(() => null);
  if (typeof body === 'object' && body !== null && 'message' in body) {
    return typeof body.message === 'string' ? body.message : 'Something went wrong. Try again.';
  }
  return 'Something went wrong. Try again.';
}

/**
 * Chooses the models in Pip's dropdown. "Fetch latest models" asks the server
 * for OpenRouter's DeepSeek, Claude and OpenAI chat models, newest first, so a
 * model launched today is in the list. The learner ticks up to twelve and
 * saves; every Pip dropdown then shows those, on every device.
 */
export function PipModelPicker({ initial, className }: PipModelPickerProps) {
  const router = useRouter();
  const custom = initial.length > 0;
  const [saved, setSaved] = useState<readonly AssistantModel[]>(
    custom ? initial : ASSISTANT_MODELS,
  );
  const [isCustom, setIsCustom] = useState(custom);
  const [selected, setSelected] = useState<readonly string[]>(saved.map((model) => model.id));
  const [catalogue, setCatalogue] = useState<readonly PickerModel[] | null>(null);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const shown = useMemo(() => {
    if (catalogue === null) return [];
    const words = query.trim().toLowerCase();
    return catalogue.filter(
      (model) =>
        (filter === 'all' || model.provider === filter) &&
        (words === '' ||
          model.label.toLowerCase().includes(words) ||
          model.id.toLowerCase().includes(words)),
    );
  }, [catalogue, filter, query]);

  const changed =
    selected.length !== saved.length || selected.some((id, index) => saved[index]?.id !== id);

  async function fetchLatest(): Promise<void> {
    setFetching(true);
    setStatus({ kind: 'idle' });
    try {
      const response = await fetch('/api/profile/pip-models?fresh=1', {
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      const body: unknown = await response.json();
      const models =
        typeof body === 'object' && body !== null && 'models' in body && Array.isArray(body.models)
          ? body.models.filter(isPickerModel)
          : [];
      setCatalogue(models);
    } catch (error) {
      setStatus({
        kind: 'failed',
        message:
          error instanceof Error && error.name !== 'TimeoutError'
            ? error.message
            : 'OpenRouter did not answer. Try again in a minute.',
      });
    } finally {
      setFetching(false);
    }
  }

  function toggle(id: string, on: boolean) {
    setStatus({ kind: 'idle' });
    setSelected((current) =>
      on
        ? current.includes(id) || current.length >= MAX_PIP_MODELS
          ? current
          : [...current, id]
        : current.filter((item) => item !== id),
    );
  }

  async function save(ids: readonly string[]): Promise<void> {
    setSaving(true);
    setStatus({ kind: 'idle' });
    try {
      const response = await fetch('/api/profile/pip-models', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      const body: unknown = await response.json();
      const models =
        typeof body === 'object' && body !== null && 'models' in body && Array.isArray(body.models)
          ? (body.models as AssistantModel[])
          : [];
      const next = models.length > 0 ? models : ASSISTANT_MODELS;
      setSaved(next);
      setIsCustom(models.length > 0);
      setSelected(next.map((model) => model.id));
      setStatus({ kind: 'saved', count: next.length });
      // The dropdowns get the new list from the server with the page.
      router.refresh();
    } catch (error) {
      setStatus({
        kind: 'failed',
        message:
          error instanceof Error && error.name !== 'TimeoutError'
            ? error.message
            : 'The network dropped. Check your connection.',
      });
    } finally {
      setSaving(false);
    }
  }

  const nameOf = (id: string): string =>
    catalogue?.find((model) => model.id === id)?.label ??
    saved.find((model) => model.id === id)?.label ??
    id;

  return (
    <section className={cn('flex flex-col gap-3', className)} aria-labelledby="pip-models-heading">
      <h3 id="pip-models-heading" className="text-heading">
        Pip&apos;s models
      </h3>
      <p className="text-small text-ink-soft">
        Choose the models in Pip&apos;s dropdown. Fetch the latest list from OpenRouter to see
        DeepSeek, Claude and OpenAI models as soon as they launch.
      </p>

      <div className="flex flex-col gap-2">
        <p className="text-small text-ink-faint">
          {isCustom ? 'Your dropdown' : 'Built-in dropdown'} · {selected.length} of {MAX_PIP_MODELS}
        </p>
        {selected.length === 0 ? (
          <p className="text-small text-ink-soft">
            None ticked. Saving an empty list brings back the built-in models.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2" aria-label="Models in Pip's dropdown">
            {selected.map((id) => (
              <li key={id}>
                <Badge tone="brand">{nameOf(id)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="secondary"
          onClick={() => void fetchLatest()}
          disabled={fetching}
          className="w-full sm:w-auto"
        >
          {fetching
            ? 'Fetching models…'
            : catalogue === null
              ? 'Fetch latest models'
              : 'Refresh the list'}
        </Button>
        {isCustom && (
          <Button
            variant="quiet"
            onClick={() => void save([])}
            disabled={saving}
            className="w-full sm:w-auto"
          >
            Use the built-in list
          </Button>
        )}
      </div>

      {catalogue !== null && (
        <div className="bg-surface border-line rounded-card flex flex-col gap-3 border p-3 sm:p-4">
          <Input
            label="Search models"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="opus, flash, gpt-6"
          />
          <div
            className="bg-sunken border-line rounded-pill grid grid-cols-4 gap-1 border p-1"
            role="group"
            aria-label="Provider"
          >
            {FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
                className={cn(
                  'press rounded-pill text-small min-h-11 px-2 font-medium transition-colors',
                  filter === option
                    ? 'bg-surface text-ink shadow-card'
                    : 'text-ink-soft hover:text-ink',
                )}
              >
                {option === 'all' ? 'All' : PROVIDER_NAMES[option]}
              </button>
            ))}
          </div>
          <p className="text-small text-ink-faint" role="status">
            {shown.length} models, newest first
            {selected.length >= MAX_PIP_MODELS && ` · the dropdown is full (${MAX_PIP_MODELS})`}
          </p>
          <ul className="flex max-h-96 flex-col overflow-y-auto">
            {shown.map((model) => {
              const checked = selected.includes(model.id);
              return (
                <li
                  key={model.id}
                  className="border-line flex items-center justify-between gap-2 border-b last:border-b-0"
                >
                  <Checkbox
                    label={model.label}
                    hint={[
                      PROVIDER_NAMES[model.provider] ?? model.provider,
                      model.note,
                      model.images ? 'reads images' : 'text only',
                      `added ${model.added}`,
                    ].join(' · ')}
                    checked={checked}
                    disabled={!checked && selected.length >= MAX_PIP_MODELS}
                    onChange={(event) => toggle(model.id, event.target.checked)}
                    className="min-w-0 flex-1 py-1"
                  />
                  {model.isNew && <Badge tone="success">New</Badge>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {status.kind === 'saved' && (
        <Alert tone="success" title="Pip's dropdown is updated.">
          {status.count} models, on every device you sign in on.
        </Alert>
      )}
      {status.kind === 'failed' && <Alert tone="danger" title={status.message} />}

      {changed && (
        <Button
          onClick={() => void save(selected)}
          disabled={saving}
          className="w-full sm:w-auto sm:self-start"
        >
          {saving ? 'Saving…' : "Save Pip's models"}
        </Button>
      )}
    </section>
  );
}
