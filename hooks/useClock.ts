'use client';

import { useEffect, useState } from 'react';

/**
 * The current time in milliseconds, updated every `ms` while `running` is
 * true. A studio room reads it to draw a clock that ticks. It is 0 until the
 * first tick, so the server and the first browser render agree.
 */
export function useClock(running: boolean, ms = 250): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, ms);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [running, ms]);
  return now;
}
