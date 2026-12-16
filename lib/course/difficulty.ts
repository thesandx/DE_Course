import type { Difficulty } from '@/types/course';

/**
 * The words for each difficulty. It lives apart from `catalog.ts` on purpose:
 * `DifficultyTag` is a Client Component, and importing the catalogue for three
 * words put every DE lesson and problem into the browser bundle.
 */
export const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};
