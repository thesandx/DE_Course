import type { AppShellProps } from '@/components/layout/AppShell';

/** What a screen passes to `AppShell` from the page: the learner and the course on screen. */
export type ScreenShell = Omit<AppShellProps, 'children' | 'variant' | 'crumbs' | 'back'>;
