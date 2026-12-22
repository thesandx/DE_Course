/**
 * The state scopes simulator: which state keys can be read, and from where.
 * Priya writes the keys in her lunch session. Pure.
 */

export type ScopeView = 'same-turn' | 'next-turn' | 'new-session' | 'other-user';

export interface ScopeKey {
  key: string;
  value: string;
  scope: 'Session' | 'User' | 'App' | 'Temp';
}

export const SCOPE_KEYS: readonly ScopeKey[] = [
  { key: 'party_size', value: '4', scope: 'Session' },
  { key: 'user:guest_name', value: 'Priya', scope: 'User' },
  { key: 'app:specials', value: 'crab toast', scope: 'App' },
  { key: 'temp:draft', value: 'scratch', scope: 'Temp' },
];

/** True when a written key can be read from this place. */
export function isVisible(key: string, view: ScopeView): boolean {
  if (key.startsWith('temp:')) return view === 'same-turn';
  if (key.startsWith('app:')) return true;
  if (key.startsWith('user:')) return view !== 'other-user';
  return view === 'same-turn' || view === 'next-turn';
}

export interface ScopeVerdict {
  tone: 'ok' | 'meh';
  headline: string;
  text: string;
}

const VIEW_VERDICTS: Readonly<Record<ScopeView, Omit<ScopeVerdict, 'tone'>>> = {
  'same-turn': {
    headline: 'Same turn',
    text: 'Every key is visible while the turn runs, «temp:» included.',
  },
  'next-turn': {
    headline: 'Next turn',
    text: '«temp:» keys are gone after the turn that wrote them. ADK saved the rest.',
  },
  'new-session': {
    headline: 'New session',
    text: '«user:» and «app:» keys follow Priya into a new session. «party_size» has no prefix, so it stays in the lunch session.',
  },
  'other-user': {
    headline: 'Another guest',
    text: "Sam sees only «app:» keys. Priya's name and party size stay hers.",
  },
};

export function scopeVerdict(written: readonly string[], view: ScopeView): ScopeVerdict {
  if (written.length === 0) {
    return {
      tone: 'meh',
      headline: 'Nothing written',
      text: 'Write some keys, then change where you look from.',
    };
  }
  return { tone: 'ok', ...VIEW_VERDICTS[view] };
}
