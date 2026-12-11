'use client';

import { useCallback, useMemo, useState } from 'react';

import { outcomeMessage, useRecordProgress } from '@/hooks/useRecordProgress';
import { studioWinId } from '@/lib/course/spotlight/rooms';

export interface StudioWinState {
  won: boolean;
  /** Why the win was not saved, or null. */
  error: string | null;
  /** Saves the win once. Later calls do nothing. */
  claim: () => void;
}

/**
 * A studio room's one-time win, such as a Mic Lab score of 80. The first
 * claim saves `studio:<win>` to the Spotlight tracker, which gives the XP.
 */
export function useStudioWin(win: string, alreadyWon: boolean): StudioWinState {
  const { record } = useRecordProgress('spotlight');
  const [won, setWon] = useState(alreadyWon);
  const [error, setError] = useState<string | null>(null);

  const claim = useCallback(() => {
    if (won) return;
    setWon(true);
    void record(studioWinId(win), true).then((outcome) => {
      const message = outcomeMessage(outcome);
      if (message !== null) {
        setWon(false);
        setError(message);
      }
    });
  }, [record, win, won]);

  return useMemo(() => ({ won, error, claim }), [won, error, claim]);
}
