'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

/**
 * A JSON value kept in this browser's localStorage, shared by every
 * component that reads the same key. The Spotlight studio keeps the learner's
 * takes, scripts and rounds here (ADR-0021): they are practice notes, not
 * progress, so they stay on the device.
 *
 * `parse` checks what was stored and returns `fallback` for anything it does
 * not accept, so a value from an older version cannot break a page.
 */

const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function useStoredValue<T>(
  key: string,
  parse: (value: unknown) => T | undefined,
  fallback: T,
): [T, (next: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );

  const value = useMemo(() => {
    if (raw === null) return fallback;
    try {
      return parse(JSON.parse(raw)) ?? fallback;
    } catch {
      return fallback;
    }
  }, [raw, parse, fallback]);

  const set = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Private mode or a full disk: the value lives until the page closes.
      }
      for (const listener of listeners) listener();
    },
    [key],
  );

  return [value, set];
}
