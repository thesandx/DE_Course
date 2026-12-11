'use client';

import { useState } from 'react';

import { Icon } from '@/components/layout/Icon';
import { useSpeech } from '@/hooks/useSpeech';
import type { PhraseGroup, PhraseSwap } from '@/types/spotlight';

export interface PhraseBankProps {
  groups: readonly PhraseGroup[];
  swaps: readonly PhraseSwap[];
}

/**
 * The phrase bank: the India-only habits beside their global swap, then the
 * ready-made chunks for each moment on stage. The search box filters both as
 * the learner types, and a tap on a phrase reads it aloud where the device
 * has a voice.
 */
export function PhraseBank({ groups, swaps }: PhraseBankProps) {
  const [query, setQuery] = useState('');
  const speech = useSpeech();
  const term = query.trim().toLowerCase();
  const hit = (...texts: readonly string[]): boolean =>
    term === '' || texts.join(' ').toLowerCase().includes(term);

  const rows = swaps.filter((row) => hit(row.avoid, row.prefer, row.why));
  const shown = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hit(group.group, item.phrase, item.use)),
    }))
    .filter((group) => group.items.length > 0);

  function hear(text: string) {
    speech.speak(text.replace(/…/g, ', '), 0.95);
  }

  return (
    <div className="flex flex-col gap-6">
      <label className="bg-surface border-line rounded-pill shadow-card focus-within:border-line-strong flex min-h-12 items-center gap-3 border px-5">
        <span className="sr-only">Search the phrase bank</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search: needful, disagree, example, close"
          className="text-body placeholder:text-ink-faint min-w-0 flex-1 bg-transparent outline-none"
        />
      </label>

      {rows.length > 0 && (
        <section aria-labelledby="swaps-heading" className="flex flex-col gap-3">
          <h2 id="swaps-heading" className="text-title">
            Swap for global English
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {rows.map((row) => (
              <li
                key={row.avoid}
                className="bg-surface border-line rounded-card shadow-card flex min-w-0 flex-col gap-2 border p-4"
              >
                <p className="flex flex-col gap-0.5">
                  <span className="eyebrow text-hard">Instead of</span>
                  <span className="text-small text-ink-soft break-words line-through">
                    {row.avoid}
                  </span>
                </p>
                <p className="flex flex-col gap-0.5">
                  <span className="eyebrow text-easy">Say</span>
                  <span className="text-body font-semibold break-words">{row.prefer}</span>
                </p>
                {row.why !== '' && <p className="text-small text-ink-soft">{row.why}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {shown.map((group) => (
        <section
          key={group.group}
          aria-label={group.group}
          className="bg-surface border-line rounded-card shadow-card flex flex-col gap-1 border p-5"
        >
          <h2 className="text-heading pb-2">{group.group}</h2>
          <ul className="flex flex-col">
            {group.items.map((item) => (
              <li
                key={item.phrase}
                className="border-line flex min-w-0 items-center gap-3 border-t py-2"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-body font-semibold break-words">{item.phrase}</span>
                  <span className="text-small text-ink-soft">{item.use}</span>
                </span>
                {speech.supported && (
                  <button
                    type="button"
                    onClick={() => hear(item.phrase)}
                    aria-label={`Hear: ${item.phrase}`}
                    className="text-ink-soft hover:text-ink hover:bg-sunken rounded-input inline-grid size-11 shrink-0 place-items-center"
                  >
                    <Icon name="play" className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {rows.length === 0 && shown.length === 0 && (
        <p className="text-body text-ink-soft">Nothing matches “{query.trim()}”.</p>
      )}
    </div>
  );
}
