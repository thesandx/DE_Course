'use client';

import { usePathname } from 'next/navigation';
import { useLayoutEffect } from 'react';

import { worldForPath } from '@/lib/world';

/**
 * Keeps `data-world` on <html> in step with the page after a client-side
 * navigation. The head script (`WORLD_INIT_SCRIPT`) sets it before the first
 * paint; this takes over from there. A layout effect, so the new page never
 * paints in the old course's colours. It renders nothing.
 */
export function WorldSync() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    const world = worldForPath(pathname);
    const root = document.documentElement;
    if (world === null) root.removeAttribute('data-world');
    else root.setAttribute('data-world', world);
  }, [pathname]);

  return null;
}
